import { NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { headers } from "next/headers";
import { auth } from "../../../../lib/auth";
import { assertDatabaseConfigured, db } from "../../../../lib/db";

export async function GET(request: Request) {
  if (!getSessionCookie(request)) {
    return NextResponse.json({ error: "Sign-in required." }, { status: 401 });
  }

  let session;
  try {
    session = await auth.api.getSession({ headers: await headers() });
  } catch {
    return NextResponse.json({ error: "Unable to verify your session." }, { status: 503 });
  }
  if (!session) {
    return NextResponse.json({ error: "Sign-in required." }, { status: 401 });
  }

  try {
    assertDatabaseConfigured();
    const email = session.user.email.trim().toLowerCase();
    const [reservations, courses] = await Promise.all([
      db.query(
        `SELECT id, offer, offer_details, registration_type, student_status, selected_group_id,
          availability_slots, comment, created_at
         FROM reservations WHERE lower(btrim(email)) = $1 ORDER BY created_at DESC`,
        [email],
      ),
      db.query(
        `SELECT id, course_type, offer, offer_details, scheduled_slot,
          scheduled_start_date, scheduled_end_date, selected_group_id, comment, created_at
         FROM student_courses WHERE student_email = $1 ORDER BY created_at DESC`,
        [email],
      ),
    ]);

    return NextResponse.json({
      user: { name: session.user.name, email },
      reservations: reservations.rows,
      courses: courses.rows,
    });
  } catch {
    return NextResponse.json({ error: "Unable to load your account." }, { status: 503 });
  }
}
