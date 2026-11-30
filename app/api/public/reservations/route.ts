import { NextResponse } from "next/server";
import { ReservationInputError, ReservationRateLimitError, submitReservation } from "../../../../lib/local-data";
import { ApiRequestError, assertTrustedOrigin, readJsonBody } from "../../../../lib/http-security";

export async function POST(request: Request) {
  try {
    assertTrustedOrigin(request);
    const reservationId = await submitReservation(await readJsonBody(request, 8_192));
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