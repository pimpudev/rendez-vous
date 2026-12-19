"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ZxcvbnFactory } from "@zxcvbn-ts/core";
import { adjacencyGraphs, dictionary } from "@zxcvbn-ts/language-common";
import { authClient } from "../../lib/auth-client";
import { useSiteLanguage } from "../site-language";

const passwordEstimator = new ZxcvbnFactory({ graphs: adjacencyGraphs, dictionary });

const accountText = {
  fr: {
    login: "Connexion", signup: "Créer mon compte", forgot: "Mot de passe oublié", reset: "Nouveau mot de passe",
    name: "Nom complet", email: "Adresse e-mail", password: "Mot de passe", pending: "Veuillez patienter…",
    sendLink: "Envoyer le lien", resetButton: "Réinitialiser", signIn: "Se connecter", forgotLink: "Mot de passe oublié ?",
    passwordLength: "Le mot de passe doit contenir au moins 12 caractères.",
    confirmPassword: "Confirmer le mot de passe", passwordMismatch: "Les mots de passe ne correspondent pas.",
    showPassword: "Afficher le mot de passe", hidePassword: "Masquer le mot de passe",
    strength: "Robustesse du mot de passe", strengthLevels: ["Très faible", "Faible", "Moyen", "Fort", "Très fort"],
    signupError: "Impossible de créer le compte. Vérifiez vos informations ou essayez une autre adresse e-mail.",
    loginError: "Adresse e-mail ou mot de passe incorrect.",
    requestError: "Le service de réinitialisation est momentanément indisponible. Réessayez plus tard.",
    requestSuccess: "Si ce compte existe, un lien de réinitialisation a été envoyé par e-mail.",
    missingToken: "Le lien de réinitialisation est invalide ou incomplet.",
    resetError: "Ce lien est invalide ou expiré. Faites une nouvelle demande.",
    resetSuccess: "Votre mot de passe a été réinitialisé. Vous pouvez maintenant vous connecter.",
    reservationNotice: "Pour réserver ce cours, connectez-vous ou créez un compte. Vous serez ensuite redirigé vers votre réservation.",
    genericError: "Une erreur est survenue. Réessayez plus tard.",
  },
  en: {
    login: "Sign in", signup: "Create my account", forgot: "Forgot your password?", reset: "New password",
    name: "Full name", email: "Email address", password: "Password", pending: "Please wait…",
    sendLink: "Send reset link", resetButton: "Reset password", signIn: "Sign in", forgotLink: "Forgot your password?",
    passwordLength: "Your password must be at least 12 characters long.",
    confirmPassword: "Confirm password", passwordMismatch: "Passwords do not match.",
    showPassword: "Show password", hidePassword: "Hide password",
    strength: "Password strength", strengthLevels: ["Very weak", "Weak", "Fair", "Strong", "Very strong"],
    signupError: "Unable to create your account. Check your details or try another email address.",
    loginError: "Incorrect email address or password.",
    requestError: "Password reset is temporarily unavailable. Please try again later.",
    requestSuccess: "If this account exists, a password reset link has been sent by email.",
    missingToken: "The password reset link is invalid or incomplete.",
    resetError: "This link is invalid or has expired. Please request a new one.",
    resetSuccess: "Your password has been reset. You can now sign in.",
    reservationNotice: "To book this course, sign in or create an account. You will then return to your reservation.",
    genericError: "Something went wrong. Please try again later.",
  },
  es: {
    login: "Iniciar sesión", signup: "Crear mi cuenta", forgot: "¿Olvidaste tu contraseña?", reset: "Nueva contraseña",
    name: "Nombre completo", email: "Correo electrónico", password: "Contraseña", pending: "Espera un momento…",
    sendLink: "Enviar enlace", resetButton: "Restablecer contraseña", signIn: "Iniciar sesión", forgotLink: "¿Olvidaste tu contraseña?",
    passwordLength: "La contraseña debe tener al menos 12 caracteres.",
    confirmPassword: "Confirmar contraseña", passwordMismatch: "Las contraseñas no coinciden.",
    showPassword: "Mostrar contraseña", hidePassword: "Ocultar contraseña",
    strength: "Seguridad de la contraseña", strengthLevels: ["Muy débil", "Débil", "Media", "Fuerte", "Muy fuerte"],
    signupError: "No se pudo crear la cuenta. Revisa tus datos o prueba con otro correo electrónico.",
    loginError: "Correo electrónico o contraseña incorrectos.",
    requestError: "El servicio para restablecer la contraseña no está disponible. Inténtalo más tarde.",
    requestSuccess: "Si la cuenta existe, se ha enviado un enlace para restablecer la contraseña por correo electrónico.",
    missingToken: "El enlace para restablecer la contraseña no es válido o está incompleto.",
    resetError: "Este enlace no es válido o ha caducado. Solicita uno nuevo.",
    resetSuccess: "Tu contraseña se ha restablecido. Ya puedes iniciar sesión.",
    reservationNotice: "Para reservar este curso, inicia sesión o crea una cuenta. Después volverás a tu reserva.",
    genericError: "Se ha producido un error. Inténtalo más tarde.",
  },
} as const;

type MessageKey = Exclude<keyof typeof accountText.fr, "strengthLevels">;

function safeReturnPath(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/compte";
  try {
    const url = new URL(value, "https://rendez-vous.local");
    if (url.origin !== "https://rendez-vous.local") return "/compte";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/compte";
  }
}

export default function AccountPanel({ mode, resetToken = "", returnTo = "", reservationNotice = false }: { mode: "login" | "signup" | "forgot" | "reset"; resetToken?: string; returnTo?: string; reservationNotice?: boolean }) {
  const router = useRouter();
  const text = accountText[useSiteLanguage()];
  const redirectPath = safeReturnPath(returnTo);
  const callbackParams = new URLSearchParams();
  if (redirectPath !== "/compte") callbackParams.set("callbackURL", redirectPath);
  if (reservationNotice) callbackParams.set("notice", "reservation");
  const callbackQuery = callbackParams.size > 0 ? `?${callbackParams.toString()}` : "";
  const [error, setError] = useState<MessageKey | null>(null);
  const [success, setSuccess] = useState<MessageKey | null>(null);
  const [pending, setPending] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const createsPassword = mode === "signup" || mode === "reset";
  const strength = createsPassword && password ? passwordEstimator.check(password).score : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const submittedPassword = String(form.get("password") ?? "");
    setError(null);
    setSuccess(null);
    setPending(true);

    try {
      if (mode === "signup") {
        const name = String(form.get("name") ?? "").trim();
        if (submittedPassword.length < 12) {
          setError("passwordLength");
          return;
        }
        if (submittedPassword !== String(form.get("confirmPassword") ?? "")) {
          setError("passwordMismatch");
          return;
        }
        const result = await authClient.signUp.email({ name, email, password: submittedPassword });
        if (result.error) {
          setError("signupError");
          return;
        }
        router.replace(redirectPath);
        router.refresh();
      } else if (mode === "login") {
        const result = await authClient.signIn.email({ email, password: submittedPassword, rememberMe: true });
        if (result.error) {
          setError("loginError");
          return;
        }
        router.replace(redirectPath);
        router.refresh();
      } else if (mode === "forgot") {
        const result = await authClient.requestPasswordReset({
          email,
          redirectTo: "/compte/reinitialiser",
        });
        if (result.error) {
          setError("requestError");
          return;
        }
        setSuccess("requestSuccess");
      } else {
        const token = resetToken;
        if (!token) {
          setError("missingToken");
          return;
        }
        if (submittedPassword.length < 12) {
          setError("passwordLength");
          return;
        }
        if (submittedPassword !== String(form.get("confirmPassword") ?? "")) {
          setError("passwordMismatch");
          return;
        }
        const result = await authClient.resetPassword({ newPassword: submittedPassword, token });
        if (result.error) {
          setError("resetError");
          return;
        }
        setSuccess("resetSuccess");
      }
    } catch {
      setError("genericError");
    } finally {
      setPending(false);
    }
  }

  const title = text[mode];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-black text-slate-900">{title}</h1>
      {reservationNotice && mode !== "forgot" && mode !== "reset" && <p role="status" className="mt-3 border-l-4 border-[#D9A93A] bg-[#FAF8F4] px-4 py-3 text-sm leading-6 text-[#16203F]">{text.reservationNotice}</p>}
      {mode === "reset" && !resetToken ? (
        <p role="alert" className="mt-6 text-sm font-semibold text-red-700">{text.missingToken}</p>
      ) : <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {mode === "signup" && (
          <label className="block text-sm font-semibold text-slate-800">
            {text.name}
            <input required name="name" autoComplete="name" maxLength={100} className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-4 py-3" />
          </label>
        )}
        {mode !== "reset" && (
          <label className="block text-sm font-semibold text-slate-800">
            {text.email}
            <input required name="email" type="email" autoComplete="email" maxLength={254} className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-4 py-3" />
          </label>
        )}
        {(mode === "login" || mode === "signup" || mode === "reset") && (
          <div>
            <label htmlFor="account-password" className="block text-sm font-semibold text-slate-800">{text.password}</label>
            <div className="relative mt-2">
              <input id="account-password" required name="password" type={showPassword ? "text" : "password"} autoComplete={createsPassword ? "new-password" : "current-password"} minLength={createsPassword ? 12 : undefined} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} aria-describedby={createsPassword ? "password-requirements password-strength" : undefined} className="min-h-12 w-full rounded-lg border border-slate-300 py-3 pl-4 pr-12" />
              <button type="button" aria-label={showPassword ? text.hidePassword : text.showPassword} title={showPassword ? text.hidePassword : text.showPassword} onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-600 hover:text-slate-900">
                {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
              </button>
            </div>
            {createsPassword && <div className="mt-2 space-y-2 text-sm text-slate-600">
              <p id="password-requirements">{text.passwordLength}</p>
              <div id="password-strength">
                <div className="h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                  <div className={`h-full ${strength === null ? "w-0" : ["w-1/5 bg-red-600", "w-2/5 bg-orange-500", "w-3/5 bg-amber-500", "w-4/5 bg-lime-600", "w-full bg-emerald-600"][strength]}`} />
                </div>
                <p className="mt-1">{text.strength}{strength !== null && ` : ${text.strengthLevels[strength]}`}</p>
              </div>
            </div>}
          </div>
        )}
        {createsPassword && (
          <div>
            <label htmlFor="account-confirm-password" className="block text-sm font-semibold text-slate-800">{text.confirmPassword}</label>
            <div className="relative mt-2">
              <input id="account-confirm-password" required name="confirmPassword" type={showConfirmation ? "text" : "password"} autoComplete="new-password" minLength={12} maxLength={128} className="min-h-12 w-full rounded-lg border border-slate-300 py-3 pl-4 pr-12" />
              <button type="button" aria-label={`${showConfirmation ? text.hidePassword : text.showPassword} : ${text.confirmPassword}`} title={showConfirmation ? text.hidePassword : text.showPassword} onClick={() => setShowConfirmation(!showConfirmation)} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-600 hover:text-slate-900">
                {showConfirmation ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
              </button>
            </div>
          </div>
        )}
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{text[error]}</p>}
        {success && <p role="status" className="text-sm font-semibold text-emerald-700">{text[success]}</p>}
        <button type="submit" disabled={pending} className="min-h-12 w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-wait disabled:opacity-60">
          {pending ? text.pending : mode === "signup" ? text.signup : mode === "forgot" ? text.sendLink : mode === "reset" ? text.resetButton : text.signIn}
        </button>
      </form>}
        <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm">
          {mode !== "signup" && mode !== "reset" && <Link href={`/compte/inscription${callbackQuery}`} className="font-semibold text-slate-700 underline">{text.signup}</Link>}
          {mode !== "login" && <Link href={`/compte/connexion${callbackQuery}`} className="font-semibold text-slate-700 underline">{text.signIn}</Link>}
          {mode !== "forgot" && <Link href="/compte/mot-de-passe-oublie" className="font-semibold text-slate-700 underline">{text.forgotLink}</Link>}
        </div>
    </div>
  );
}
