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
      sendResetPassword: async ({ user, url }: { user: { email: string; name?: string }; url: string }) => {
        const escapedUrl = url.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
        const firstName = String(user.name ?? "").trim().split(/\s+/).filter(Boolean)[0] ?? "";
        try {
          await sendTransactionalEmail({
            to: user.email,
            subject: "Réinitialisation du mot de passe / Password reset - Rendez-Vous",
            text: `Bonjour ${firstName},\nVous avez demandé à réinitialiser votre mot de passe. Pour en choisir un nouveau, cliquez sur le lien ci-dessous. Il est valable 1 heure.\n${url}\nVous n'avez rien demandé ? Ignorez simplement ce mail : votre mot de passe ne change pas.\n\nHello ${firstName},\nYou asked to reset your password. To choose a new one, click the link below. It is valid for 1 hour.\n${url}\nDidn't ask for this? Simply ignore this email: your password won't change.\n\nÀ bientôt,\nL'équipe Rendez-Vous\n\nSee you soon,\nThe Rendez-Vous team`,
            html: `<div style="font-family:Arial,sans-serif;color:#16203F;line-height:1.6"><p>Bonjour ${firstName},</p><p>Vous avez demandé à réinitialiser votre mot de passe. Pour en choisir un nouveau, cliquez sur le lien ci-dessous. Il est valable 1 heure.</p><p><a href="${escapedUrl}" style="display:inline-block;padding:10px 18px;background:#1C2C6B;color:white;text-decoration:none">Choisir un nouveau mot de passe</a></p><p>Vous n'avez rien demandé ? Ignorez simplement ce mail : votre mot de passe ne change pas.</p><hr><p>Hello ${firstName},</p><p>You asked to reset your password. To choose a new one, click the link below. It is valid for 1 hour.</p><p><a href="${escapedUrl}" style="display:inline-block;padding:10px 18px;background:#1C2C6B;color:white;text-decoration:none">Choose a new password</a></p><p>Didn't ask for this? Simply ignore this email: your password won't change.</p><p>À bientôt,<br>L'équipe Rendez-Vous</p><p>See you soon,<br>The Rendez-Vous team</p></div>`,
          });
        } catch (error) {
          console.error("Password-reset email delivery failed:", error instanceof Error ? error.message : "unknown error");
        }
      },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user: { email: string; name?: string }, context: { path?: string } | null) => {
            if (context?.path !== "/sign-up/email") return;
            try {
              const firstName = String(user.name ?? "").trim().split(/\s+/).filter(Boolean)[0] ?? "";
              await sendTransactionalEmail({
                to: user.email,
                subject: "Bienvenue chez Rendez-Vous / Welcome to Rendez-Vous",
                text: `Bonjour ${firstName},\nVotre compte est créé. Bienvenue chez Rendez-Vous ! Nous sommes ravis de vous accompagner dans votre apprentissage du français.\n${process.env.BETTER_AUTH_URL ?? "https://rendez-vous-francais.com"}/offres\n\nHello ${firstName},\nYour account has been created. Welcome to Rendez-Vous! We're delighted to be part of your French learning journey.\n${process.env.BETTER_AUTH_URL ?? "https://rendez-vous-francais.com"}/offres\n\nÀ bientôt,\nL'équipe Rendez-Vous\n\nSee you soon,\nThe Rendez-Vous team`,
                html: `<div style="font-family:Arial,sans-serif;color:#16203F;line-height:1.6"><p>Bonjour ${firstName},</p><p>Votre compte est créé. Bienvenue chez Rendez-Vous ! Nous sommes ravis de vous accompagner dans votre apprentissage du français.</p><p><a href="${process.env.BETTER_AUTH_URL ?? "https://rendez-vous-francais.com"}/offres" style="display:inline-block;padding:10px 18px;background:#1C2C6B;color:white;text-decoration:none">Voir les cours</a></p><hr><p>Hello ${firstName},</p><p>Your account has been created. Welcome to Rendez-Vous! We're delighted to be part of your French learning journey.</p><p><a href="${process.env.BETTER_AUTH_URL ?? "https://rendez-vous-francais.com"}/offres" style="display:inline-block;padding:10px 18px;background:#1C2C6B;color:white;text-decoration:none">See the courses</a></p><p>À bientôt,<br>L'équipe Rendez-Vous</p><p>See you soon,<br>The Rendez-Vous team</p></div>`,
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