import Link from "next/link";
import BrandWordmark from "./brand-wordmark";
import { AccountLink, LanguageSelector, SignupLink, SiteTagline } from "./site-language";

type HomepageHeaderText = { courses: string; approach: string; team: string };
type HomepageHeaderLinks = { courses: string; approach: string; team: string };

export default function SiteHeader({ homepage = false, homepageText, homepageLinks }: { homepage?: boolean; homepageText?: HomepageHeaderText; homepageLinks?: HomepageHeaderLinks }) {
  if (homepage) {
    const text = homepageText ?? { courses: "Les cours", approach: "L’approche", team: "L’équipe" };
    const links = homepageLinks ?? { courses: "/#programs", approach: "/#method", team: "/#team" };
    return (
      <header className="border-b border-[#E4E0D8] bg-[#FAF8F4]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 items-center gap-y-4 px-4 py-4 sm:px-8 lg:grid-cols-[1fr_auto_1fr] lg:gap-8">
          <nav aria-label="Navigation principale" className="order-2 col-span-2 flex items-center justify-center gap-6 text-sm font-medium text-[#16203F] lg:order-1 lg:col-span-1 lg:justify-self-start">
            <Link href={links.courses} className="hover:text-[#2C3E86]">{text.courses}</Link>
            <Link href={links.approach} className="hover:text-[#2C3E86]">{text.approach}</Link>
            <Link href={links.team} className="hover:text-[#2C3E86]">{text.team}</Link>
          </nav>
          <div className="order-1 col-span-2 justify-self-center text-center lg:order-2 lg:col-span-1">
            <Link href="/" aria-label="Rendez-Vous, accueil">
              <BrandWordmark className="block text-3xl text-[#1C2C6B]" />
            </Link>
            <SiteTagline />
          </div>
          <div className="order-3 col-span-2 flex items-center justify-center gap-3 lg:order-3 lg:col-span-1 lg:justify-self-end">
            <AccountLink tone="light" />
            <LanguageSelector appearance="inline" />
            <SignupLink />
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="border-b border-[#E4E0D8] bg-[#FAF8F4]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-x-3 gap-y-3 px-4 py-4 sm:grid-cols-[1fr_auto_1fr] sm:px-8">
        <div className="col-start-1 row-start-1 justify-self-center text-center sm:col-start-2">
          <Link href="/" aria-label="Rendez-Vous, accueil">
            <BrandWordmark className="block text-2xl text-[#1C2C6B] sm:text-3xl" />
          </Link>
          <SiteTagline />
        </div>
        <div className="col-start-1 row-start-2 flex items-center justify-end gap-2 justify-self-center sm:col-start-3 sm:row-start-1 sm:justify-self-end">
          <AccountLink tone="light" />
          <LanguageSelector appearance="inline" />
        </div>
      </div>
    </header>
  );
}
