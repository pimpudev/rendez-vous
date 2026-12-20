"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SiteHeader from "../site-header";
import OfferMedia from "../offer-media";
import { useSiteLanguage } from "../site-language";
import type { CourseOffer } from "../../lib/course-offers";

const content = {
  fr: {
    pageTitle: "Nos cours",
    contactTitle: "Parlons ensemble.",
    contactCta: "Voir les cours",
    headerTopline: "En ligne, ou en personne sur demande · groupes de 8 personnes maximum ou en individuel · séances de 1 h 15 ou 1 h",
    offerLinkLabel: "Plus de détails",
    levelFaqLink: "Cliquez ici",
    levelFaqText: "Vous n'êtes pas sûr de votre niveau (A1…B2 ?) ou vous hésitez entre plusieurs cours ?",
    specialRequestText: "Si vous avez une requête spéciale,",
    specialRequestLink: "contactez-nous",
    offerBlocks: [
      {
        title: "INDIVIDUELLES",
        items: [
          { slug: "individuel-professionnel", name: "Sur Mesure", price: "3000 roupies = 30 euros / séance", highlights: ["Documents techniques / spécialisés", "Parcours unique créé pour l'étudiant", "Accompagnement vers un objectif personnel ou professionnel personnalisé"] },
          { slug: "individuel-delf-dalf", name: "Académique", price: "2500 roupies = 25 euros / séance", highlights: ["Préparation aux examens", "DELF DALF", "TCF", "TEF"] },
          { slug: "individuel-cours-libre", name: "C'est la vie", price: "2500 roupies = 25 euros / séance", highlights: ["Documents authentiques", "Grammaire", "Sujets d'actualité", "Débat"] },
          { slug: "individuel-conversation", name: "BlaBlaBla", price: "2000 roupies = 20 euros / séance", highlights: ["Conversation détendue", "Focus sur la prononciation et l'aisance orale"] },
        ],
      },
      {
        title: "GROUPES",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Académique", price: "1000 roupies = 10 euros / séance", highlights: ["Préparation aux examens", "DELF A1 – A2 - B1"] },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Académique Avancé", price: "1500 roupies = 15 euros / séance", highlights: ["Préparation aux examens", "DELF B2", "DALF C1 – C2", "TCF", "TEF"] },
          { slug: "groupe-cours-libre", name: "C'est la vie", price: "1000 roupies = 10 euros / séance", highlights: ["Documents authentiques", "Grammaire", "Sujets d'actualité", "Débat"] },
          { slug: "groupe-conversation", name: "BlaBlaBla", price: "500 roupies = 5 euros / séance", highlights: ["Conversation détendue", "Focus sur la prononciation et l'aisance orale"] },
        ],
      },
    ],
  },
  en: {
    pageTitle: "Our courses",
    contactTitle: "Let’s talk.",
    contactCta: "View courses",
    headerTopline: "Online, or in person on request · groups of up to 8 or individual · 1 h 15 or 1 h sessions",
    offerLinkLabel: "More details",
    levelFaqLink: "Click here",
    levelFaqText: "Not sure about your level (A1…B2?) or hesitating between several offers?",
    specialRequestText: "If you have a special request,",
    specialRequestLink: "contact us",
    offerBlocks: [
      {
        title: "INDIVIDUAL",
        items: [
          { slug: "individuel-professionnel", name: "Custom", price: "3000 rupees = 30 euros / session", highlights: ["Technical/specialized documents", "Personalized course tailored to your needs", "Support toward a personalized professional or personal goal"] },
          { slug: "individuel-delf-dalf", name: "Academic", price: "2500 rupees = 25 euros / session", highlights: ["Exam preparation", "DELF DALF", "TCF", "TEF"] },
          { slug: "individuel-cours-libre", name: "It's life", price: "2500 rupees = 25 euros / session", highlights: ["Authentic documents", "Grammar", "Current topics", "Debate"] },
          { slug: "individuel-conversation", name: "Chit-Chat", price: "2000 rupees = 20 euros / session", highlights: ["Relaxed conversation", "Focus on pronunciation and oral fluency"] },
        ],
      },
      {
        title: "GROUP",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Academic", price: "1000 rupees = 10 euros / session", highlights: ["Exam preparation", "DELF A1 – A2 - B1"] },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Advanced Academic", price: "1500 rupees = 15 euros / session", highlights: ["Exam preparation", "DELF B2", "DALF C1 – C2", "TCF", "TEF"] },
          { slug: "groupe-cours-libre", name: "It's life", price: "1000 rupees = 10 euros / session", highlights: ["Authentic documents", "Grammar", "Current topics", "Debate"] },
          { slug: "groupe-conversation", name: "Chit-Chat", price: "500 rupees = 5 euros / session", highlights: ["Relaxed conversation", "Focus on pronunciation and oral fluency"] },
        ],
      },
    ],
  },
  es: {
    pageTitle: "Nuestros cursos",
    contactTitle: "Hablemos.",
    contactCta: "Ver cursos",
    headerTopline: "En línea o presencial bajo petición · grupos de hasta 8 personas o clases individuales · sesiones de 1 h 15 o 1 h",
    offerLinkLabel: "Más detalles",
    levelFaqLink: "Haz clic aquí",
    levelFaqText: "¿No estás seguro de tu nivel (A1…B2?) o dudas entre varias ofertas?",
    specialRequestText: "Si tienes una solicitud especial,",
    specialRequestLink: "contáctanos",
    offerBlocks: [
      {
        title: "INDIVIDUAL",
        items: [
          { slug: "individuel-professionnel", name: "A medida", price: "3000 rupias = 30 euros / sesión", highlights: ["Documentos técnicos / especializados", "Curso único creado para el estudiante", "Acompañamiento hacia un objetivo personal o profesional personalizado"] },
          { slug: "individuel-delf-dalf", name: "Académico", price: "2500 rupias = 25 euros / sesión", highlights: ["Preparación para exámenes", "DELF DALF", "TCF", "TEF"] },
          { slug: "individuel-cours-libre", name: "Es la vida", price: "2500 rupias = 25 euros / sesión", highlights: ["Documentos auténticos", "Gramática", "Temas de actualidad", "Debate"] },
          { slug: "individuel-conversation", name: "Charla", price: "2000 rupias = 20 euros / sesión", highlights: ["Conversación relajada", "Enfoque en pronunciación y soltura oral"] },
        ],
      },
      {
        title: "GRUPO",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Académico", price: "1000 rupias = 10 euros / sesión", highlights: ["Preparación para exámenes", "DELF A1 – A2 - B1"] },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Académico Avanzado", price: "1500 rupias = 15 euros / sesión", highlights: ["Preparación para exámenes", "DELF B2", "DALF C1 – C2", "TCF", "TEF"] },
          { slug: "groupe-cours-libre", name: "Es la vida", price: "1000 rupias = 10 euros / sesión", highlights: ["Documentos auténticos", "Gramática", "Temas de actualidad", "Debate"] },
          { slug: "groupe-conversation", name: "Charla", price: "500 rupias = 5 euros / sesión", highlights: ["Conversación relajada", "Enfoque en pronunciación y soltura oral"] },
        ],
      },
    ],
  },
};

type CatalogOffer = {
  slug: string;
  name: string;
  highlights: string[];
  image_mime_type: string | null;
  updated_at: string;
};

export default function OffersPage() {
  const lang = useSiteLanguage();
  const t = content[lang as keyof typeof content] || content.fr;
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

  const orderedOfferBlocks = lang === "en" ? [...t.offerBlocks].reverse() : t.offerBlocks;
  const catalogOffers: CatalogOffer[] = publishedOffers === null
    ? orderedOfferBlocks.flatMap((block) => block.items.map((offer) => ({
      slug: offer.slug,
      name: offer.name,
      highlights: offer.highlights,
      image_mime_type: null,
      updated_at: "",
    })))
    : publishedOffers.map((offer) => ({
      slug: offer.slug,
      name: lang === "fr" ? offer.name_fr : lang === "en" ? offer.name_en || offer.name_fr : offer.name_es || offer.name_fr,
      highlights: lang === "fr" ? offer.detail_points_fr : lang === "en" && offer.detail_points_en.length > 0 ? offer.detail_points_en : offer.detail_points_fr,
      image_mime_type: offer.image_mime_type,
      updated_at: offer.updated_at,
    }));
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
          </div>

          <div className="mt-10 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-4 sm:mt-14">
                    {catalogOffers.map((offer, offerIndex) => {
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
                          <details className="group mt-2 border-y border-[#D6CFC2]">
                            <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-[#16203F] marker:hidden [&::-webkit-details-marker]:hidden">
                              {lang === "fr" ? "Contenu du cours" : lang === "en" ? "Course content" : "Contenido del curso"}
                              <span aria-hidden="true" className="text-xl font-light transition-transform group-open:rotate-45">+</span>
                            </summary>
                            <ul className="space-y-1 pb-3 text-sm leading-5 text-[#6A6F80]">
                              {offer.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                            </ul>
                          </details>
                        </article>
                      );
                    })}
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
        <section className="bg-[#1C2C6B] px-4 py-16 text-center text-white sm:px-8 lg:py-20">
          <h2 className="text-4xl font-light sm:text-5xl">{t.contactTitle}</h2>
          <Link href="/offres" className="mt-6 inline-flex min-h-11 items-center justify-center border border-[#D9B45A] px-5 py-3 text-sm font-medium text-[#F2D58B] transition-colors hover:bg-[#2C3E86] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B45A]">
            {t.contactCta}
          </Link>
        </section>
      </main>
    </div>
  );
}
