import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/auth-guard";
import { assertDatabaseConfigured, db } from "../../../../lib/db";
import { assertScheduleAvailable, ScheduleConflictError } from "../../../../lib/scheduling";
import { ApiRequestError, readJsonBody } from "../../../../lib/http-security";
import { buildCourseLifecycleEmail, type CourseLifecycleEvent } from "../../../../lib/course-lifecycle-email";
import { sendTransactionalEmail } from "../../../../lib/transactional-email";

async function notifyLifecycle(
  recipients: Array<{ email: string; first_name: string; offer: string; french_level?: string | null; course_type?: string | null; level_min?: string | null; level_max?: string | null; group_name?: string | null; schedule?: string | null; starts_on?: string | null; ends_on?: string | null }>,
  event: CourseLifecycleEvent,
) {
  const results = await Promise.allSettled(recipients.map((recipient) => sendTransactionalEmail({
    to: recipient.email,
    ...buildCourseLifecycleEmail(event, {
      firstName: recipient.first_name,
      offer: recipient.offer,
      frenchLevel: recipient.french_level ?? (recipient.level_min && recipient.level_max ? `${recipient.level_min} – ${recipient.level_max}` : recipient.level_min ?? recipient.level_max ?? undefined),
      format: recipient.course_type === "individual" ? "Individuel" : "Groupe",
      groupName: recipient.group_name ?? undefined,
      schedule: recipient.schedule ?? undefined,
      startsOn: recipient.starts_on ?? undefined,
      endsOn: recipient.ends_on ?? undefined,
    }),
  })));
  for (const result of results) {
    if (result.status === "rejected") console.error("Course lifecycle email failed.", result.reason);
  }
}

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
      db.query("SELECT id, slug, name_fr, min_people, offer_level, offer_level_custom, min_people_beginner, min_people_advanced, min_people_other FROM course_offers WHERE category IN ('group', 'individual_group') AND is_active = true ORDER BY name_fr"),
      db.query(`SELECT id, email, first_name, last_name, registration_type, offer, french_level, offer_difficulty, comment,
          offer_details, availability_slots, student_status, payment_status, selected_group_id, created_at
        FROM reservations WHERE is_demo = false ORDER BY created_at DESC`),
      db.query(`SELECT id, student_email, first_name, last_name, course_type, offer, offer_details,
          availability_slots, selected_group_id, scheduled_slot, scheduled_start_date,
          scheduled_end_date, comment, source_registration_id, created_at
        FROM student_courses ORDER BY created_at DESC`),
      db.query("SELECT group_id, student_email, first_name, last_name, status, source_registration_id FROM course_group_members"),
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
      students: [...students.values()].sort((a, b) => {
        const aName = a.last_name + " " + a.first_name;
        const bName = b.last_name + " " + b.first_name;
        return aName.localeCompare(bName, "fr");
      }),
      individualCourses: courses.rows.filter((course) => course.course_type === "individual"),
      requests: reservations.rows,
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

    if (body.action === "group-status") {
      if (typeof body.groupId !== "string" || !["waiting_paiements", "started"].includes(String(body.status))) {
        return NextResponse.json({ error: "Invalid group status." }, { status: 400 });
      }
      const targetStatus = body.status as "waiting_paiements" | "started";
      const client = await db.connect();
      let recipients: Parameters<typeof notifyLifecycle>[0] = [];
      try {
        await client.query("BEGIN");
        const groupResult = await client.query(
          "SELECT * FROM course_groups WHERE id = $1 FOR UPDATE",
          [body.groupId],
        );
        const group = groupResult.rows[0];
        if (!group) throw new ApiRequestError("Group not found.", 404);
        if (targetStatus === "waiting_paiements" && group.status !== "waiting_people") {
          throw new ApiRequestError("Only a group waiting for participants can be validated for payment.", 409);
        }
        if (targetStatus === "started" && group.status !== "waiting_paiements") {
          throw new ApiRequestError("Only a group waiting for payment can be finalized.", 409);
        }
        const memberCountResult = await client.query(
          "SELECT count(*)::int AS count FROM course_group_members WHERE group_id = $1",
          [body.groupId],
        );
        const memberCount = Number(memberCountResult.rows[0]?.count ?? 0);
        const finalStatus = targetStatus === "started" && memberCount >= 8 ? "full" : targetStatus;
        await client.query(
          "UPDATE course_groups SET status = $1, is_open = $2 WHERE id = $3",
          [finalStatus, finalStatus !== "full", body.groupId],
        );
        if (targetStatus === "waiting_paiements") {
          await client.query(
            "UPDATE reservations SET student_status = 'waiting_paiement' WHERE selected_group_id = $1 AND registration_type = 3 AND student_status = 'waiting_list' AND is_demo = false",
            [body.groupId],
          );
          await client.query(
            "UPDATE course_group_members SET status = 'payment_pending' WHERE group_id = $1 AND source_registration_id IN (SELECT id FROM reservations WHERE selected_group_id = $1 AND student_status = 'waiting_paiement')",
            [body.groupId],
          );
          recipients = (await client.query(
            `SELECT m.student_email AS email, m.first_name, g.offer, g.group_name,
                    g.level_min, g.level_max, g.schedule_description AS schedule, g.starts_on, g.ends_on
             FROM course_group_members m JOIN course_groups g ON g.id = m.group_id
             WHERE m.group_id = $1`,
            [body.groupId],
          )).rows;
        } else {
          await client.query(
            "UPDATE reservations SET student_status = 'finalized' WHERE selected_group_id = $1 AND student_status = 'paied' AND is_demo = false",
            [body.groupId],
          );
          recipients = (await client.query(
            `SELECT m.student_email AS email, m.first_name, g.offer, g.group_name,
                    g.level_min, g.level_max, g.schedule_description AS schedule, g.starts_on, g.ends_on
             FROM course_group_members m JOIN course_groups g ON g.id = m.group_id
             WHERE m.group_id = $1`,
            [body.groupId],
          )).rows;
        }
        await client.query("COMMIT");
        await notifyLifecycle(recipients, targetStatus === "waiting_paiements" ? "group_payment_open" : "group_started");
        return NextResponse.json({ ok: true, status: finalStatus });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "assign-request") {
      if (typeof body.reservationId !== "string" || typeof body.groupId !== "string") {
        return NextResponse.json({ error: "Invalid group request assignment." }, { status: 400 });
      }
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const requestResult = await client.query(
          "SELECT * FROM reservations WHERE id = $1 AND is_demo = false AND registration_type IN (2, 3) FOR UPDATE",
          [body.reservationId],
        );
        const reservation = requestResult.rows[0];
        if (!reservation) throw new ApiRequestError("Group request not found.", 404);

        const groupResult = await client.query(
          `SELECT g.id, g.offer, g.group_name, g.scheduled_slot, g.starts_on, g.ends_on,
                  g.level_min, g.level_max, g.status, g.is_open,
                  (SELECT count(*)::int FROM course_group_members m WHERE m.group_id = g.id) AS member_count
           FROM course_groups g WHERE g.id = $1 FOR UPDATE`,
          [body.groupId],
        );
        const group = groupResult.rows[0];
        const eligibleGroup = Boolean(group?.is_open) && (reservation.registration_type === 3
          ? group?.status === "waiting_people"
          : ["waiting_paiements", "started"].includes(group?.status));
        if (!group || group.offer !== reservation.offer || !eligibleGroup) {
          throw new ApiRequestError("Choose an eligible group for this course.", 400);
        }
        if (Number(group.member_count) >= 8) throw new ApiRequestError("This group is full.", 409);

        const levelOrder = ["COMPLETE BEGINNER", "A1", "A2", "B1", "B2", "C1", "C2"];
        const requestLevelIndex = levelOrder.indexOf(reservation.french_level);
        const minIndex = levelOrder.indexOf(group.level_min);
        const maxIndex = levelOrder.indexOf(group.level_max);
        if (requestLevelIndex >= 0 && minIndex >= 0 && maxIndex >= 0 && (requestLevelIndex < minIndex || requestLevelIndex > maxIndex)) {
          throw new ApiRequestError("The group's level range does not include this request.", 400);
        }

        const requestStatus = reservation.registration_type === 3 && group.status === "waiting_people"
          ? "waiting_list"
          : reservation.student_status === "waiting_paiement" ? "waiting_paiement" : "waiting_list";
        await client.query(
          `UPDATE reservations SET selected_group_id = $1, group_name = $2,
             student_status = $3, payment_status = 'pending', course_status = 'group_pending'
           WHERE id = $4`,
          [group.id, group.group_name, requestStatus, reservation.id],
        );
        await client.query(
          `INSERT INTO course_group_members (group_id, student_email, first_name, last_name, status, source_registration_id)
           VALUES ($1,$2,$3,$4,'payment_pending',$5)
           ON CONFLICT (group_id, student_email) DO UPDATE SET
             first_name = excluded.first_name, last_name = excluded.last_name,
             status = 'payment_pending', source_registration_id = excluded.source_registration_id`,
          [group.id, reservation.email.trim().toLowerCase(), reservation.first_name, reservation.last_name, reservation.id],
        );
        await client.query("COMMIT");
        return NextResponse.json({ ok: true, status: requestStatus });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "request-payment") {
      if (typeof body.reservationId !== "string") {
        return NextResponse.json({ error: "Invalid reservation." }, { status: 400 });
      }
      const client = await db.connect();
      let recipient: Parameters<typeof notifyLifecycle>[0][number] | null = null;
      try {
        await client.query("BEGIN");
        const requestResult = await client.query(
          `SELECT id, email, first_name, last_name, offer, french_level, offer_difficulty, registration_type, selected_group_id
           FROM reservations WHERE id = $1 AND is_demo = false
             AND registration_type IN (1, 2) AND student_status = 'waiting_list'
           FOR UPDATE`,
          [body.reservationId],
        );
        const reservation = requestResult.rows[0];
        if (!reservation) throw new ApiRequestError("Request not found or not eligible for acceptance.", 404);
        let group: Record<string, unknown> | null = null;
        if (reservation.registration_type === 2 && reservation.selected_group_id) {
          const groupResult = await client.query(
            "SELECT id, offer, group_name, schedule_description, starts_on, ends_on, status, is_open FROM course_groups WHERE id = $1 FOR UPDATE",
            [reservation.selected_group_id],
          );
          group = groupResult.rows[0] ?? null;
          if (!group || !group.is_open || !["waiting_paiements", "started"].includes(String(group.status))) {
            throw new ApiRequestError("This group is no longer accepting requests.", 409);
          }
          const countResult = await client.query(
            `SELECT count(*)::int AS count,
                    bool_or(lower(btrim(student_email)) = $2) AS already_member
             FROM course_group_members WHERE group_id = $1`,
            [reservation.selected_group_id, reservation.email.trim().toLowerCase()],
          );
          const existingMember = Boolean(countResult.rows[0]?.already_member);
          const currentCount = Number(countResult.rows[0]?.count ?? 0);
          if (!existingMember && currentCount >= 8) throw new ApiRequestError("This group is full.", 409);
          await client.query(
            `INSERT INTO course_group_members (group_id, student_email, first_name, last_name, status, source_registration_id)
             VALUES ($1,$2,$3,$4,'payment_pending',$5)
             ON CONFLICT (group_id, student_email) DO UPDATE SET
               first_name = excluded.first_name, last_name = excluded.last_name,
               status = 'payment_pending', source_registration_id = excluded.source_registration_id`,
            [reservation.selected_group_id, reservation.email.trim().toLowerCase(), reservation.first_name, reservation.last_name, reservation.id],
          );
          const newCount = currentCount + (existingMember ? 0 : 1);
          if (group.status === "started" && newCount >= 8) {
            await client.query("UPDATE course_groups SET status = 'full', is_open = false WHERE id = $1", [reservation.selected_group_id]);
          }
        }
        await client.query(
          "UPDATE reservations SET student_status = 'waiting_paiement', payment_status = 'pending' WHERE id = $1",
          [reservation.id],
        );
        recipient = {
          email: reservation.email,
          first_name: reservation.first_name,
          offer: reservation.offer,
          french_level: reservation.french_level,
          course_type: reservation.registration_type === 1 ? "individual" : "group",
          group_name: group?.group_name as string | null | undefined,
          schedule: group?.schedule_description as string | null | undefined,
          starts_on: group?.starts_on as string | null | undefined,
          ends_on: group?.ends_on as string | null | undefined,
        };
        await client.query("COMMIT");
        await notifyLifecycle(recipient ? [recipient] : [], "payment_requested");
        return NextResponse.json({ ok: true, status: "waiting_paiement" });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "cancel-request") {
      if (typeof body.reservationId !== "string") {
        return NextResponse.json({ error: "Invalid reservation." }, { status: 400 });
      }
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const reservationResult = await client.query(
          "SELECT id, email, selected_group_id FROM reservations WHERE id = $1 AND is_demo = false FOR UPDATE",
          [body.reservationId],
        );
        const reservation = reservationResult.rows[0];
        if (!reservation) throw new ApiRequestError("Request not found.", 404);

        await client.query(
          "DELETE FROM course_group_members WHERE source_registration_id = $1 OR (group_id = $2 AND lower(btrim(student_email)) = lower(btrim($3)))",
          [body.reservationId, reservation.selected_group_id, reservation.email],
        );
        if (reservation.selected_group_id) {
          await client.query(
            `UPDATE course_groups SET status = 'started',
               is_open = COALESCE((SELECT is_active FROM course_offers WHERE name_fr = course_groups.offer LIMIT 1), true)
             WHERE id = $1 AND status = 'full'
               AND (SELECT count(*) FROM course_group_members WHERE group_id = $1) < 8`,
            [reservation.selected_group_id],
          );
        }
        await client.query("DELETE FROM student_courses WHERE source_registration_id = $1", [body.reservationId]);
        await client.query(
          "UPDATE reservations SET student_status = 'canceled', payment_status = 'pending', selected_group_id = NULL, group_name = NULL, course_status = 'unassigned' WHERE id = $1",
          [body.reservationId],
        );
        await client.query("COMMIT");
        return NextResponse.json({ ok: true, status: "canceled" });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "request-status") {
      if (typeof body.reservationId !== "string" || !["finalized", "canceled"].includes(String(body.status))) {
        return NextResponse.json({ error: "Invalid request status." }, { status: 400 });
      }
      const status = String(body.status);
      const paymentStatus = status === "finalized" ? "paid" : "pending";
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const reservationResult = await client.query(
          "SELECT registration_type, selected_group_id FROM reservations WHERE id = $1 AND is_demo = false FOR UPDATE",
          [body.reservationId],
        );
        const reservation = reservationResult.rows[0];
        if (!reservation) throw new ApiRequestError("Request not found.", 404);
        await client.query(
          "UPDATE reservations SET student_status = $1, payment_status = $2 WHERE id = $3",
          [status, paymentStatus, body.reservationId],
        );
        if (status === "canceled") {
          await client.query(
            "UPDATE reservations SET selected_group_id = NULL, group_name = NULL, course_status = 'unassigned' WHERE id = $1",
            [body.reservationId],
          );
          await client.query(
            "DELETE FROM course_group_members WHERE source_registration_id = $1",
            [body.reservationId],
          );
        }
        if (reservation.registration_type === 1 && status === "finalized") {
          await client.query(
            `INSERT INTO student_courses (
               student_email, first_name, last_name, course_type, offer, offer_details,
               availability_slots, comment, source_registration_id
             )
             SELECT lower(btrim(email)), first_name, last_name, 'individual', offer, offer_details,
               availability_slots, comment, id
             FROM reservations WHERE id = $1
             ON CONFLICT (source_registration_id) DO NOTHING`,
            [body.reservationId],
          );
        }
        if (status === "canceled" && reservation.selected_group_id) {
          await client.query(
            "DELETE FROM course_group_members WHERE group_id = $1 AND source_registration_id = $2",
            [reservation.selected_group_id, body.reservationId],
          );
          await client.query(
            `UPDATE course_groups SET status = 'started',
               is_open = COALESCE((SELECT is_active FROM course_offers WHERE name_fr = course_groups.offer LIMIT 1), true)
             WHERE id = $1 AND status = 'full'
               AND (SELECT count(*) FROM course_group_members WHERE group_id = $1) < 8`,
            [reservation.selected_group_id],
          );
        }
        await client.query("COMMIT");
        return NextResponse.json({ ok: true, status });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "member-payment") {
      if (typeof body.groupId !== "string" || typeof body.email !== "string" || typeof body.paid !== "boolean") {
        return NextResponse.json({ error: "Invalid member payment status." }, { status: 400 });
      }
      const email = body.email.trim().toLowerCase();
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const reservationResult = await client.query(
          `SELECT r.id, r.first_name, r.last_name, r.email, r.offer, r.registration_type, r.french_level,
                  g.group_name, g.level_min, g.level_max, g.schedule_description AS schedule, g.starts_on, g.ends_on
           FROM reservations r JOIN course_groups g ON g.id = r.selected_group_id
           WHERE lower(btrim(r.email)) = $1 AND r.selected_group_id = $2 AND r.registration_type IN (2, 3)
             AND r.is_demo = false AND r.student_status = 'waiting_paiement'
           ORDER BY r.created_at DESC LIMIT 1 FOR UPDATE OF r`,
          [email, body.groupId],
        );
        const sourceRegistrationId = reservationResult.rows[0]?.id as string | null;
        if (!sourceRegistrationId) throw new ApiRequestError("Pending group request not found.", 404);
        const reservation = reservationResult.rows[0];
        const requestStatus = body.paid
          ? Number(reservation.registration_type) === 3 ? "paied" : "finalized"
          : "waiting_paiement";
        const memberStatus = body.paid ? "enrolled" : "payment_pending";
        await client.query(
          `INSERT INTO course_group_members (group_id, student_email, first_name, last_name, status, source_registration_id)
           VALUES ($1,$2,$3,$4,$5,$6)
           ON CONFLICT (group_id, student_email) DO UPDATE SET
             first_name = excluded.first_name, last_name = excluded.last_name,
             status = excluded.status, source_registration_id = excluded.source_registration_id`,
          [body.groupId, email, reservation.first_name, reservation.last_name, memberStatus, sourceRegistrationId],
        );

        if (sourceRegistrationId) {
          await client.query(
            "UPDATE reservations SET payment_status = $1, student_status = $2, course_status = $3 WHERE id = $4",
            [body.paid ? "paid" : "pending", requestStatus, body.paid ? "group_assigned" : "group_pending", sourceRegistrationId],
          );
          if (body.paid) {
            await client.query(
              `INSERT INTO student_courses (
                 student_email, first_name, last_name, course_type, offer, offer_details,
                 availability_slots, selected_group_id, comment, source_registration_id,
                 scheduled_slot, scheduled_start_date, scheduled_end_date
               )
               SELECT lower(btrim(r.email)), r.first_name, r.last_name, 'group', r.offer,
                 'Groupe ' || g.group_name || ' – ' || g.schedule_description,
                 r.availability_slots, g.id, r.comment, r.id, g.scheduled_slot, g.starts_on, g.ends_on
               FROM reservations r JOIN course_groups g ON g.id = $2
               WHERE r.id = $1
               ON CONFLICT (source_registration_id) DO UPDATE SET
                 selected_group_id = excluded.selected_group_id, offer_details = excluded.offer_details,
                 scheduled_slot = excluded.scheduled_slot, scheduled_start_date = excluded.scheduled_start_date,
                 scheduled_end_date = excluded.scheduled_end_date`,
              [sourceRegistrationId, body.groupId],
            );
          } else {
            await client.query("DELETE FROM student_courses WHERE source_registration_id = $1", [sourceRegistrationId]);
          }
        }
        await client.query("COMMIT");
        if (body.paid) await notifyLifecycle([{ ...reservation, email }], "payment_received");
        return NextResponse.json({ ok: true, status: requestStatus });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }

    if (body.action === "delete-individual-course") {
      if (typeof body.courseId !== "string") {
        return NextResponse.json({ error: "Invalid individual course." }, { status: 400 });
      }
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const courseResult = await client.query(
          "SELECT source_registration_id, scheduled_slot, availability_slots FROM student_courses WHERE id = $1 AND course_type = 'individual' FOR UPDATE",
          [body.courseId],
        );
        if (!courseResult.rows[0]) throw new ApiRequestError("Individual course not found.", 404);
        const sourceRegistrationId = courseResult.rows[0].source_registration_id as string | null;
        const scheduledSlot = courseResult.rows[0].scheduled_slot as string | null;
        const availabilitySlots = Array.isArray(courseResult.rows[0].availability_slots) ? courseResult.rows[0].availability_slots as string[] : [];
        const slotToReopen = scheduledSlot || (availabilitySlots.length === 1 ? availabilitySlots[0] : null);
        await client.query("DELETE FROM student_courses WHERE id = $1 AND course_type = 'individual'", [body.courseId]);
        if (slotToReopen) {
          await client.query(
            "INSERT INTO teacher_availability_slots (slot, starts_on, ends_on) VALUES ($1, NULL, NULL) ON CONFLICT (slot) DO NOTHING",
            [slotToReopen],
          );
          await client.query("DELETE FROM teacher_availability_closures WHERE slot = $1", [slotToReopen]);
        }
        if (sourceRegistrationId) {
          await client.query(
            "UPDATE reservations SET student_status = 'canceled', payment_status = 'pending', course_status = 'unassigned' WHERE id = $1",
            [sourceRegistrationId],
          );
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

    if (body.action === "delete-group") {
      if (typeof body.groupId !== "string") {
        return NextResponse.json({ error: "Invalid group." }, { status: 400 });
      }
      const client = await db.connect();
      try {
        await client.query("BEGIN");
        const groupResult = await client.query(
          "SELECT id, scheduled_slot FROM course_groups WHERE id = $1 FOR UPDATE",
          [body.groupId],
        );
        if (!groupResult.rows[0]) throw new ApiRequestError("Group not found.", 404);
        const scheduledSlot = groupResult.rows[0].scheduled_slot as string | null;

        await client.query("DELETE FROM student_courses WHERE selected_group_id = $1", [body.groupId]);
        await client.query("DELETE FROM course_group_members WHERE group_id = $1", [body.groupId]);
        await client.query(
          `UPDATE reservations
           SET selected_group_id = NULL, group_name = NULL,
               student_status = 'canceled', payment_status = 'pending', course_status = 'unassigned'
           WHERE selected_group_id = $1`,
          [body.groupId],
        );
        await client.query("DELETE FROM course_groups WHERE id = $1", [body.groupId]);
        if (scheduledSlot) {
          await client.query(
            "INSERT INTO teacher_availability_slots (slot, starts_on, ends_on) VALUES ($1, NULL, NULL) ON CONFLICT (slot) DO NOTHING",
            [scheduledSlot],
          );
          await client.query("DELETE FROM teacher_availability_closures WHERE slot = $1", [scheduledSlot]);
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
        const offerResult = await client.query("SELECT id FROM course_offers WHERE category IN ('group', 'individual_group') AND name_fr = $1 AND is_active = true", [offer]);
        if (!offerResult.rowCount) throw new ApiRequestError("Choose an active group offer.", 400);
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
          const groupResult = await client.query<{ offer: string; group_name: string; level_min: string | null; level_max: string | null; status: string; is_open: boolean }>(
            "SELECT offer, group_name, level_min, level_max, status, is_open FROM course_groups WHERE id = $1 FOR UPDATE",
            [body.groupId],
          );
          const group = groupResult.rows[0];
          if (!group || !group.is_open || group.status === "full") throw new ApiRequestError("Choose an open group that is not full.", 400);
          const countResult = await client.query("SELECT count(*)::int AS count FROM course_group_members WHERE group_id = $1", [body.groupId]);
          if (Number(countResult.rows[0]?.count ?? 0) >= 8) throw new ApiRequestError("This group is full.", 409);
          const levelOrder = ["COMPLETE BEGINNER", "A1", "A2", "B1", "B2", "C1", "C2"];
          const minIndex = levelOrder.indexOf(group.level_min ?? "");
          const maxIndex = levelOrder.indexOf(group.level_max ?? "");
          const matchingLevels = minIndex >= 0 && maxIndex >= minIndex ? levelOrder.slice(minIndex, maxIndex + 1) : [];
          const requestResult = matchingLevels.length > 0 ? await client.query<{ id: string }>(
            `SELECT id FROM reservations
             WHERE lower(btrim(email)) = $1 AND offer = $2 AND registration_type IN (2, 3)
               AND student_status IN ('waiting_list', 'waiting_paiement', 'paied') AND french_level = ANY($3::text[])
               AND (selected_group_id IS NULL OR selected_group_id = $4)
             ORDER BY CASE WHEN selected_group_id = $4 THEN 0 ELSE 1 END, created_at DESC
             LIMIT 1 FOR UPDATE`,
            [email, group.offer, matchingLevels, body.groupId],
          ) : { rows: [] as { id: string }[] };
          const sourceRegistrationId = requestResult.rows[0]?.id ?? null;
          if (sourceRegistrationId) {
            await client.query(
              `UPDATE reservations SET selected_group_id = $1, group_name = $2,
                 student_status = CASE WHEN student_status = 'waiting_paiement' THEN student_status ELSE 'waiting_list' END,
                 payment_status = 'pending', course_status = 'group_pending'
               WHERE id = $3`,
              [body.groupId, group.group_name, sourceRegistrationId],
            );
          }
          await client.query(
            `INSERT INTO course_group_members (group_id, student_email, first_name, last_name, status, source_registration_id)
             VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (group_id, student_email) DO UPDATE
             SET first_name = excluded.first_name, last_name = excluded.last_name,
                 status = excluded.status, source_registration_id = COALESCE(excluded.source_registration_id, course_group_members.source_registration_id)`,
            [body.groupId, email, String(body.firstName ?? ""), String(body.lastName ?? ""), sourceRegistrationId ? "payment_pending" : "enrolled", sourceRegistrationId],
          );
          const memberCountResult = await client.query("SELECT count(*)::int AS count FROM course_group_members WHERE group_id = $1", [body.groupId]);
          if (group.status === "started" && Number(memberCountResult.rows[0]?.count ?? 0) >= 8) {
            await client.query("UPDATE course_groups SET status = 'full', is_open = false WHERE id = $1", [body.groupId]);
          }
          await client.query(
            `UPDATE student_courses SET selected_group_id = $1
             WHERE student_email = $2 AND course_type = 'group' AND selected_group_id IS NULL`,
            [body.groupId, email],
          );
        } else {
          const memberResult = await client.query<{ source_registration_id: string | null }>(
            "SELECT source_registration_id FROM course_group_members WHERE group_id = $1 AND student_email = $2 FOR UPDATE",
            [body.groupId, email],
          );
          await client.query("DELETE FROM course_group_members WHERE group_id = $1 AND student_email = $2", [body.groupId, email]);
          await client.query(
            `UPDATE course_groups SET status = 'started',
               is_open = COALESCE((SELECT is_active FROM course_offers WHERE name_fr = course_groups.offer LIMIT 1), true)
             WHERE id = $1 AND status = 'full'
               AND (SELECT count(*) FROM course_group_members WHERE group_id = $1) < 8`,
            [body.groupId],
          );
          await client.query("UPDATE student_courses SET selected_group_id = NULL WHERE selected_group_id = $1 AND student_email = $2", [body.groupId, email]);
          if (memberResult.rows[0]?.source_registration_id) {
            await client.query(
              `UPDATE reservations SET selected_group_id = NULL, group_name = NULL,
                 student_status = 'waiting_list', payment_status = 'pending', course_status = 'group_pending'
               WHERE id = $1`,
              [memberResult.rows[0].source_registration_id],
            );
          }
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