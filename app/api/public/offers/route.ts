import { NextResponse } from "next/server";
import { listCourseOffers } from "../../../../lib/course-offers-server";

export async function GET() {
  try {
    const offers = await listCourseOffers();
    // If database is not available, return null to signal client-side fallback
    if (offers === null) {
      return NextResponse.json({ offers: null });
    }
    return NextResponse.json({ offers });
  } catch {
    return NextResponse.json({ error: "Les offres ne sont pas disponibles." }, { status: 503 });
  }
}