import { NextResponse } from "next/server";
import { listCourseOffers } from "../../../../lib/course-offers-server";

export async function GET() {
  try {
    return NextResponse.json({ offers: await listCourseOffers() });
  } catch {
    return NextResponse.json({ error: "Les offres ne sont pas disponibles." }, { status: 503 });
  }
}