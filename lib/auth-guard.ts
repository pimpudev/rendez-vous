import "server-only";
import { headers } from "next/headers";
import { ADMIN_LOGIN_EMAIL } from "./admin-auth";
import { assertAuthConfigured, auth } from "./auth";

export async function getAdminSession() {
  assertAuthConfigured();
  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user.email.toLowerCase() !== ADMIN_LOGIN_EMAIL) return null;
  return session;
}

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}