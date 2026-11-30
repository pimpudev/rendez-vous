import "server-only";

export const ADMIN_USERNAME = "admin";
export const ADMIN_LOGIN_EMAIL = process.env.ADMIN_LOGIN_EMAIL?.trim().toLowerCase();

if (!ADMIN_LOGIN_EMAIL) {
  throw new Error("ADMIN_LOGIN_EMAIL must be configured.");
}
