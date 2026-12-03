"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "../../lib/auth-client";

export default function AccountPanel({ mode, resetToken = "" }: { mode: "login" | "signup" | "forgot" | "reset"; resetToken?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");
    setError("");
    setSuccess("");
    setPending(true);

    try {
      if (mode === "signup") {
        const name = String(form.get("name") ?? "").trim();
        if (password.length < 12) {
          setError("Le mot de passe doit contenir au moins 12 caractères.");
          return;
        }
        const result = await authClient.signUp.email({ name, email, password });
        if (result.error) {
          setError("Impossible de créer le compte. Vérifiez vos informations ou essayez une autre adresse e-mail.");
          return;
        }
        router.replace("/compte");
        router.refresh();
      } else if (mode === "login") {
        const result = await authClient.signIn.email({ email, password, rememberMe: true });
        if (result.error) {
          setError("Adresse e-mail ou mot de passe incorrect.");
          return;
        }
        router.replace("/compte");
        router.refresh();
      } else if (mode === "forgot") {
        const result = await authClient.requestPasswordReset({
          email,
          redirectTo: "/compte/reinitialiser",
        });
        if (result.error) {
          setError("La demande n’a pas pu être envoyée. Réessayez plus tard.");
          return;
        }
        setSuccess("Si ce compte existe, un lien de réinitialisation a été envoyé par e-mail.");
      } else {
        const token = resetToken;
        if (!token) {
          setError("Le lien de réinitialisation est invalide ou incomplet.");
          return;
        }
        if (password.length < 12) {
          setError("Le mot de passe doit contenir au moins 12 caractères.");
          return;
        }
        const result = await authClient.resetPassword({ newPassword: password, token });
        if (result.error) {
          setError("Ce lien est invalide ou expiré. Faites une nouvelle demande.");
          return;
        }
        setSuccess("Votre mot de passe a été réinitialisé. Vous pouvez maintenant vous connecter.");
      }
    } catch {
      setError("Une erreur est survenue. Réessayez plus tard.");
    } finally {
      setPending(false);
    }
  }

  const title = mode === "signup" ? "Créer mon compte" : mode === "forgot" ? "Mot de passe oublié" : mode === "reset" ? "Nouveau mot de passe" : "Connexion étudiant";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className="text-2xl font-black text-slate-900">{title}</h1>
      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        {mode === "signup" && (
          <label className="block text-sm font-semibold text-slate-800">
            Nom complet
            <input required name="name" autoComplete="name" maxLength={100} className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-4 py-3" />
          </label>
        )}
        {mode !== "reset" && (
          <label className="block text-sm font-semibold text-slate-800">
            Adresse e-mail
            <input required name="email" type="email" autoComplete="email" maxLength={254} className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-4 py-3" />
          </label>
        )}
        {(mode === "login" || mode === "signup" || mode === "reset") && (
          <label className="block text-sm font-semibold text-slate-800">
            Mot de passe
            <input required name="password" type="password" autoComplete={mode === "reset" ? "new-password" : mode === "signup" ? "new-password" : "current-password"} minLength={12} maxLength={128} className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-4 py-3" />
          </label>
        )}
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
        {success && <p role="status" className="text-sm font-semibold text-emerald-700">{success}</p>}
        <button type="submit" disabled={pending} className="min-h-12 w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-wait disabled:opacity-60">
          {pending ? "Veuillez patienter…" : mode === "signup" ? "Créer mon compte" : mode === "forgot" ? "Envoyer le lien" : mode === "reset" ? "Réinitialiser" : "Se connecter"}
        </button>
      </form>
      {mode !== "reset" && (
        <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm">
          {mode !== "signup" && <Link href="/compte/inscription" className="font-semibold text-slate-700 underline">Créer un compte</Link>}
          {mode !== "login" && <Link href="/compte/connexion" className="font-semibold text-slate-700 underline">Se connecter</Link>}
          {mode !== "forgot" && <Link href="/compte/mot-de-passe-oublie" className="font-semibold text-slate-700 underline">Mot de passe oublié ?</Link>}
        </div>
      )}
    </div>
  );
}
