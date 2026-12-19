import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/auth-guard";
import { assertDatabaseConfigured, db } from "../../../../lib/db";
import { assertScheduleAvailable, ScheduleConflictError } from "../../../../lib/scheduling";
import { ApiRequestError, readJsonBody } from "../../../../lib/http-security";

const studentStatuses = new Set(["waiting_list", "waiting_paiement", "finalized", "canceled"]);

function errorResponse(error: unknown) {
  if (error instanceof Error && error.message === "Unauthorized") {
    return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  }
  if (error instanceof ApiRequestError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ScheduleConflictError) {
    return NextResponse.json({ error: "That schedule is no longer available." }, { status: 409 });
  }
  return NextResponse.json({ error: "Unable to complete the request." }, { status: 503 });
}

export async function GET() {
  try {
    await requireAdmin();
    assertDatabaseConfigured();
    const [reservationResult, courseResult, noteResult] = await Promise.all([
      db.query("SELECT * FROM reservations WHERE is_demo = false ORDER BY created_at DESC"),
      db.query(`SELECT courses.id, courses.student_email, courses.first_name, courses.last_name,
          courses.course_type, courses.offer, courses.offer_details, courses.availability_slots,
          courses.scheduled_slot, courses.scheduled_start_date, courses.scheduled_end_date,
          courses.selected_group_id, courses.comment, courses.created_at,
          groups.schedule_description
        FROM student_courses AS courses
        LEFT JOIN course_groups AS groups ON groups.id = courses.selected_group_id
        ORDER BY courses.created_at DESC`),
      db.query("SELECT student_email, note FROM admin_student_notes"),
    ]);
    return NextResponse.json({
      reservations: reservationResult.rows,
      followedCourses: courseResult.rows,
      notes: Object.fromEntries(noteResult.rows.map((row) => [row.student_email, row.note])),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    assertDatabaseConfigured();
    const body = await readJsonBody(request, 48_000);

    if (body.action === "update-status") {
      if (typeof body.id !== "string" || typeof body.studentStatus !== "string" || !studentStatuses.has(body.studentStatus)) {
        return NextResponse.json({ error: "Invalid status update." }, { status: 400 });
      }
      const existing = await db.query("SELECT registration_type FROM reservations WHERE id = $1 AND is_demo = false", [body.id]);
      if (!existing.rows[0]) return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
      if (existing.rows[0].registration_type !== 1) {
        return NextResponse.json({ error: "Manage group request statuses in Admin > Groups." }, { status: 400 });
      }
      const { rows } = await db.query(
        "UPDATE reservations SET student_status = $1, payment_status = CASE WHEN $1 = 'finalized' THEN 'paid' ELSE payment_status END WHERE id = $2 AND is_demo = false RETURNING *",
        [body.studentStatus, body.id],
      );
      if (!rows[0]) return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
      return NextResponse.json({ reservation: rows[0] });
    }

    if (body.action === "save-note") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const note = typeof body.note === "string" ? body.note.trim().slice(0, 10000) : "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ error: "Invalid student email." }, { status: 400 });
      }
      await db.query(
        `INSERT INTO admin_student_notes (student_email, note, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (student_email) DO UPDATE SET note = excluded.note, updated_at = now()`,
        [email, note],
      );
      return NextResponse.json({ ok: true });
    }

    if (body.action === "finalize") {
      if (typeof body.id !== "string") return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
      const scheduledSlot = typeof body.scheduledSlot === "string" && body.scheduledSlot ? body.scheduledSlot : null;
      const startsOn = typeof body.startsOn === "string" && body.startsOn ? body.startsOn : null;
      const endsOn = typeof body.endsOn === "string" && body.endsOn ? body.endsOn : null;
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const reservationResult = await client.query(
          "SELECT * FROM reservations WHERE id = $1 AND is_demo = false FOR UPDATE",
          [body.id],
        );
        const reservation = reservationResult.rows[0];
        if (!reservation) {
          await client.query("ROLLBACK");
          return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
        }
        if (reservation.registration_type !== 1) {
          await client.query("ROLLBACK");
          return NextResponse.json({ error: "Manage group requests in Admin > Groups." }, { status: 400 });
        }

        let courseSlot = scheduledSlot;
        let courseStart = startsOn;
        let courseEnd = endsOn;
        if (reservation.registration_type === 1) {
          if (!scheduledSlot || !startsOn || !endsOn || endsOn < startsOn || !reservation.availability_slots.includes(scheduledSlot)) {
            await client.query("ROLLBACK");
            return NextResponse.json({ error: "Choose a valid offered slot and course period." }, { status: 400 });
          }
          const availabilityResult = await client.query(
            `SELECT starts_on, ends_on FROM teacher_availability_slots
             WHERE slot = $1 AND (starts_on IS NULL OR starts_on <= $2) AND (ends_on IS NULL OR ends_on >= $3)
             FOR UPDATE`,
            [scheduledSlot, startsOn, endsOn],
          );
          if (!availabilityResult.rows[0]) {
            await client.query("ROLLBACK");
            return NextResponse.json({ error: "That slot is not open for the entire course period." }, { status: 409 });
          }
          await assertScheduleAvailable(client, scheduledSlot, startsOn, endsOn);
        } else {
          courseSlot = null;
          courseStart = null;
          courseEnd = null;
          if (reservation.registration_type === 2) {
            const groupResult = await client.query(
              `SELECT scheduled_slot, starts_on, ends_on FROM course_groups
               WHERE id = $1 AND offer = $2 AND status IN ('waiting_paiements', 'started', 'full') FOR UPDATE`,
              [reservation.selected_group_id, reservation.offer],
            );
            const group = groupResult.rows[0];
            if (!group) {
              await client.query("ROLLBACK");
              return NextResponse.json({ error: "The selected group is no longer open." }, { status: 409 });
            }
            courseSlot = group.scheduled_slot;
            courseStart = group.starts_on;
            courseEnd = group.ends_on;
            if (courseSlot && courseStart && courseEnd) {
              await assertScheduleAvailable(client, courseSlot, courseStart, courseEnd, { groupId: reservation.selected_group_id });
            }
          }
        }

        const courseResult = await client.query(
          `INSERT INTO student_courses (
            student_email, first_name, last_name, course_type, offer, offer_details,
            availability_slots, selected_group_id, comment, source_registration_id,
            scheduled_slot, scheduled_start_date, scheduled_end_date
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
          [reservation.email.trim().toLowerCase(), reservation.first_name, reservation.last_name,
            reservation.registration_type === 1 ? "individual" : "group", reservation.offer,
            reservation.offer_details, reservation.availability_slots, reservation.selected_group_id,
            reservation.comment, reservation.id, courseSlot, courseStart, courseEnd],
        );
        if (reservation.selected_group_id && reservation.registration_type === 2) {
          await client.query(
            `INSERT INTO course_group_members (group_id, student_email, first_name, last_name)
             VALUES ($1,$2,$3,$4) ON CONFLICT (group_id, student_email) DO UPDATE
             SET first_name = excluded.first_name, last_name = excluded.last_name`,
            [reservation.selected_group_id, reservation.email.trim().toLowerCase(), reservation.first_name, reservation.last_name],
          );
        }
        if (reservation.registration_type === 1 && scheduledSlot) {
          await client.query("DELETE FROM teacher_availability_slots WHERE slot = $1", [scheduledSlot]);
        }
        await client.query(
          "UPDATE reservations SET student_status = 'finalized', payment_status = 'paid' WHERE id = $1",
          [reservation.id],
        );
        await client.query("COMMIT");
        return NextResponse.json({ course: courseResult.rows[0] });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "update-course-period") {
      if (typeof body.id !== "string" || typeof body.slot !== "string" || typeof body.startsOn !== "string" || typeof body.endsOn !== "string" || body.endsOn < body.startsOn) {
        return NextResponse.json({ error: "Choose a valid course period." }, { status: 400 });
      }
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const existing = await client.query(
          `SELECT availability_slots, scheduled_slot FROM student_courses
           WHERE id = $1 AND course_type = 'individual' FOR UPDATE`,
          [body.id],
        );
        const course = existing.rows[0];
        if (!course || (course.scheduled_slot === null && !course.availability_slots.includes(body.slot))) {
          await client.query("ROLLBACK");
          return NextResponse.json({ error: "Course or proposed slot not found." }, { status: 404 });
        }
        await assertScheduleAvailable(client, body.slot, body.startsOn, body.endsOn, { courseId: body.id });
        const { rows } = await client.query(
          `UPDATE student_courses SET scheduled_slot = $1, scheduled_start_date = $2, scheduled_end_date = $3
           WHERE id = $4 RETURNING *`,
          [body.slot, body.startsOn, body.endsOn, body.id],
        );
        await client.query("COMMIT");
        return NextResponse.json({ course: rows[0] });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "delete-student") {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!email) return NextResponse.json({ error: "Student email is required." }, { status: 400 });
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        await client.query("DELETE FROM reservations WHERE lower(btrim(email)) = $1", [email]);
        await client.query("DELETE FROM student_courses WHERE student_email = $1", [email]);
        await client.query("DELETE FROM course_group_members WHERE student_email = $1", [email]);
        await client.query("DELETE FROM admin_student_notes WHERE student_email = $1", [email]);
        await client.query("COMMIT");
        return NextResponse.json({ ok: true });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "delete-reservation") {
      if (typeof body.id !== "string") return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
      await db.query("DELETE FROM reservations WHERE id = $1 AND is_demo = false", [body.id]);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown reservation action." }, { status: 400 });
  } catch (error) {
    return errorResponse(error);
  }
}