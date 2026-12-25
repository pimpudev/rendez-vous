export const maxHomeHeroVideoBytes = 50 * 1024 * 1024;

export type HomeHeroMediaType = "image/webp" | "video/mp4" | "video/webm";
export type HomeHeroMetadata = { version: string | null; mediaType: HomeHeroMediaType | null };

export function parseByteRange(header: string | null, size: number): { start: number; end: number } | "unsatisfiable" | null {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return null;
  if (size === 0) return "unsatisfiable";
  if (!match[1]) {
    const suffixLength = Number(match[2]);
    if (suffixLength === 0) return "unsatisfiable";
    return { start: Math.max(size - suffixLength, 0), end: size - 1 };
  }
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start >= size || start > end) return "unsatisfiable";
  return { start, end };
}
