import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { Image as ImagePlaceholder } from "lucide-react";
import SiteHeader from "../../site-header";
import { listCourseOffers } from "../../../lib/course-offers-server";
import { auth } from "../../../lib/auth";
import { OfferBottomDetails, OfferDescription, OfferSkills, OfferSubtitle, OfferThoughts } from "./offer-detail-points";
import { listCourseCommonContent } from "../../../lib/course-common-content-server";
import OfferMedia from "../../offer-media";

const legacyOffers = {
  "individuel-professionnel": {
    category: "individual",
    name: "Sur Mesure",
    priceInr: 3000,
    priceEur: 30,
    description: "Documents techniques / spécialisés",
    limits: ["Parcours unique créé pour l’étudiant", "Accompagnement vers un objectif personnel ou professionnel personnalisé"],
  },
  "individuel-delf-dalf": {
    category: "individual",
    name: "Académique",
    priceInr: 2500,
    priceEur: 25,
    description: "Préparation aux examens",
    limits: ["DELF DALF", "TCF", "TEF"],
  },
  "individuel-cours-libre": {
    category: "individual",
    name: "C’est la vie",
    priceInr: 2500,
    priceEur: 25,
    description: "Documents authentiques",
    limits: ["Grammaire", "Sujets d’actualité", "Débat"],
  },
  "individuel-conversation": {
    category: "individual",
    name: "BlaBlaBla",
    priceInr: 2000,
    priceEur: 20,
    description: "Conversation détendue",
    limits: ["Focus sur la prononciation et l’aisance orale"],
  },
  "groupe-delf-a1-a2-b1": {
    category: "group",
    name: "Académique",
    priceInr: 1000,
    priceEur: 10,
    description: "Préparation aux examens",
    limits: ["DELF A1 – A2 - B1"],
  },
  "groupe-delf-b2-dalf-c1-c2": {
    category: "group",
    name: "Académique Avancé",
    priceInr: 1500,
    priceEur: 15,
    description: "Préparation aux examens",
    limits: ["DELF B2", "DALF C1 – C2", "TCF", "TEF"],
  },
  "groupe-cours-libre": {
    category: "group",
    name: "C’est la vie",
    priceInr: 1000,
    priceEur: 10,
    description: "Documents authentiques",
    limits: ["Grammaire", "Sujets d’actualité", "Débat"],
  },
  "groupe-conversation": {
    category: "group",
    name: "BlaBlaBla",
    priceInr: 500,
    priceEur: 5,
    description: "Conversation détendue",
    limits: ["Focus sur la prononciation et l’aisance orale"],
  },
} as const;

export default async function OfferPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ type?: string | string[]; difficulty?: string | string[]; level?: string | string[] }>;
}) {
  const { slug } = await params;
  const search = await searchParams;
  const typeValue = Array.isArray(search.type) ? search.type[0] : search.type;
  const difficultyValue = Array.isArray(search.difficulty) ? search.difficulty[0] : search.difficulty;
  const levelValue = Array.isArray(search.level) ? search.level[0] : search.level;
  const publishedOffers = await listCourseOffers();
  const commonContent = await listCourseCommonContent();
  const publishedOffer = publishedOffers?.find((item) => item.slug === slug);
  const legacyOffer = legacyOffers[slug as keyof typeof legacyOffers];
  const offer = !publishedOffers || publishedOffers.length === 0
    ? legacyOffer
    : publishedOffer
      ? {
        category: publishedOffer.category,
        name: publishedOffer.name_fr,
        description: publishedOffer.description_fr,
        priceInr: publishedOffer.price_inr,
        priceEur: publishedOffer.price_eur,
      }
      : undefined;
  const detailPoints = publishedOffer
    ? {
      fr: publishedOffer.detail_points_fr,
      en: publishedOffer.detail_points_en,
      es: publishedOffer.detail_points_es,
    }
    : {
      fr: [...(legacyOffer?.limits ?? [])],
      en: [],
      es: [],
    };
  const subtitle = publishedOffer
    ? { fr: publishedOffer.subtitle_fr, en: publishedOffer.subtitle_en, es: publishedOffer.subtitle_es }
    : { fr: legacyOffer?.description ?? "", en: "", es: "" };
  const descriptions = publishedOffer
    ? { fr: publishedOffer.description_fr, en: publishedOffer.description_en, es: publishedOffer.description_es }
    : { fr: legacyOffer?.description ?? "", en: "", es: "" };
  const descriptionTitles = publishedOffer
    ? { fr: publishedOffer.description_title_fr, en: publishedOffer.description_title_en, es: publishedOffer.description_title_es }
    : { fr: "", en: "", es: "" };

  const thoughts = publishedOffer
    ? { fr: publishedOffer.thoughts_fr, en: publishedOffer.thoughts_en }
    : { fr: [], en: [] };
  const finalQuestions = publishedOffer
    ? {
      fr: publishedOffer.final_question_fr,
      en: publishedOffer.final_question_en,
      es: publishedOffer.final_question_es,
    }
    : { fr: "", en: "", es: "" };
  const offerLevel = publishedOffer?.offer_level ?? "multi_level";
  const offerLevelCustom = publishedOffer?.offer_level_custom ?? "";

  if (!offer) {
    notFound();
  }
  const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const initialLevel = levelValue && levels.includes(levelValue) ? levelValue : undefined;
  const initialDifficulty = difficultyValue === "beginner" || difficultyValue === "advanced"
    ? difficultyValue
    : initialLevel ? levels.indexOf(initialLevel) < 3 ? "beginner" : "advanced" : undefined;
  const initialCourseType = offer.category === "group"
    ? "group"
    : offer.category === "individual_group" && (typeValue === "group" || typeValue === "individual")
      ? typeValue
      : "individual";
  const offerPrices = publishedOffer ?? {
    price_individual_beginner_inr: offer.category === "group" ? null : offer.priceInr,
    price_individual_beginner_eur: offer.category === "group" ? null : offer.priceEur,
    price_individual_advanced_inr: offer.category === "group" ? null : offer.priceInr,
    price_individual_advanced_eur: offer.category === "group" ? null : offer.priceEur,
    price_group_beginner_inr: offer.category === "individual" ? null : offer.priceInr,
    price_group_beginner_eur: offer.category === "individual" ? null : offer.priceEur,
    price_group_advanced_inr: offer.category === "individual" ? null : offer.priceInr,
    price_group_advanced_eur: offer.category === "individual" ? null : offer.priceEur,
  };
  const groupMinimums = {
    beginner: publishedOffer?.min_people_beginner ?? publishedOffer?.min_people ?? 4,
    advanced: publishedOffer?.min_people_advanced ?? publishedOffer?.min_people ?? 3,
    other: publishedOffer?.min_people_other ?? publishedOffer?.min_people ?? 4,
  };
  const courseTypeLabel = offer.category === "individual" ? "En individuel" : offer.category === "group" ? "En groupe" : "En individuel ou en groupe";
  let isAuthenticated = false;
  if (process.env.BETTER_AUTH_SECRET && process.env.DATABASE_URL) {
    try {
      const headersList = await headers();
      const session = await Promise.resolve().then(() =>
        auth.api.getSession({ headers: headersList })
      ).catch(() => null);
      isAuthenticated = Boolean(session);
    } catch {
      isAuthenticated = false;
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF8F4] text-[#16203F]">
      <SiteHeader
        homepage
        homepageText={{ topline: "En ligne, ou en personne sur demande · groupes de 8 personnes maximum ou en individuel · séances de 1 h 15 ou 1 h", courses: "Les cours", approach: "L’approche", team: "L’équipe" }}
        homepageLinks={{ courses: "/offres", approach: "/approche", team: "/equipe" }}
      />

      <div className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-8">
        <section className="grid items-start gap-8 py-8 md:grid-cols-2 md:gap-12">
          <div className="relative h-[240px] w-full overflow-hidden bg-[#DCDFE8] sm:h-[300px] md:mt-[68px] md:h-[375px]">
            {publishedOffer?.photo_mime_type ? (
              <Image
                src={`/api/public/offers/${encodeURIComponent(publishedOffer.slug)}/image?kind=photo&version=${encodeURIComponent(publishedOffer.updated_at)}`}
                alt={offer.name}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-[#747C90]" role="img" aria-label={`Image à ajouter pour ${offer.name}`}>
                <ImagePlaceholder size={42} strokeWidth={1.4} aria-hidden="true" />
                <span className="text-sm font-semibold">Image du cours</span>
              </div>
            )}
          </div>

          <div className="min-w-0 md:pt-2">
            <nav aria-label="Fil d’Ariane" className="text-sm text-[#747C90]">
              <Link href="/offres" className="hover:text-[#1C2C6B]">Les cours</Link>
              {" / "}{courseTypeLabel}{" / "}{offer.name}
            </nav>
            <p className="mt-10 text-xs font-bold uppercase tracking-[0.15em] text-[#1C2C6B]">
              {courseTypeLabel}
            </p>
            <h1 className="mt-3 text-5xl font-light text-[#16203F] sm:text-6xl lg:text-7xl">{offer.name}</h1>
            <OfferSubtitle subtitle={subtitle} />
            <OfferThoughts thoughts={thoughts} />
          </div>
        </section>

        <section className="grid items-start gap-8 pb-10 md:grid-cols-2 md:gap-12">
            <OfferDescription descriptions={descriptions} subtitle={subtitle} descriptionTitles={descriptionTitles} />
          <OfferSkills skills={publishedOffer?.skills ?? []} />
        </section>

        <OfferBottomDetails
          name={offer.name}
          points={detailPoints}
          category={offer.category}
          prices={offerPrices}
          isAuthenticated={isAuthenticated}
          finalQuestion={finalQuestions}
          offerLevel={offerLevel}
          offerLevelCustom={offerLevelCustom}
          initialCourseType={initialCourseType}
          initialDifficulty={initialDifficulty}
          initialLevel={initialLevel}
          groupMinimums={groupMinimums}
          commonContent={{
            group: commonContent.group,
            individual: commonContent.individual,
          }}
        />
      </div>
    </main>
  );
}