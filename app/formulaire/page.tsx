import Link from "next/link";
import BrandWordmark from "../brand-wordmark";
import { LanguageSelector } from "../site-language";
import ReservationForm, { type OfferType } from "./reservation-flow";
import { listCourseOffers } from "../../lib/course-offers-server";
import type { OfferPriceMatrix } from "../../lib/course-offers";

export default async function ReservationPage({
  searchParams,
}: {
  searchParams: Promise<{ offre?: string | string[]; type?: string | string[]; difficulty?: string | string[] }>;
}) {
  const { offre, type, difficulty } = await searchParams;
  const selectedOffer = Array.isArray(offre) ? (offre[0] ?? "") : (offre ?? "");
  const offerTypeValue = Array.isArray(type) ? type[0] : type;
  const allOffers = selectedOffer ? await listCourseOffers() : null;
  const selectedPublishedOffer = allOffers?.find((offer) => offer.name_fr === selectedOffer);
  const offerType: OfferType = selectedPublishedOffer?.category === "individual_group"
    ? "both"
    : selectedPublishedOffer?.category ?? (offerTypeValue === "group" ? "group" : "individual");
  const initialCourseType = offerType === "group" ? "group" : offerType === "individual" ? "individual" : offerTypeValue === "group" ? "group" : "individual";
  const difficultyValue = Array.isArray(difficulty) ? difficulty[0] : difficulty;
  const offerLevel = selectedPublishedOffer?.offer_level ?? "multi_level";
  const offerLevelRange = offerLevel === "other" ? selectedPublishedOffer?.offer_level_custom ?? "" : "";
  const rangeStart = offerLevelRange.split("-")[0];
  const advancedOnly = offerLevel === "advanced" || (offerLevel === "other" && ["B2", "C1", "C2"].includes(rangeStart));
  const beginnerOnly = offerLevel === "beginner_intermediate";
  const offerDifficulty = advancedOnly ? "advanced" : beginnerOnly ? "beginner" : difficultyValue === "advanced" ? "advanced" : "beginner";
  const groupMinimums = {
    beginner: selectedPublishedOffer?.min_people_beginner ?? selectedPublishedOffer?.min_people ?? 4,
    advanced: selectedPublishedOffer?.min_people_advanced ?? selectedPublishedOffer?.min_people ?? 3,
    other: selectedPublishedOffer?.min_people_other ?? selectedPublishedOffer?.min_people ?? 4,
  };
  const offerPrices: OfferPriceMatrix | null = selectedPublishedOffer ?? null;

  const offerCategory = offerType === "individual" ? "individuel" : offerType === "group" ? "groupe" : "individuel ou groupe";

  return (
    <main className="min-h-screen bg-[#F3F4F6] text-[#16203F]">
      <header className="border-b border-[#EEF0F3] bg-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 sm:px-10">
          <Link href="/" aria-label="Rendez-Vous, accueil" className="text-center">
            <BrandWordmark className="text-2xl text-[#1C2C6B] sm:text-3xl" />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[#747C90] sm:inline">Réservation sécurisée</span>
            <LanguageSelector appearance="inline" />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 pb-16 pt-10 sm:px-8 sm:pt-14">
        <nav aria-label="Fil d’Ariane" className="text-xs text-[#747C90]">
          <Link href="/offres" className="hover:text-[#1C2C6B]">Cours</Link>
          <span> / </span>
          {selectedOffer || (offerType === "group" ? "Cours groupe" : "Cours individuel")}
          <span> / </span>
          {offerType === "both" ? "Choisir le type de cours" : offerCategory === "groupe" ? "500 € par séance" : "Cours individuel"}
        </nav>

        <section className="mt-6">
          <h1 className="text-3xl font-light text-[#16203F] sm:text-4xl">
            Réservation pour le cours {selectedOffer || "ce cours"}
          </h1>
        </section>

        <div className="mt-8">
          <ReservationForm selectedOffer={selectedOffer} offerType={offerType} initialCourseType={initialCourseType} offerDifficulty={offerDifficulty} offerLevel={offerLevel} offerLevelRange={offerLevelRange} offerPrices={offerPrices} groupMinimums={groupMinimums} />
        </div>
      </div>
    </main>
  );
}