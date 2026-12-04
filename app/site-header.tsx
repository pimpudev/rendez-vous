import Image from "next/image";
import Link from "next/link";
import ThemeToggle from "./theme-toggle";
import { AccountLink, LanguageSelector } from "./site-language";

export default function SiteHeader() {
  return (
    <header className="mx-auto max-w-6xl px-3 py-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 rounded-full bg-[#1D325A] px-2 py-3 shadow-sm sm:px-4">
        <div className="col-start-1 row-start-1 justify-self-start">
          <ThemeToggle />
        </div>
        <Link
          href="/"
          aria-label="Rendez-Vous, accueil"
          className="col-start-2 row-start-1 justify-self-center"
        >
          <Image src="/logo-rv.png" alt="" width={48} height={43} className="h-10 w-auto sm:hidden" />
          <Image src="/logo-rendez-vous.png" alt="" width={180} height={56} className="hidden h-auto w-40 sm:block" />
        </Link>
        <div className="col-start-3 row-start-1 flex items-center justify-end gap-2 justify-self-end">
          <AccountLink />
          <LanguageSelector />
        </div>
      </div>
    </header>
  );
}
