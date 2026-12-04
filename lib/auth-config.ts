import { nextCookies } from "better-auth/next-js";
import type { Pool } from "pg";
import { sendTransactionalEmail } from "./transactional-email";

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
        const escapedUrl = url.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
        try {
          await sendTransactionalEmail({
            to: user.email,
            subject: "Réinitialisation du mot de passe / Password reset - Rendez-Vous",
            text: `Vous avez demandé la réinitialisation de votre mot de passe. Ce lien expire dans 1 heure :\n${url}\n\nYou requested a password reset. This link expires in 1 hour:\n${url}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail. / If you did not request this, please ignore this email.`,
            html: `<p>Vous avez demandé la réinitialisation de votre mot de passe.</p><p><a href="${escapedUrl}">Créer un nouveau mot de passe</a></p><p>Ce lien expire dans 1 heure. Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.</p><hr><p>You requested a password reset.</p><p><a href="${escapedUrl}">Create a new password</a></p><p>This link expires in 1 hour. If you did not request this, please ignore this email.</p>`,
          });
        } catch (error) {
          console.error("Password-reset email delivery failed:", error instanceof Error ? error.message : "unknown error");
        }
      },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user: { email: string }, context: { path?: string } | null) => {
            if (context?.path !== "/sign-up/email") return;
            try {
              await sendTransactionalEmail({
                to: user.email,
                subject: "Bienvenue chez Rendez-Vous / Welcome to Rendez-Vous",
                text: "Bienvenue chez Rendez-Vous !\n\nVotre compte a bien été créé. Nous sommes ravis de vous accompagner dans votre apprentissage du français.\n\nWelcome to Rendez-Vous!\n\nYour account has been created. We look forward to supporting you on your French learning journey.",
                html: "<p>Bienvenue chez Rendez-Vous !</p><p>Votre compte a bien été créé. Nous sommes ravis de vous accompagner dans votre apprentissage du français.</p><hr><p>Welcome to Rendez-Vous!</p><p>Your account has been created. We look forward to supporting you on your French learning journey.</p>",
              });
            } catch (error) {
              console.error("Welcome email delivery failed:", error instanceof Error ? error.message : "unknown error");
            }
          },
        },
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