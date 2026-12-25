import type { Metadata } from "next";
import { Bodoni_Moda, Inter_Tight, Patrick_Hand } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

const bodoniModa = Bodoni_Moda({
  variable: "--font-bodoni-moda",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const patrickHand = Patrick_Hand({
  variable: "--font-patrick-hand",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "Rendez-Vous | Formations linguistiques",
  description: "Site de formations linguistiques pour adultes, étudiants et professionnels.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${interTight.variable} ${bodoniModa.variable} ${patrickHand.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <footer className="mt-auto border-t border-slate-200 bg-white text-slate-600">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-8 text-sm leading-6 lg:px-8">
            <p>© 2026 rendez-vous-francais.com — Une marque de Tchicha Linguistics LLP (19, Goubert Street, Orleanpet, Rajivgandhi Nagar, Pondicherry - 605011, India). Tous droits réservés.</p>
            <nav aria-label="Informations légales">
              <Link href="/informations#mentions-legales" className="underline underline-offset-4 hover:text-red-600">Mentions légales</Link><span aria-hidden="true"> • </span>
              <Link href="/informations#confidentialite" className="underline underline-offset-4 hover:text-red-600">Politique de confidentialité</Link><span aria-hidden="true"> • </span>
              <Link href="/informations#cgu" className="underline underline-offset-4 hover:text-red-600">CGU</Link><span aria-hidden="true"> • </span>
              <Link href="/informations#cookies" className="underline underline-offset-4 hover:text-red-600">Gestion des cookies</Link><span aria-hidden="true"> • </span>
              <a href="mailto:info@rendez-vous-francais.com" className="underline underline-offset-4 hover:text-red-600">Contact</a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
