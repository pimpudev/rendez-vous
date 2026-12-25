import sharp from "sharp";
import { BufferSource, EncodedPacketSink, Input, MP4, WEBM } from "mediabunny";
import { ApiRequestError } from "./http-security";
import { detectOfferImageType } from "./offer-images";
import type { HomeHeroMediaType } from "./home-hero-media";

export async function prepareHomeHeroImage(bytes: Uint8Array, contentType: string | null): Promise<Buffer> {
  const imageType = detectOfferImageType(bytes);
  if (!imageType || imageType === "image/gif" || (contentType && contentType !== imageType)) {
    throw new ApiRequestError("Choisissez une image JPEG, PNG ou WebP valide.", 400);
  }

  try {
    return await sharp(Buffer.from(bytes), { limitInputPixels: 40_000_000, failOn: "warning" })
      .rotate()
      .resize({ width: 2560, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw new ApiRequestError("L’image est endommagée ou ses dimensions sont trop grandes.", 400);
  }
}

export async function validateHomeHeroVideo(bytes: Uint8Array, contentType: string | null): Promise<HomeHeroMediaType> {
  const input = new Input({ source: new BufferSource(bytes), formats: [MP4, WEBM] });
  try {
    const format = await input.getFormat();
    const mimeType = format === MP4 ? "video/mp4" : format === WEBM ? "video/webm" : null;
    if (!mimeType || (contentType && contentType !== mimeType)) {
      throw new ApiRequestError("Choisissez une vidéo MP4 ou WebM valide.", 400);
    }

    const track = await input.getPrimaryVideoTrack();
    const codec = await track?.getCodec();
    if (!track || (mimeType === "video/mp4" && codec !== "avc") || (mimeType === "video/webm" && codec !== "vp8" && codec !== "vp9")) {
      throw new ApiRequestError("Utilisez une vidéo MP4 en H.264 ou WebM en VP8/VP9.", 400);
    }
    const duration = await track.computeDuration({ skipLiveWait: true });
    const packets = new EncodedPacketSink(track);
    if (!Number.isFinite(duration) || duration <= 0 || !await packets.getFirstPacket() || !await packets.getPacket(Infinity)) {
      throw new ApiRequestError("La vidéo est vide ou endommagée.", 400);
    }
    return mimeType;
  } catch (error) {
    if (error instanceof ApiRequestError) throw error;
    throw new ApiRequestError("La vidéo est invalide ou endommagée. Choisissez un fichier MP4 ou WebM valide.", 400);
  } finally {
    input.dispose();
  }
}
