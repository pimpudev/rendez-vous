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
    db.query("SELECT slot, NULL::text AS starts_on, NULL::text AS ends_on FROM teacher_availability_slots ORDER BY slot"),
    db.query("SELECT id, slot, NULL::text AS starts_on, NULL::text AS ends_on FROM teacher_availability_closures WHERE false ORDER BY slot"),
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
        if (!slot || slot.length > 80 || (action !== "open" && action !== "close")) {
          throw new ApiRequestError("Choose a valid recurring slot.", 400);
        }

        await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [slot]);
        const availability = await client.query("SELECT slot FROM teacher_availability_slots WHERE slot = $1 FOR UPDATE", [slot]);
        if (action === "close") {
          if (!availability.rows[0]) throw new Error("This slot is not open.");
          await client.query("DELETE FROM teacher_availability_slots WHERE slot = $1", [slot]);
        } else {
          if (!availability.rows[0]) {
            await client.query(
              "INSERT INTO teacher_availability_slots (slot, starts_on, ends_on) VALUES ($1, NULL, NULL)",
              [slot],
            );
          }
          await client.query("DELETE FROM teacher_availability_closures WHERE slot = $1", [slot]);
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