import Image from "next/image";
import Link from "next/link";
import { AccountLink, LanguageSelector, SignupLink } from "./site-language";

type HomepageHeaderText = { topline: string; courses: string; approach: string; team: string };
type HomepageHeaderLinks = { courses: string; approach: string; team: string };

export default function SiteHeader({ homepage = false, homepageText, homepageLinks }: { homepage?: boolean; homepageText?: HomepageHeaderText; homepageLinks?: HomepageHeaderLinks }) {
  if (homepage) {
    const text = homepageText ?? { topline: "", courses: "Les cours", approach: "L’approche", team: "L’équipe" };
    const links = homepageLinks ?? { courses: "/#programs", approach: "/#method", team: "/#team" };
    return (
      <>
        <div className="bg-[#1C2C6B] px-4 py-2 text-center text-xs leading-5 text-white sm:text-sm">
          {text.topline}
        </div>
        <header className="border-b border-[#E4E0D8] bg-[#FAF8F4]">
          <div className="mx-auto grid max-w-[1440px] grid-cols-2 items-center gap-y-4 px-4 py-4 sm:px-8 lg:grid-cols-[1fr_auto_1fr] lg:gap-8">
            <nav aria-label="Navigation principale" className="order-2 col-span-2 flex items-center justify-center gap-6 text-sm font-medium text-[#16203F] lg:order-1 lg:col-span-1 lg:justify-self-start">
              <Link href={links.courses} className="hover:text-[#2C3E86]">{text.courses}</Link>
              <Link href={links.approach} className="hover:text-[#2C3E86]">{text.approach}</Link>
              <Link href={links.team} className="hover:text-[#2C3E86]">{text.team}</Link>
            </nav>
            <Link href="/" aria-label="Rendez-Vous, accueil" className="order-1 col-span-2 justify-self-center text-center lg:order-2 lg:col-span-1">
              <span className="brand-wordmark block text-3xl text-[#1C2C6B]">Rendez-Vous</span>
              <span className="block text-[10px] font-medium leading-3 text-[#16203F]">Cours de Français</span>
            </Link>
            <div className="order-3 col-span-2 flex items-center justify-center gap-3 lg:order-3 lg:col-span-1 lg:justify-self-end">
              <AccountLink tone="light" />
              <LanguageSelector appearance="inline" />
              <SignupLink />
            </div>
          </div>
        </header>
      </>
    );
  }

  return (
    <header className="border-b border-[#E4E0D8] bg-[#FAF8F4]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center gap-x-3 px-4 py-4 sm:px-8">
        <Link
          href="/"
          aria-label="Rendez-Vous, accueil"
          className="col-start-2 row-start-1 justify-self-center text-center"
        >
          <span className="brand-wordmark block text-2xl text-[#1C2C6B] sm:text-3xl">Rendez-Vous</span>
          <span className="block text-[10px] font-medium leading-3 text-[#16203F]">Cours de Français</span>
        </Link>
        <div className="col-start-3 row-start-1 flex items-center justify-end gap-2 justify-self-end">
          <AccountLink tone="light" />
          <LanguageSelector appearance="inline" />
        </div>
      </div>
    </header>
  );
}
