import { NextResponse } from "next/server";
import { getOpenAvailability } from "../../../../lib/local-data";

export async function GET() {
  try {
    return NextResponse.json({ slots: await getOpenAvailability() });
  } catch {
    return NextResponse.json({ error: "Les disponibilités ne sont pas disponibles." }, { status: 503 });
  }
}