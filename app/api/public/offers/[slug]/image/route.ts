import { assertDatabaseConfigured, db } from "../../../../../../lib/db";
import { createOfferImagePreview } from "../../../../../../lib/offer-images";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    assertDatabaseConfigured();
    const showStill = new URL(_request.url).searchParams.get("still") === "1";
    const result = await db.query<{ image_data: Uint8Array | null; image_mime_type: string | null; image_preview_data: Uint8Array | null }>(
      "SELECT image_data, image_mime_type, image_preview_data FROM course_offers WHERE slug = $1 AND is_active = true",
      [slug],
    );
    const image = result.rows[0];
    if (!image?.image_data || !image.image_mime_type) return new Response(null, { status: 404 });
    const previewData = showStill && image.image_mime_type === "image/gif"
      ? image.image_preview_data ?? await createOfferImagePreview(image.image_data, image.image_mime_type)
      : null;
    const imageData = previewData ?? image.image_data;
    const mimeType = previewData ? "image/jpeg" : image.image_mime_type;

    return new Response(new Uint8Array(imageData), {
      headers: {
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "Content-Type": mimeType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json({ error: "Image unavailable." }, { status: 503 });
  }
}
