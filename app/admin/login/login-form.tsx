"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../../../lib/auth-client";

export default function AdminLoginForm({ returnTo, adminUsername, adminEmail }: { returnTo: string; adminUsername: string; adminEmail: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    const formData = new FormData(event.currentTarget);
    const login = String(formData.get("login") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const email = login === adminUsername.toLowerCase() ? adminEmail : login;
    setError("");
    setIsPending(true);

    try {
      const result = await authClient.signIn.email({ email, password, rememberMe: true });
      if (result.error) {
        setError("Identifiant ou mot de passe incorrect.");
        return;
      }

      const accessCheck = await fetch("/api/admin/reservations", { cache: "no-store" });
      if (!accessCheck.ok) {
        await authClient.signOut();
        setError("Ce compte ne dispose pas des droits administrateur.");
        return;
      }

      const safeReturnTo = returnTo === "/admin" || (returnTo.startsWith("/admin/") && !returnTo.startsWith("/admin/login"))
        ? returnTo
        : "/admin";
      router.replace(safeReturnTo);
      router.refresh();
    } catch {
      setError("Connexion impossible. Réessayez dans quelques instants.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <label className="block text-sm font-semibold text-slate-800">
        Identifiant
        <input required name="login" autoComplete="username" placeholder="admin" className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-4 py-3 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200" />
      </label>
      <label className="block text-sm font-semibold text-slate-800">
        Mot de passe
        <input required name="password" type="password" autoComplete="current-password" className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-4 py-3 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200" />
      </label>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={isPending} className="min-h-12 w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-wait disabled:opacity-60">
        {isPending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
