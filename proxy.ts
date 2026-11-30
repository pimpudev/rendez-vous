import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(request: NextRequest) {
  const loginPath = "/admin/login";
  const isLoginPage = request.nextUrl.pathname === loginPath;
  const loginUrl = new URL(loginPath, request.url);
  const hasSessionCookie = Boolean(getSessionCookie(request));

  if (isLoginPage) return NextResponse.next();

  if (!hasSessionCookie) {
    loginUrl.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
