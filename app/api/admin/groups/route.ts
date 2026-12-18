import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/auth-guard";
import { assertDatabaseConfigured, db } from "../../../../lib/db";
import { assertScheduleAvailable, ScheduleConflictError } from "../../../../lib/scheduling";
import { ApiRequestError, readJsonBody } from "../../../../lib/http-security";

function failed(error: unknown) {
  if (error instanceof Error && error.message === "Unauthorized") return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  if (error instanceof ApiRequestError) return NextResponse.json({ error: error.message }, { status: error.status });
  if (error instanceof ScheduleConflictError) return NextResponse.json({ error: "That schedule is no longer available." }, { status: 409 });
  if (error instanceof Error && error.message === "Choose an active group offer.") return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ error: "Unable to load groups." }, { status: 500 });
}

export async function GET() {
  try {
    await requireAdmin();
    assertDatabaseConfigured();
    const [groups, offers, reservations, courses, members] = await Promise.all([
      db.query("SELECT * FROM course_groups ORDER BY created_at DESC"),
      db.query("SELECT id, slug, name_fr, min_people FROM course_offers WHERE category = 'group' AND is_active = true ORDER BY name_fr"),
      db.query(`SELECT id, email, first_name, last_name, registration_type, offer, french_level,
          offer_details, availability_slots, student_status, created_at
        FROM reservations WHERE is_demo = false AND student_status <> 'enrolled' ORDER BY created_at DESC`),
      db.query("SELECT student_email, first_name, last_name FROM student_courses"),
      db.query("SELECT group_id, student_email, first_name, last_name FROM course_group_members"),
    ]);
    const membersByGroup = new Map<string, typeof members.rows>();
    for (const member of members.rows) {
      const current = membersByGroup.get(member.group_id) ?? [];
      current.push(member);
      membersByGroup.set(member.group_id, current);
    }
    const students = new Map<string, { email: string; first_name: string; last_name: string }>();
    for (const student of [...courses.rows, ...reservations.rows]) {
      const email = String(student.student_email ?? student.email).toLowerCase();
      if (email) students.set(email, { email, first_name: student.first_name, last_name: student.last_name });
    }
    return NextResponse.json({
      groups: groups.rows.map((group) => ({ ...group, members: membersByGroup.get(group.id) ?? [] })),
      offers: offers.rows,
      students: [...students.values()].sort((a, b) => `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`, "fr")),
      requests: reservations.rows.filter((row) => row.registration_type === 2 || row.registration_type === 3),
    });
  } catch (error) {
    return failed(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    assertDatabaseConfigured();
    const body = await readJsonBody(request);

    if (body.action === "create") {
      const offer = typeof body.offer === "string" ? body.offer.trim() : "";
      const groupName = typeof body.groupName === "string" ? body.groupName.trim() : "";
      const slot = typeof body.slot === "string" ? body.slot.trim() : "";
      const levelMin = typeof body.levelMin === "string" ? body.levelMin : "";
      const levelMax = typeof body.levelMax === "string" ? body.levelMax : "";
      const startsOn = typeof body.startsOn === "string" ? body.startsOn : "";
      const endsOn = typeof body.endsOn === "string" ? body.endsOn : "";
      const levels = ["COMPLETE BEGINNER", "A1", "A2", "B1", "B2", "C1", "C2"];
      if (!offer || !slot || !startsOn || !endsOn || endsOn < startsOn || !levels.includes(levelMin) || !levels.includes(levelMax) || levels.indexOf(levelMin) > levels.indexOf(levelMax)) {
        return NextResponse.json({ error: "Choose a valid offer, level range, schedule, and date period." }, { status: 400 });
      }
      const groupLabel = groupName || `${offer} · ${levelMin}-${levelMax}`;
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const offerResult = await client.query<{ min_people: number }>("SELECT min_people FROM course_offers WHERE category = 'group' AND name_fr = $1 AND is_active = true FOR UPDATE", [offer]);
        if (!offerResult.rowCount) throw new ApiRequestError("Choose an active group offer.", 400);
        const matchingLevels = levels.slice(levels.indexOf(levelMin), levels.indexOf(levelMax) + 1);
        const requestsResult = await client.query<{ request_count: number }>(
          `SELECT count(DISTINCT lower(email))::int AS request_count
           FROM reservations
           WHERE offer = $1 AND registration_type = 3 AND is_demo = false AND student_status <> 'enrolled'
             AND french_level = ANY($2::text[])`,
          [offer, matchingLevels],
        );
        const minimumPeople = Number(offerResult.rows[0].min_people);
        const requestCount = Number(requestsResult.rows[0].request_count);
        if (requestCount < minimumPeople) {
          throw new ApiRequestError(`Le minimum de ${minimumPeople} personnes n’est pas atteint (${requestCount}/${minimumPeople}).`, 400);
        }
        await assertScheduleAvailable(client, slot, startsOn, endsOn);
        const result = await client.query(
          `INSERT INTO course_groups (offer, group_name, schedule_description, scheduled_slot, starts_on, ends_on, level_min, level_max)
           VALUES ($1,$2,$3,$3,$4,$5,$6,$7) RETURNING id`,
          [offer, groupLabel, slot, startsOn, endsOn, levelMin, levelMax],
        );
        await client.query("DELETE FROM teacher_availability_slots WHERE slot = $1", [slot]);
        await client.query("COMMIT");
        return NextResponse.json({ id: result.rows[0].id }, { status: 201 });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "member") {
      if (typeof body.groupId !== "string" || typeof body.email !== "string" || !["add", "remove"].includes(String(body.operation))) {
        return NextResponse.json({ error: "Invalid group member operation." }, { status: 400 });
      }
      const email = body.email.trim().toLowerCase();
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        if (body.operation === "add") {
          await client.query(
            `INSERT INTO course_group_members (group_id, student_email, first_name, last_name)
             VALUES ($1,$2,$3,$4) ON CONFLICT (group_id, student_email) DO UPDATE
             SET first_name = excluded.first_name, last_name = excluded.last_name`,
            [body.groupId, email, String(body.firstName ?? ""), String(body.lastName ?? "")],
          );
          await client.query(
            `UPDATE student_courses SET selected_group_id = $1
             WHERE student_email = $2 AND course_type = 'group' AND selected_group_id IS NULL`,
            [body.groupId, email],
          );
        } else {
          await client.query("DELETE FROM course_group_members WHERE group_id = $1 AND student_email = $2", [body.groupId, email]);
          await client.query("UPDATE student_courses SET selected_group_id = NULL WHERE selected_group_id = $1 AND student_email = $2", [body.groupId, email]);
        }
        await client.query("COMMIT");
        return NextResponse.json({ ok: true });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "period") {
      if (typeof body.groupId !== "string" || typeof body.startsOn !== "string" || typeof body.endsOn !== "string" || body.endsOn < body.startsOn) {
        return NextResponse.json({ error: "Choose a valid date period." }, { status: 400 });
      }
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const groupResult = await client.query("SELECT scheduled_slot FROM course_groups WHERE id = $1 FOR UPDATE", [body.groupId]);
        if (!groupResult.rows[0]) {
          await client.query("ROLLBACK");
          return NextResponse.json({ error: "Group not found." }, { status: 404 });
        }
        if (groupResult.rows[0].scheduled_slot) {
          await assertScheduleAvailable(client, groupResult.rows[0].scheduled_slot, body.startsOn, body.endsOn, { groupId: body.groupId });
        }
        await client.query("UPDATE course_groups SET starts_on = $1, ends_on = $2 WHERE id = $3", [body.startsOn, body.endsOn, body.groupId]);
        await client.query("COMMIT");
        return NextResponse.json({ ok: true });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    return NextResponse.json({ error: "Unknown group action." }, { status: 400 });
  } catch (error) {
    return failed(error);
  }
}