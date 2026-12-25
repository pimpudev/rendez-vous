import { assertDatabaseConfigured, db } from "../../../../lib/db";
import { parseByteRange, type HomeHeroMediaType } from "../../../../lib/home-hero-media";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    assertDatabaseConfigured();
    const params = new URL(request.url).searchParams;
    const result = await db.query<{ revision: string; media_type: HomeHeroMediaType; size: number }>(
      "SELECT revision::text, media_type, octet_length(image_data) AS size FROM home_hero_image WHERE id = true",
    );
    const media = result.rows[0];
    if (params.has("metadata")) {
      return Response.json({ version: media?.revision ?? null, mediaType: media?.media_type ?? null }, { headers });
    }
    if (!media || (params.has("version") && params.get("version") !== media.revision)) return new Response(null, { status: 404, headers });

    const range = parseByteRange(request.headers.get("range"), media.size);
    if (range === "unsatisfiable") {
      return new Response(null, { status: 416, headers: { ...headers, "Accept-Ranges": "bytes", "Content-Range": `bytes */${media.size}` } });
    }
    const start = range?.start ?? 0;
    const end = range?.end ?? media.size - 1;
    const data = await db.query<{ image_data: Buffer }>(
      "SELECT substring(image_data FROM $1 FOR $2) AS image_data FROM home_hero_image WHERE id = true AND revision = $3::bigint",
      [start + 1, end - start + 1, media.revision],
    );
    if (!data.rows[0]) return new Response(null, { status: 409, headers });

    return new Response(new Uint8Array(data.rows[0].image_data), {
      status: range ? 206 : 200,
      headers: {
        ...headers,
        "Accept-Ranges": "bytes",
        "Content-Length": String(end - start + 1),
        "Content-Type": media.media_type,
        "X-Content-Type-Options": "nosniff",
        ...(range ? { "Content-Range": `bytes ${start}-${end}/${media.size}` } : {}),
      },
    });
  } catch (error) {
    console.error("Impossible de charger le média d’accueil :", error);
    return Response.json({ error: "Média indisponible." }, { status: 503, headers });
  }
}
