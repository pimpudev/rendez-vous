import { NextRequest, NextResponse } from "next/server";
import { getOpenGroups } from "../../../../lib/local-data";

export async function GET(request: NextRequest) {
  const offer = request.nextUrl.searchParams.get("offer")?.trim();
  if (!offer || offer.length > 200) return NextResponse.json({ error: "Offre invalide." }, { status: 400 });

  try {
    return NextResponse.json({ groups: await getOpenGroups(offer) });
  } catch {
    return NextResponse.json({ error: "Les groupes ne sont pas disponibles." }, { status: 503 });
  }
}