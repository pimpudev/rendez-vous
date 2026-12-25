"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { authClient } from "../lib/auth-client";

export type SiteLanguage = "fr" | "en";

const languageStorageKey = "rendez-vous-language";
const listeners = new Set<() => void>();

const languageOptions: Record<SiteLanguage, { label: string }> = {
  fr: { label: "Français" },
  en: { label: "English" },
};

function readLanguage(): SiteLanguage {
  try {
    return localStorage.getItem(languageStorageKey) === "en" ? "en" : "fr";
  } catch {}

  return "fr";
}

function subscribe(listener: () => void) {
  if (typeof window === "undefined") return () => {};

  listeners.add(listener);
  const handleStorage = () => listener();
  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getLanguageSnapshot() {
  return typeof window === "undefined" ? "fr" : readLanguage();
}

function getServerLanguageSnapshot(): SiteLanguage {
  return "fr";
}

export function useSiteLanguage(): SiteLanguage {
  const language = useSyncExternalStore(subscribe, getLanguageSnapshot, getServerLanguageSnapshot);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return language;
}

function setSiteLanguage(language: SiteLanguage) {
  try {
    localStorage.setItem(languageStorageKey, language);
  } catch {}

  if (typeof document !== "undefined") document.documentElement.lang = language;
  listeners.forEach((listener) => listener());
}

export function SiteTagline() {
  const language = useSiteLanguage();

  return (
    <span className="mt-1 block text-sm leading-tight text-[#555A6B]">
      {language === "fr" ? "Cours de français en ligne" : "Online French courses"}
    </span>
  );
}

export function AccountLink({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const language = useSiteLanguage();
  const { data: session } = authClient.useSession();
  const label = session
    ? { fr: "Mon compte", en: "My account" }[language]
    : { fr: "Se connecter", en: "Sign in" }[language];
  const toneClass = tone === "light"
    ? "text-[#16203F] hover:text-[#2C3E86] focus-visible:outline-[#D9B45A]"
    : "text-[#E9C77A] hover:text-white focus-visible:outline-[#E9C77A]";

  return (
    <Link
      href={session ? "/compte" : "/compte/connexion"}
      title={label}
      className={`whitespace-nowrap text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-sm ${toneClass}`}
    >
      {label}
    </Link>
  );
}

export function SignupLink() {
  const language = useSiteLanguage();
  const { data: session } = authClient.useSession();
  if (session) return null;

  const label = language === "fr" ? "Créer un compte" : "Create an account";
  return (
    <Link href="/compte/inscription" className="inline-flex min-h-10 items-center justify-center border border-[#16203F] px-4 py-2 text-xs font-semibold text-[#16203F] transition-colors hover:bg-[#16203F] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B45A] sm:text-sm">
      {label}
    </Link>
  );
}

export function LanguageSelector({ appearance = "pill" }: { appearance?: "pill" | "inline" }) {
  const language = useSiteLanguage();
  const isLight = appearance === "inline";

  return (
    <div role="group" aria-label={language === "fr" ? "Choisir la langue" : "Choose language"} className={`inline-flex min-w-0 justify-self-end border p-0.5 ${isLight ? "border-[#D6CFC2] bg-white" : "border-[#49618C] bg-[#2C4777]"}`}>
      {(Object.keys(languageOptions) as SiteLanguage[]).map((option) => (
        <span key={option} className="inline-flex items-center">
          <button
            type="button"
            onClick={() => setSiteLanguage(option)}
            aria-pressed={language === option}
            aria-label={languageOptions[option].label}
            title={languageOptions[option].label}
            className={`inline-flex min-h-8 items-center justify-center px-2.5 text-xs font-semibold transition-colors ${isLight
              ? language === option ? "bg-[#1C2C6B] text-white" : "text-[#6A6F80] hover:bg-[#F3F1EC] hover:text-[#16203F]"
              : language === option ? "bg-[#536E9C] text-white" : "text-[#E9C77A] hover:bg-[#385583] hover:text-white"}`}
          >
            {option.toUpperCase()}
          </button>
        </span>
      ))}
    </div>
  );
}
