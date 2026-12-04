"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "../../lib/auth-client";
import SiteHeader from "../site-header";

export default function AdminHeader() {
  const router = useRouter();

  async function signOut() {
    const result = await authClient.signOut();
    if (result.error) return;
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      <SiteHeader showLanguageSelector={false} />
      <div className="mx-auto flex max-w-6xl justify-end px-3 sm:px-6 lg:px-8">
        <button type="button" onClick={signOut} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700 hover:text-red-600">
          <LogOut aria-hidden="true" size={16} />
          Se déconnecter
        </button>
      </div>
    </>
  );
}