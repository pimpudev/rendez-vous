import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/auth-guard";
import { assertDatabaseConfigured, db } from "../../../../lib/db";
import { assertScheduleAvailable, ScheduleConflictError } from "../../../../lib/scheduling";
import { ApiRequestError, readJsonBody } from "../../../../lib/http-security";

function failed(error: unknown) {
  if (error instanceof Error && error.message === "Unauthorized") return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  if (error instanceof ApiRequestError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof ScheduleConflictError) return NextResponse.json({ error: "That schedule is no longer available." }, { status: 409 });
  return NextResponse.json({ error: "Unable to load planning." }, { status: 500 });
}

async function loadPlanning() {
  const [slots, closures, individualCourses, groupCourses, groups] = await Promise.all([
    db.query("SELECT slot, starts_on, ends_on FROM teacher_availability_slots ORDER BY slot"),
    db.query("SELECT id, slot, starts_on, ends_on FROM teacher_availability_closures ORDER BY starts_on"),
    db.query(`SELECT id, student_email, first_name, last_name, offer, scheduled_slot,
        scheduled_start_date, scheduled_end_date, availability_slots
      FROM student_courses WHERE course_type = 'individual' ORDER BY created_at DESC`),
    db.query(`SELECT id, student_email, first_name, last_name, offer, offer_details,
        scheduled_start_date, scheduled_end_date FROM student_courses
      WHERE course_type = 'group' AND selected_group_id IS NOT NULL ORDER BY created_at DESC`),
    db.query("SELECT id, offer, group_name, schedule_description, scheduled_slot, starts_on, ends_on FROM course_groups WHERE status IN ('started', 'full') ORDER BY created_at DESC"),
  ]);
  return {
    availableSlots: slots.rows,
    closures: closures.rows,
    individualCourses: individualCourses.rows,
    groupCourses: groupCourses.rows,
    scheduledGroups: groups.rows,
  };
}

export async function GET() {
  try {
    await requireAdmin();
    assertDatabaseConfigured();
    return NextResponse.json(await loadPlanning());
  } catch (error) {
    return failed(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    assertDatabaseConfigured();
    const body = await readJsonBody(request) as { changes?: unknown };
    if (!Array.isArray(body.changes) || body.changes.length < 1 || body.changes.length > 35) {
      return NextResponse.json({ error: "No valid planning changes were provided." }, { status: 400 });
    }
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      for (const value of body.changes) {
        if (!value || typeof value !== "object") throw new ApiRequestError("Invalid availability change.", 400);
        const change = value as Record<string, unknown>;
        const slot = typeof change.slot === "string" ? change.slot.trim() : "";
        const action = change.action;
        const startsOn = typeof change.startsOn === "string" ? change.startsOn : "";
        const endsOn = typeof change.endsOn === "string" ? change.endsOn : "";
        if (!slot || slot.length > 80 || !startsOn || !endsOn || endsOn < startsOn || (action !== "open" && action !== "close")) {
          throw new ApiRequestError("Choose a valid slot and date period.", 400);
        }

        await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [slot]);
        const availability = await client.query("SELECT starts_on, ends_on FROM teacher_availability_slots WHERE slot = $1 FOR UPDATE", [slot]);
        if (action === "close") {
          const current = availability.rows[0];
          if (!current) throw new Error("This slot is not open.");
          const closeStart = current.starts_on && current.starts_on > startsOn ? current.starts_on : startsOn;
          const closeEnd = current.ends_on && current.ends_on < endsOn ? current.ends_on : endsOn;
          if (closeEnd < closeStart) throw new Error("The closure is outside the open period.");
          await assertScheduleAvailable(client, slot, closeStart, closeEnd, { checkClosures: false });
          await client.query(
            "INSERT INTO teacher_availability_closures (slot, starts_on, ends_on) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
            [slot, closeStart, closeEnd],
          );
        } else {
          await assertScheduleAvailable(client, slot, startsOn, endsOn, { checkClosures: false });
          const current = availability.rows[0];
          if (!current) {
            await client.query("INSERT INTO teacher_availability_slots (slot, starts_on, ends_on) VALUES ($1,$2,$3)", [slot, startsOn, endsOn]);
          } else {
            const openStart = current.starts_on && current.starts_on < startsOn ? current.starts_on : startsOn;
            const openEnd = current.ends_on && current.ends_on > endsOn ? current.ends_on : endsOn;
            await client.query("UPDATE teacher_availability_slots SET starts_on = $1, ends_on = $2 WHERE slot = $3", [openStart, openEnd, slot]);
          }
          const overlappingClosures = await client.query(
            `SELECT id, starts_on, ends_on FROM teacher_availability_closures
             WHERE slot = $1 AND daterange(starts_on, ends_on, '[]') && daterange($2::date,$3::date,'[]') FOR UPDATE`,
            [slot, startsOn, endsOn],
          );
          for (const closure of overlappingClosures.rows) {
            if (closure.starts_on < startsOn && closure.ends_on > endsOn) {
              await client.query("UPDATE teacher_availability_closures SET ends_on = $1::date - 1 WHERE id = $2", [startsOn, closure.id]);
              await client.query("INSERT INTO teacher_availability_closures (slot, starts_on, ends_on) VALUES ($1,$2::date + 1,$3)", [slot, endsOn, closure.ends_on]);
            } else if (closure.starts_on < startsOn) {
              await client.query("UPDATE teacher_availability_closures SET ends_on = $1::date - 1 WHERE id = $2", [startsOn, closure.id]);
            } else if (closure.ends_on > endsOn) {
              await client.query("UPDATE teacher_availability_closures SET starts_on = $1::date + 1 WHERE id = $2", [endsOn, closure.id]);
            } else {
              await client.query("DELETE FROM teacher_availability_closures WHERE id = $1", [closure.id]);
            }
          }
        }
      }
      await client.query("COMMIT");
      return NextResponse.json(await loadPlanning());
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    return failed(error);
  }
}