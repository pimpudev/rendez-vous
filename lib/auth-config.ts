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
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }: { user: { email: string }; url: string }) => {
        const apiKey = process.env.RESEND_API_KEY;
        const from = process.env.RESEND_FROM_EMAIL;
        if (!apiKey || !from) throw new Error("Password-reset email is not configured.");
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [user.email],
            subject: "Réinitialisation du mot de passe Rendez-Vous",
            html: `<p>Vous avez demandé la réinitialisation de votre mot de passe.</p><p><a href="${url}">Créer un nouveau mot de passe</a></p><p>Ce lien expire dans 1 heure.</p>`,
          }),
        });
        if (!response.ok) throw new Error("Password-reset email delivery failed.");
      },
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