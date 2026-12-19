"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SiteHeader from "../site-header";
import OfferMedia from "../offer-media";
import { useSiteLanguage } from "../site-language";
import { setSiteCurrency, useSiteCurrency } from "../site-currency";
import type { CourseOffer } from "../../lib/course-offers";

const content = {
  fr: {
    pageTitle: "Nos cours",
    headerTopline: "En ligne, ou en personne sur demande · groupes de 4 à 10 ou en individuel · séances de 1 h 15 ou 1 h",
    currencyLabel: "Choisir la devise",
    inrLabel: "Afficher les prix en roupies indiennes",
    eurLabel: "Afficher les prix en euros",
    offerLinkLabel: "Plus de détails",
    levelFaqLink: "Cliquez ici",
    levelFaqText: "Vous n'êtes pas sûr de votre niveau (A1…B2 ?) ou vous hésitez entre plusieurs cours ?",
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
    pageTitle: "Our courses",
    headerTopline: "Online, or in person on request · groups of 4 to 10 or individual · 1 h 15 or 1 h sessions",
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
    pageTitle: "Nuestros cursos",
    headerTopline: "En línea o presencial bajo petición · grupos de 4 a 10 o clases individuales · sesiones de 1 h 15 o 1 h",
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

type CatalogOffer = {
  slug: string;
  category: CourseOffer["category"];
  name: string;
  prices: { courseType: "individual" | "group"; difficulty: "beginner" | "advanced"; inr: number; eur: number }[];
  highlights: string[];
  image_mime_type: string | null;
  updated_at: string;
};

export default function OffersPage() {
  const lang = useSiteLanguage();
  const t = content[lang as keyof typeof content] || content.fr;
  const currency = useSiteCurrency();
  const [publishedOffers, setPublishedOffers] = useState<CourseOffer[] | null>(null);

  useEffect(() => {
    let active = true;
    void fetch("/api/public/offers")
      .then((response) => response.ok ? response.json() as Promise<{ offers: CourseOffer[] | null }> : null)
      .then((result) => {
        if (active && result?.offers) setPublishedOffers(result.offers);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const formatOfferPrice = (priceInr: number, priceEur: number): string => {
    const value = currency === "EUR" ? priceEur : priceInr;
    const locale = lang === "fr" ? "fr-FR" : lang === "en" ? "en-IN" : "es-ES";
    return `${new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 2 }).format(value)} / ${lang === "fr" ? "heure" : lang === "en" ? "hour" : "hora"}`;
  };

  const orderedOfferBlocks = lang === "en" ? [...t.offerBlocks].reverse() : t.offerBlocks;
  const catalogOffers: CatalogOffer[] = publishedOffers === null
    ? orderedOfferBlocks.flatMap((block) => block.items.map((offer) => ({
      slug: offer.slug,
      category: offer.slug.startsWith("groupe-") ? "group" as const : "individual" as const,
      name: offer.name,
      prices: (() => {
        const values = [...offer.price.matchAll(/[\d]+(?:[.,][\d]+)?/g)].map((match) => Number(match[0].replace(",", ".")));
        return (["beginner", "advanced"] as const).map((difficulty) => ({
          courseType: offer.slug.startsWith("groupe-") ? "group" as const : "individual" as const,
          difficulty,
          inr: values[0] ?? 0,
          eur: values[1] ?? 0,
        }));
      })(),
      highlights: offer.highlights,
      image_mime_type: null,
      updated_at: "",
    })))
    : publishedOffers.map((offer) => ({
      slug: offer.slug,
      category: offer.category,
      name: lang === "fr" ? offer.name_fr : lang === "en" ? offer.name_en || offer.name_fr : offer.name_es || offer.name_fr,
      prices: (["beginner", "advanced"] as const).flatMap((difficulty) => {
        const priceFields = difficulty === "beginner"
          ? { individual: [offer.price_individual_beginner_inr, offer.price_individual_beginner_eur], group: [offer.price_group_beginner_inr, offer.price_group_beginner_eur] }
          : { individual: [offer.price_individual_advanced_inr, offer.price_individual_advanced_eur], group: [offer.price_group_advanced_inr, offer.price_group_advanced_eur] };
        return (["individual", "group"] as const).flatMap((courseType) => {
          if (offer.category !== "individual_group" && offer.category !== courseType) return [];
          const [inr, eur] = priceFields[courseType];
          return inr === null || eur === null ? [] : [{ courseType, difficulty, inr, eur }];
        });
      }),
      highlights: lang === "fr" ? offer.requirements_fr : lang === "en" && offer.requirements_en.length > 0 ? offer.requirements_en : offer.requirements_fr,
      image_mime_type: offer.image_mime_type,
      updated_at: offer.updated_at,
    }));
  const categoryOrder: CourseOffer["category"][] = lang === "en" ? ["group", "individual"] : ["individual", "group"];
  const visibleOfferBlocks = categoryOrder.map((category) => {
    const categoryPrefix = category === "group" ? "groupe-" : "individuel-";
    const fallbackBlock = orderedOfferBlocks.find((block) => block.items.some((offer) => offer.slug.startsWith(categoryPrefix)));
    return {
      category,
      title: fallbackBlock?.title ?? category.toUpperCase(),
      items: catalogOffers.filter((offer) => offer.category === category || offer.category === "individual_group"),
    };
  }).filter((block) => block.items.length > 0);
  const headerText = {
    topline: t.headerTopline,
    courses: lang === "fr" ? "Les cours" : lang === "en" ? "Courses" : "Cursos",
    approach: lang === "fr" ? "L’approche" : lang === "en" ? "Our approach" : "El método",
    team: lang === "fr" ? "L’équipe" : lang === "en" ? "Our team" : "El equipo",
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#16203F]">
      <SiteHeader homepage homepageText={headerText} homepageLinks={{ courses: "/offres", approach: "/approche", team: "/equipe" }} />
      <main>
        <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#D6CFC2] pb-5">
            <div>
              <h1 className="mt-2 text-4xl font-light tracking-tight text-[#16203F] sm:text-5xl">{t.pageTitle}</h1>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3" role="group" aria-label={t.currencyLabel}>
              <div className="inline-flex rounded-full border border-[#D6CFC2] bg-white p-1">
                <button
                  type="button"
                  aria-pressed={currency === "INR"}
                  aria-label={t.inrLabel}
                  onClick={() => setSiteCurrency("INR")}
                  className={`min-h-9 rounded-full px-3 text-xs font-semibold transition ${currency === "INR" ? "bg-[#1C2C6B] text-white" : "text-[#555A6B] hover:text-[#16203F]"}`}
                >
                  ₹ INR
                </button>
                <button
                  type="button"
                  aria-pressed={currency === "EUR"}
                  aria-label={t.eurLabel}
                  onClick={() => setSiteCurrency("EUR")}
                  className={`min-h-9 rounded-full px-3 text-xs font-semibold transition ${currency === "EUR" ? "bg-[#1C2C6B] text-white" : "text-[#555A6B] hover:text-[#16203F]"}`}
                >
                  € EUR
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 space-y-12 sm:mt-14 sm:space-y-16">
            {visibleOfferBlocks.map((block) => (
              <section key={block.title} aria-label={block.title}>
                <div className="border-b border-[#D6CFC2] pb-3">
                  <h2 className="text-lg font-semibold text-[#16203F]">{block.title}</h2>
                </div>
                <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
                    {block.items.map((offer, offerIndex) => {
                      const photoLabel = lang === "fr" ? "Photo du cours" : lang === "en" ? "Course photo" : "Foto del curso";
                      return (
                        <article key={offer.slug} className="group min-w-0">
                          {offer.image_mime_type ? (
                            <OfferMedia
                              src={`/api/public/offers/${encodeURIComponent(offer.slug)}/image?version=${encodeURIComponent(offer.updated_at)}`}
                              alt={`${photoLabel} · ${offer.name}`}
                              imageType={offer.image_mime_type}
                              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                              href={`/offres/${offer.slug}`}
                              className={`aspect-[4/3] w-full ${offerIndex % 2 ? "home-photo-placeholder--blue" : "home-photo-placeholder--sand"}`}
                            />
                          ) : (
                            <div role="img" aria-label={`${photoLabel} · ${offer.name}`} className={`flex aspect-[4/3] items-center justify-center bg-[#ECE7DD] px-4 text-center text-sm text-[#6A6F80] ${offerIndex % 2 ? "home-photo-placeholder--blue" : "home-photo-placeholder--sand"}`}>
                              {photoLabel}
                            </div>
                          )}
                          <Link href={`/offres/${offer.slug}`} className="mt-3 inline-block text-sm font-semibold text-[#16203F] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8892A]">
                            <h3>{offer.name}</h3>
                          </Link>
                          <details className="group mt-2 border-y border-[#D6CFC2]">
                            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-[#16203F] marker:hidden [&::-webkit-details-marker]:hidden">
                              {lang === "fr" ? "Contenu du cours" : lang === "en" ? "Course content" : "Contenido del curso"}
                              <span aria-hidden="true" className="text-xl font-light transition-transform group-open:rotate-45">+</span>
                            </summary>
                            <ul className="space-y-1 pb-3 text-sm leading-5 text-[#6A6F80]">
                              {offer.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                            </ul>
                          </details>
                          <div className="mt-3 space-y-1 text-sm font-medium text-[#16203F]">
                            {offer.prices.filter((price) => price.courseType === block.category).map((price) => (
                              <p key={price.difficulty}>{price.difficulty === "beginner" ? "Beginner" : "Advanced"} · {formatOfferPrice(price.inr, price.eur)}</p>
                            ))}
                          </div>
                          <Link href={`/offres/${offer.slug}`} className="mt-2 inline-block text-xs font-semibold text-[#16203F] underline underline-offset-4 group-hover:text-[#2C3E86] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8892A]">{t.offerLinkLabel}</Link>
                        </article>
                      );
                    })}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-12 space-y-3 border-t border-[#D6CFC2] pt-6 text-sm leading-6 text-[#555A6B] sm:mt-16">
            <p>
              {t.levelFaqText}{" "}
              <Link href="/#faq-niveau-francais" className="font-semibold text-[#16203F] underline underline-offset-4 hover:text-[#2C3E86]">
                {t.levelFaqLink}
              </Link>
            </p>
            <p>
              {t.specialRequestText}{" "}
              <Link href="/#contact" className="font-semibold text-[#16203F] underline underline-offset-4 hover:text-[#2C3E86]">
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
