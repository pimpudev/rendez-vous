import { NextResponse } from "next/server";
import { auth } from "../../../../lib/auth";
import { ReservationInputError, ReservationRateLimitError, submitReservation } from "../../../../lib/local-data";
import { ApiRequestError, assertTrustedOrigin, readJsonBody } from "../../../../lib/http-security";
import { buildReservationConfirmationEmail } from "../../../../lib/reservation-confirmation-email";
import { sendTransactionalEmail } from "../../../../lib/transactional-email";
import { db } from "../../../../lib/db";

export async function POST(request: Request) {
  try {
    assertTrustedOrigin(request);
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      return NextResponse.json({ error: "Connectez-vous pour réserver un cours." }, { status: 401 });
    }

    const nameParts = session.user.name.trim().split(/\s+/).filter(Boolean);
    const firstName = nameParts.length > 1 ? nameParts[0] : session.user.name.trim();
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "";
    const payload = await readJsonBody(request, 8_192);
    const reservation = {
      ...payload,
      first_name: firstName,
      last_name: lastName,
      email: session.user.email,
    };
    const reservationId = await submitReservation(reservation);
    const offer = String(payload.offer ?? "");
    const registrationType = Number(payload.registration_type);
    const offerDifficulty = String(payload.offer_difficulty ?? "beginner");
    let minimumPeople: number | undefined;
    if (registrationType === 3) {
      const offerResult = await db.query(
        "SELECT min_people, min_people_beginner, min_people_advanced, min_people_other FROM course_offers WHERE name_fr = $1 OR name_en = $1 LIMIT 1",
        [offer],
      );
      const offerRow = offerResult.rows[0];
      minimumPeople = offerRow
        ? offerDifficulty === "advanced"
          ? Number(offerRow.min_people_advanced ?? offerRow.min_people ?? 3)
          : Number(offerRow.min_people_beginner ?? offerRow.min_people_other ?? offerRow.min_people ?? 4)
        : 4;
    }
    const confirmation = buildReservationConfirmationEmail({
      firstName,
      offer,
      frenchLevel: String(payload.french_level ?? ""),
      format: registrationType === 1 ? "Individuel" : "Groupe",
      offerDetails: String(payload.offer_details ?? ""),
      registrationType,
      minimumPeople,
    });
    try {
      await sendTransactionalEmail({ to: session.user.email, ...confirmation });
    } catch (error) {
      console.error("Reservation confirmation email delivery failed:", error instanceof Error ? error.message : "unknown error");
    }
    return NextResponse.json({ id: reservationId }, { status: 201 });
  } catch (error) {
    if (error instanceof ApiRequestError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof ReservationInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof ReservationRateLimitError) {
      return NextResponse.json({ error: "Trop de demandes. Réessayez plus tard." }, { status: 429 });
    }
    return NextResponse.json({ error: "L’envoi a échoué. Réessayez plus tard." }, { status: 503 });
  }
}