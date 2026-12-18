"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "../../lib/auth-client";
import Link from "next/link";
import { LanguageSelector } from "../site-language";

export default function AdminHeader({ showSignOut = true }: { showSignOut?: boolean }) {
  const router = useRouter();

  async function signOut() {
    const result = await authClient.signOut();
    if (result.error) return;
    router.replace("/");
    router.refresh();
  }

  return (
    <header className="mb-8 border-b border-[#E4E0D8] bg-[#FAF8F4]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-4 sm:px-8">
        <div />
        <Link href="/" aria-label="Rendez-Vous, accueil" className="text-center">
          <span className="brand-wordmark block text-2xl text-[#1C2C6B] sm:text-3xl">Rendez-Vous</span>
          <span className="block text-[10px] font-medium leading-3 text-[#16203F]">Cours de Français</span>
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <LanguageSelector appearance="inline" />
          {showSignOut && (
            <button type="button" onClick={signOut} className="inline-flex min-h-10 items-center gap-2 border border-[#D6CFC2] px-3 text-xs font-semibold text-[#16203F] hover:bg-[#F1EEE7] sm:text-sm">
              <LogOut aria-hidden="true" size={16} />
              <span>Se déconnecter</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}