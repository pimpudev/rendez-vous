import { assertDatabaseConfigured, db } from "../../../../../../lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    assertDatabaseConfigured();
    const result = await db.query<{ image_data: Uint8Array | null; image_mime_type: string | null }>(
      "SELECT image_data, image_mime_type FROM course_offers WHERE slug = $1 AND is_active = true",
      [slug],
    );
    const image = result.rows[0];
    if (!image?.image_data || !image.image_mime_type) return new Response(null, { status: 404 });

    return new Response(new Uint8Array(image.image_data), {
      headers: {
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "Content-Type": image.image_mime_type,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json({ error: "Image unavailable." }, { status: 503 });
  }
}
