"use client";

import Link from "next/link";
import SiteHeader from "../site-header";
import { useSiteLanguage } from "../site-language";
import { setSiteCurrency, useSiteCurrency } from "../site-currency";
import type { CourseOffer } from "../../lib/course-offers";

const content = {
  fr: {
    pageTitle: "OFFRES",
    currencyLabel: "Choisir la devise",
    inrLabel: "Afficher les prix en roupies indiennes",
    eurLabel: "Afficher les prix en euros",
    offerLinkLabel: "Plus de détails",
    levelFaqLink: "Cliquez ici",
    levelFaqText: "Vous n'êtes pas sûr de votre niveau (A1…B2 ?) ou vous hésitez entre plusieurs offres ?",
    specialRequestText: "Si vous avez une requête spéciale,",
    specialRequestLink: "contactez-nous",
    offerBlocks: [
      {
        title: "INDIVIDUELLES",
        items: [
          { slug: "individuel-professionnel", name: "Sur Mesure", price: "3000 roupies = 30 euros / heure", highlights: ["Documents techniques / spécialisés", "Parcours unique créé pour l'étudiant", "Accompagnement vers un objectif personnel ou professionnel personnalisé"] },
          { slug: "individuel-delf-dalf", name: "Académique", price: "2500 roupies = 25 euros / heure", highlights: ["Préparation aux examens", "DELF DALF", "TCF", "TEF"] },
          { slug: "individuel-cours-libre", name: "C'est la vie", price: "2500 roupies = 25 euros / heure", highlights: ["Documents authentiques", "Grammaire", "Sujets d'actualité", "Débat"] },
          { slug: "individuel-conversation", name: "BlaBlaBla", price: "2000 roupies = 20 euros / heure", highlights: ["Conversation détendue", "Focus sur la prononciation et l'aisance orale"] },
        ],
      },
      {
        title: "GROUPES",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Académique", price: "1000 roupies = 10 euros / heure", highlights: ["Préparation aux examens", "DELF A1 – A2 - B1"] },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Académique Avancé", price: "1500 roupies = 15 euros / heure", highlights: ["Préparation aux examens", "DELF B2", "DALF C1 – C2", "TCF", "TEF"] },
          { slug: "groupe-cours-libre", name: "C'est la vie", price: "1000 roupies = 10 euros / heure", highlights: ["Documents authentiques", "Grammaire", "Sujets d'actualité", "Débat"] },
          { slug: "groupe-conversation", name: "BlaBlaBla", price: "500 roupies = 5 euros / heure", highlights: ["Conversation détendue", "Focus sur la prononciation et l'aisance orale"] },
        ],
      },
    ],
  },
  en: {
    pageTitle: "OFFERS",
    currencyLabel: "Choose currency",
    inrLabel: "Show prices in Indian rupees",
    eurLabel: "Show prices in euros",
    offerLinkLabel: "More details",
    levelFaqLink: "Click here",
    levelFaqText: "Not sure about your level (A1…B2?) or hesitating between several offers?",
    specialRequestText: "If you have a special request,",
    specialRequestLink: "contact us",
    offerBlocks: [
      {
        title: "INDIVIDUAL",
        items: [
          { slug: "individuel-professionnel", name: "Custom", price: "3000 rupees = 30 euros / hour", highlights: ["Technical/specialized documents", "Personalized course tailored to your needs", "Support toward a personalized professional or personal goal"] },
          { slug: "individuel-delf-dalf", name: "Academic", price: "2500 rupees = 25 euros / hour", highlights: ["Exam preparation", "DELF DALF", "TCF", "TEF"] },
          { slug: "individuel-cours-libre", name: "It's life", price: "2500 rupees = 25 euros / hour", highlights: ["Authentic documents", "Grammar", "Current topics", "Debate"] },
          { slug: "individuel-conversation", name: "Chit-Chat", price: "2000 rupees = 20 euros / hour", highlights: ["Relaxed conversation", "Focus on pronunciation and oral fluency"] },
        ],
      },
      {
        title: "GROUP",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Academic", price: "1000 rupees = 10 euros / hour", highlights: ["Exam preparation", "DELF A1 – A2 - B1"] },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Advanced Academic", price: "1500 rupees = 15 euros / hour", highlights: ["Exam preparation", "DELF B2", "DALF C1 – C2", "TCF", "TEF"] },
          { slug: "groupe-cours-libre", name: "It's life", price: "1000 rupees = 10 euros / hour", highlights: ["Authentic documents", "Grammar", "Current topics", "Debate"] },
          { slug: "groupe-conversation", name: "Chit-Chat", price: "500 rupees = 5 euros / hour", highlights: ["Relaxed conversation", "Focus on pronunciation and oral fluency"] },
        ],
      },
    ],
  },
  es: {
    pageTitle: "OFERTAS",
    currencyLabel: "Elegir moneda",
    inrLabel: "Mostrar precios en rupias indias",
    eurLabel: "Mostrar precios en euros",
    offerLinkLabel: "Más detalles",
    levelFaqLink: "Haz clic aquí",
    levelFaqText: "¿No estás seguro de tu nivel (A1…B2?) o dudas entre varias ofertas?",
    specialRequestText: "Si tienes una solicitud especial,",
    specialRequestLink: "contáctanos",
    offerBlocks: [
      {
        title: "INDIVIDUAL",
        items: [
          { slug: "individuel-professionnel", name: "A medida", price: "3000 rupias = 30 euros / hora", highlights: ["Documentos técnicos / especializados", "Curso único creado para el estudiante", "Acompañamiento hacia un objetivo personal o profesional personalizado"] },
          { slug: "individuel-delf-dalf", name: "Académico", price: "2500 rupias = 25 euros / hora", highlights: ["Preparación para exámenes", "DELF DALF", "TCF", "TEF"] },
          { slug: "individuel-cours-libre", name: "Es la vida", price: "2500 rupias = 25 euros / hora", highlights: ["Documentos auténticos", "Gramática", "Temas de actualidad", "Debate"] },
          { slug: "individuel-conversation", name: "Charla", price: "2000 rupias = 20 euros / hora", highlights: ["Conversación relajada", "Enfoque en pronunciación y soltura oral"] },
        ],
      },
      {
        title: "GRUPO",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Académico", price: "1000 rupias = 10 euros / hora", highlights: ["Preparación para exámenes", "DELF A1 – A2 - B1"] },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Académico Avanzado", price: "1500 rupias = 15 euros / hora", highlights: ["Preparación para exámenes", "DELF B2", "DALF C1 – C2", "TCF", "TEF"] },
          { slug: "groupe-cours-libre", name: "Es la vida", price: "1000 rupias = 10 euros / hora", highlights: ["Documentos auténticos", "Gramática", "Temas de actualidad", "Debate"] },
          { slug: "groupe-conversation", name: "Charla", price: "500 rupias = 5 euros / hora", highlights: ["Conversación relajada", "Enfoque en pronunciación y soltura oral"] },
        ],
      },
    ],
  },
};

export default function OffersPage() {
  const lang = useSiteLanguage();
  const t = content[lang as keyof typeof content] || content.fr;
  const currency = useSiteCurrency();

  const formatOfferPrice = (price: string): string => {
    if (currency === "EUR") {
      const match = price.match(/(\d+)\s*euros/);
      return match ? `€ ${match[1]} / ${lang === "fr" ? "heure" : lang === "en" ? "hour" : "hora"}` : price;
    }
    const match = price.match(/(\d+)\s*roupies/);
    return match ? `₹ ${match[1]} / ${lang === "fr" ? "heure" : lang === "en" ? "hour" : "hora"}` : price;
  };

  const orderedOfferBlocks = lang === "en" || lang === "es" ? t.offerBlocks.reverse() : t.offerBlocks;

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-blue-100 text-slate-800">
      <SiteHeader />
      <main className="pt-12 pb-20">
        <section className="mx-auto max-w-6xl px-6 lg:px-8">
          <div className="flex flex-col items-center gap-8">
            <h1 className="text-center text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">{t.pageTitle}</h1>
            <div className="flex flex-wrap items-center justify-center gap-3" role="group" aria-label={t.currencyLabel}>
              <div className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  aria-pressed={currency === "INR"}
                  aria-label={t.inrLabel}
                  onClick={() => setSiteCurrency("INR")}
                  className={`min-h-8 rounded-full px-2.5 text-xs font-semibold transition ${currency === "INR" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                >
                  ₹ INR
                </button>
                <button
                  type="button"
                  aria-pressed={currency === "EUR"}
                  aria-label={t.eurLabel}
                  onClick={() => setSiteCurrency("EUR")}
                  className={`min-h-8 rounded-full px-2.5 text-xs font-semibold transition ${currency === "EUR" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                >
                  € EUR
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 space-y-14">
            {orderedOfferBlocks.map((block) => (
              <section key={block.title} aria-label={block.title}>
                <div className="border-b border-slate-200 pb-4">
                  <h2 className="text-2xl font-black tracking-tight text-slate-900">{block.title}</h2>
                </div>
                <div className="mt-5">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {block.items.map((offer) => (
                      <Link key={offer.slug} href={`/offres/${offer.slug}`} className="group flex min-h-[420px] flex-col rounded-lg border border-slate-200 bg-white px-6 py-7 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-red-600">
                        <h3 className="min-h-[4.5rem] text-center text-lg font-bold leading-6 text-slate-900">{offer.name}</h3>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600 marker:text-slate-500">
                          {offer.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                          <li className="pt-3 font-normal">{formatOfferPrice(offer.price)}</li>
                        </ul>
                        <span className="mt-auto inline-flex min-h-10 items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors group-hover:bg-red-600">
                          {t.offerLinkLabel}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            ))}
          </div>

          <div className="mt-10 space-y-3 border-t border-slate-200 pt-6 text-center text-base leading-7 text-slate-700">
            <p>
              {t.levelFaqText}{" "}
              <Link href="/#faq-niveau-francais" className="font-bold text-red-600 underline decoration-red-300 underline-offset-4 hover:text-red-700">
                {t.levelFaqLink}
              </Link>
            </p>
            <p>
              {t.specialRequestText}{" "}
              <Link href="/#contact" className="font-bold text-red-600 underline decoration-red-300 underline-offset-4 hover:text-red-700">
                {t.specialRequestLink}
              </Link>
              !
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
