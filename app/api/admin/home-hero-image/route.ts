import { requireAdmin } from "../../../../lib/auth-guard";
import { assertDatabaseConfigured, db } from "../../../../lib/db";
import { prepareHomeHeroImage, validateHomeHeroVideo } from "../../../../lib/home-hero-image";
import { maxHomeHeroVideoBytes, type HomeHeroMediaType } from "../../../../lib/home-hero-media";
import { ApiRequestError, assertTrustedOrigin, readLimitedBody } from "../../../../lib/http-security";
import { detectOfferImageType, maxOfferImageBytes } from "../../../../lib/offer-images";

export async function POST(request: Request) {
  try {
    await requireAdmin();
    assertTrustedOrigin(request);
    assertDatabaseConfigured();

    const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() || null;
    const bytes = await readLimitedBody(request, contentType?.startsWith("image/") ? maxOfferImageBytes : maxHomeHeroVideoBytes);
    const isImage = Boolean(detectOfferImageType(bytes));
    if (isImage && bytes.byteLength > maxOfferImageBytes) {
      throw new ApiRequestError("L’image ne doit pas dépasser 5 Mo.", 413);
    }
    let data: Buffer;
    let mediaType: HomeHeroMediaType;
    if (isImage) {
      data = await prepareHomeHeroImage(bytes, contentType);
      mediaType = "image/webp";
    } else {
      mediaType = await validateHomeHeroVideo(bytes, contentType);
      data = Buffer.from(bytes);
    }
    const result = await db.query<{ revision: string }>(
      `INSERT INTO home_hero_image (id, image_data, media_type) VALUES (true, $1, $2)
       ON CONFLICT (id) DO UPDATE SET image_data = EXCLUDED.image_data, media_type = EXCLUDED.media_type, revision = home_hero_image.revision + 1
       RETURNING revision::text`,
      [data, mediaType],
    );
    return Response.json({ version: result.rows[0].revision, mediaType }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return Response.json({ error: "Connectez-vous à l’administration." }, { status: 401 });
    }
    if (error instanceof ApiRequestError) {
      const message = error.status === 413 && error.message === "Request body is too large."
        ? (request.headers.get("content-type")?.startsWith("image/") ? "L’image ne doit pas dépasser 5 Mo." : "La vidéo ne doit pas dépasser 50 Mo.")
        : error.message;
      return Response.json({ error: message }, { status: error.status });
    }
    console.error("Impossible d’enregistrer le média d’accueil :", error);
    return Response.json({ error: "Impossible d’enregistrer le fichier. Veuillez réessayer." }, { status: 500 });
  }
}
