import { nextCookies } from "better-auth/next-js";
import type { Pool } from "pg";

export function createAuthOptions(database: Pool, allowSignUp = false, useNextCookies = true) {
  const isProduction = process.env.NODE_ENV === "production";
  const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  const secret = process.env.BETTER_AUTH_SECRET ?? (isProduction ? "" : "development-only-secret-change-before-deploy-32");

  if (secret.length < 32) throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters.");

  const authOrigin = new URL(baseURL).origin;

  return {
    appName: "Rendez-Vous",
    baseURL,
    secret,
    trustedOrigins: [authOrigin],
    database,
    emailAndPassword: {
      enabled: true,
      disableSignUp: !allowSignUp,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
    },
    session: {
      expiresIn: 60 * 60 * 12,
      updateAge: 60 * 30,
    },
    rateLimit: {
      enabled: true,
      storage: "database" as const,
      modelName: "auth_rate_limits",
      window: 60,
      max: 30,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
      },
    },
    advanced: { useSecureCookies: isProduction },
    plugins: useNextCookies ? [nextCookies()] : [],
  };
}