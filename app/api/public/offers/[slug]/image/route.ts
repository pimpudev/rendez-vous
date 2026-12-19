import { assertDatabaseConfigured, db } from "../../../../../../lib/db";
import { createOfferImagePreview } from "../../../../../../lib/offer-images";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    assertDatabaseConfigured();
    const searchParams = new URL(_request.url).searchParams;
    const kind = searchParams.get("kind") === "photo" ? "photo" : "gif";
    const showStill = searchParams.get("still") === "1";
    const result = await db.query<{
      image_data: Uint8Array | null;
      image_mime_type: string | null;
      image_preview_data: Uint8Array | null;
      photo_data: Uint8Array | null;
      photo_mime_type: string | null;
    }>(
      "SELECT image_data, image_mime_type, image_preview_data, photo_data, photo_mime_type FROM course_offers WHERE slug = $1 AND is_active = true",
      [slug],
    );
    const offer = result.rows[0];
    const imageData = kind === "photo" ? offer?.photo_data : offer?.image_data;
    const mimeType = kind === "photo" ? offer?.photo_mime_type : offer?.image_mime_type;
    if (!imageData || !mimeType) return new Response(null, { status: 404 });
    const previewData = kind === "gif" && showStill && mimeType === "image/gif"
      ? offer?.image_preview_data ?? await createOfferImagePreview(imageData, mimeType)
      : null;
    const responseData = previewData ?? imageData;
    const responseMimeType = previewData ? "image/jpeg" : mimeType;

    return new Response(new Uint8Array(responseData), {
      headers: {
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "Content-Type": responseMimeType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.json({ error: "Image unavailable." }, { status: 503 });
  }
}
