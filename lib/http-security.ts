export class ApiRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export function assertTrustedOrigin(request: Request) {
  const origin = request.headers.get("origin")?.trim();
  if (!origin) return;

  const trustedOrigins = new Set<string>();
  if (process.env.BETTER_AUTH_URL) {
    try {
      trustedOrigins.add(new URL(process.env.BETTER_AUTH_URL).origin);
    } catch {
      // Invalid configuration is handled fail-closed by the auth module.
    }
  }
  try {
    trustedOrigins.add(new URL(request.url).origin);
  } catch {
    throw new ApiRequestError("Invalid request origin.", 403);
  }

  if (!trustedOrigins.has(origin)) {
    throw new ApiRequestError("Invalid request origin.", 403);
  }
}

export async function readJsonBody(request: Request, maxBytes = 16_384): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    throw new ApiRequestError("Content-Type must be application/json.", 415);
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new ApiRequestError("Request body is too large.", 413);
  }

  if (!request.body) throw new ApiRequestError("A JSON request body is required.", 400);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new ApiRequestError("Request body is too large.", 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const body: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new ApiRequestError("JSON request body must be an object.", 400);
    }
    return body as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ApiRequestError) throw error;
    throw new ApiRequestError("Malformed JSON request body.", 400);
  }
}

export function isPostgresUniqueViolation(error: unknown) {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === "23505");
}