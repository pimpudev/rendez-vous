import { NextResponse } from "next/server";
import { auth } from "../../../../lib/auth";
import { ReservationInputError, ReservationRateLimitError, submitReservation } from "../../../../lib/local-data";
import { ApiRequestError, assertTrustedOrigin, readJsonBody } from "../../../../lib/http-security";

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
    const reservationId = await submitReservation({
      ...payload,
      first_name: firstName,
      last_name: lastName,
      email: session.user.email,
    });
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