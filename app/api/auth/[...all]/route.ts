import { toNextJsHandler } from "better-auth/next-js";
import { assertAuthConfigured, auth } from "../../../../lib/auth";
import { isEmailConfigured } from "../../../../lib/transactional-email";

const handlers = toNextJsHandler(auth);

export async function GET(request: Request) {
  assertAuthConfigured();
  return handlers.GET(request);
}

export async function POST(request: Request) {
  assertAuthConfigured();
  if (new URL(request.url).pathname.endsWith("/request-password-reset") && !isEmailConfigured()) {
    return Response.json({ message: "Password reset is temporarily unavailable." }, { status: 503 });
  }
  return handlers.POST(request);
}