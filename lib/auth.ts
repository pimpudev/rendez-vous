import "server-only";
import { betterAuth } from "better-auth";
import { createAuthOptions } from "./auth-config";
import { db } from "./db";

export const auth = betterAuth(createAuthOptions(db, true));

export function assertAuthConfigured() {
  if (!process.env.BETTER_AUTH_SECRET || !process.env.DATABASE_URL) {
    throw new Error("BETTER_AUTH_SECRET and DATABASE_URL must be configured.");
  }
  if (process.env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.");
  }
  if (process.env.NODE_ENV === "production") {
    if (!process.env.BETTER_AUTH_URL || new URL(process.env.BETTER_AUTH_URL).protocol !== "https:") {
      throw new Error("BETTER_AUTH_URL must be configured with HTTPS in production.");
    }
    if (!process.env.ADMIN_LOGIN_EMAIL) {
      throw new Error("ADMIN_LOGIN_EMAIL must be configured in production.");
    }
  }
}