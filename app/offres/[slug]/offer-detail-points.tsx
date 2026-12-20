"use client";

import { useState } from "react";
import { useSiteCurrency, setSiteCurrency } from "../../site-currency";
import { useSiteLanguage, type SiteLanguage } from "../../site-language";
import { BookOpen, Check, Headphones, MessageCircle, Minus, Pencil } from "lucide-react";
import MarkdownContent from "../../markdown-content";
import { offerSkillKeys, type OfferSkill } from "../../../lib/course-offers";
import { shouldShowOfferDescription, shouldShowOfferSubtitle } from "../../../lib/offer-copy";
import type { CourseOffer, OfferPriceMatrix } from "../../../lib/course-offers";

const detailTitles: Record<SiteLanguage, { description: string; included: string }> = {
  fr: { description: "À propos de ce cours", included: "Dans ce cours" },
  en: { description: "About this course", included: "In this course" },
};

const skillLabels = {
  fr: { title: "Compétences travaillées", selected: "Inclus", omitted: "Non inclus", speaking: ["Parler", "production orale"], listening: ["Écouter", "compréhension orale"], reading: ["Lire", "compréhension écrite"], writing: ["Écrire", "production écrite"] },
  en: { title: "Skills covered", selected: "Included", omitted: "Not included", speaking: ["Speaking", "oral production"], listening: ["Listening", "oral comprehension"], reading: ["Reading", "written comprehension"], writing: ["Writing", "written production"] },
} as const;

const skillIcons = { speaking: MessageCircle, listening: Headphones, reading: BookOpen, writing: Pencil };

export function OfferSkills({ skills }: { skills: OfferSkill[] }) {
  const language = useSiteLanguage();
  const text = skillLabels[language];

  return (
    <section className="border-t border-[#16203F] pt-5" aria-label={text.title}>
      <h2 className="text-xs font-bold uppercase tracking-[0.15em] text-[#16203F]">{text.title}</h2>
      <ul className="mt-4">
        {offerSkillKeys.map((skill) => {
          const Icon = skillIcons[skill];
          const included = skills.includes(skill);
          return (
            <li key={skill} className={`flex items-center gap-3 border-b border-[#D7D4CC] py-4 ${included ? "text-[#16203F]" : "text-[#8A8F9B]"}`}>
              <Icon size={22} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
              <span className={`min-w-0 flex-1 text-sm sm:text-base ${included ? "" : "line-through"}`}>
                <span className="font-medium">{text[skill][0]}</span><span className="font-normal"> · {text[skill][1]}</span>
              </span>
              {included ? <Check size={19} className="shrink-0 text-emerald-700" aria-hidden="true" /> : <Minus size={19} className="shrink-0" aria-hidden="true" />}
              <span className="sr-only">{included ? text.selected : text.omitted}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function OfferThoughts({ thoughts }: { thoughts: Record<SiteLanguage, string[]> }) {
  const language = useSiteLanguage();
  const localizedThoughts = thoughts[language];
  if (localizedThoughts.length === 0) return null;

  return (
    <div className="mt-8 space-y-4 bg-[#ECE9E1] p-6 sm:p-8">
      {localizedThoughts.map((thought, index) => (
        <div key={index} className={`w-fit max-w-[90%] rounded-[1.5rem] bg-white px-5 py-4 font-[family-name:var(--font-patrick-hand)] text-lg leading-6 text-[#16203F] ${index % 2 ? "ml-auto" : "mr-auto"}`}>
          <MarkdownContent content={thought} />
        </div>
      ))}
    </div>
  );
}

export function OfferDescription({ descriptions, subtitle, descriptionTitles, minimumPeople }: {
  descriptions: Record<SiteLanguage, string>;
  subtitle: Record<SiteLanguage, string>;
  descriptionTitles: Record<SiteLanguage, string>;
  minimumPeople?: number;
}) {
  const language = useSiteLanguage();
  const content = descriptions[language].trim();
  const subtitleText = subtitle[language].trim();
  const descriptionTitle = descriptionTitles[language].trim();
  const showSubtitle = shouldShowOfferSubtitle(subtitleText);
  const showDescription = shouldShowOfferDescription(content, subtitle[language]);
  if (!showSubtitle && !showDescription && !minimumPeople) return null;

  return (
    <section className="mt-5 max-w-3xl space-y-4 text-base leading-7 text-[#555A6B]">
      {showSubtitle && <p className="text-lg leading-7 text-[#16203F]">{subtitleText}</p>}
      {showDescription && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-[#16203F]">{descriptionTitle || (language === "fr" ? "À propos de ce cours" : "About this course")}</h2>
          <MarkdownContent content={content} className="text-base leading-7 text-[#555A6B]" />
        </div>
      )}
      {minimumPeople && <p>{language === "fr" ? `Le groupe ouvre dès ${minimumPeople} personnes.` : `The group opens once at least ${minimumPeople} people have signed up.`}</p>}
    </section>
  );
}

export function OfferBottomDetails({ name, points, category, prices, isAuthenticated, finalQuestion, offerLevel, offerLevelCustom, groupMinimums }: {
  name: string;
  points: Record<SiteLanguage, string[]>;
  category: CourseOffer["category"];
  prices: OfferPriceMatrix;
  isAuthenticated: boolean;
  finalQuestion: Record<SiteLanguage, string>;
  offerLevel: CourseOffer["offer_level"];
  offerLevelCustom: string;
  groupMinimums: { beginner: number; advanced: number; other: number };
}) {
  const language = useSiteLanguage();
  const currency = useSiteCurrency();
  const [courseType, setCourseType] = useState<"individual" | "group" | null>(category === "individual_group" ? null : category);
  const [difficulty, setDifficulty] = useState<"beginner" | "advanced" | null>(null);
  const [choiceError, setChoiceError] = useState("");
  const includedTitle = language === "fr" ? `Inclus dans ${name}` : `Included in ${name}`;
  const priceKeys = {
    individual: {
      beginner: { INR: "price_individual_beginner_inr", EUR: "price_individual_beginner_eur" },
      advanced: { INR: "price_individual_advanced_inr", EUR: "price_individual_advanced_eur" },
    },
    group: {
      beginner: { INR: "price_group_beginner_inr", EUR: "price_group_beginner_eur" },
      advanced: { INR: "price_group_advanced_inr", EUR: "price_group_advanced_eur" },
    },
  } as const;
  const selectedPrice = courseType && difficulty ? prices[priceKeys[courseType][difficulty][currency]] : null;
  const selectedGroupMinimum = offerLevel === "other"
    ? groupMinimums.other
    : difficulty === "advanced" ? groupMinimums.advanced : groupMinimums.beginner;
  const difficultyOptions = (() => {
    if (offerLevel === "beginner_intermediate") return [{ difficulty: "beginner" as const, label: "Débutant / Intermédiaire" }];
    if (offerLevel === "advanced") return [{ difficulty: "advanced" as const, label: "Avancé" }];
    if (offerLevel === "other") {
      const [start, end] = offerLevelCustom.split("-");
      if (start && end) {
        const levelOrder = ["A1", "A2", "B1", "B2", "C1", "C2"];
        const startIndex = levelOrder.indexOf(start);
        return [{ difficulty: startIndex >= levelOrder.indexOf("B2") ? "advanced" as const : "beginner" as const, label: `${start} à ${end}` }];
      }
    }
    return [
      { difficulty: "beginner" as const, label: "Débutant / Intermédiaire" },
      { difficulty: "advanced" as const, label: "Avancé" },
    ];
  })();
  const finalQuestionText = finalQuestion[language].trim() || (language === "fr" ? "Prêt à commencer ?" : language === "en" ? "Ready to get started?" : "¿Listo para empezar?");
  const formatPrice = (price: number) => new Intl.NumberFormat(language === "fr" ? "fr-FR" : language === "en" ? "en-IN" : "es-ES", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(price);

  function reserveCourse() {
    if (!courseType) {
      setChoiceError("Choisissez un type de cours avant de réserver.");
      return;
    }
    if (!difficulty) {
      setChoiceError("Choisissez un niveau de cours avant de réserver.");
      return;
    }
    const levelRangeQuery = offerLevel === "other" && offerLevelCustom
      ? `&level_range=${encodeURIComponent(offerLevelCustom)}`
      : "";
    const reservationUrl = `/formulaire?offre=${encodeURIComponent(name)}&type=${courseType}&difficulty=${difficulty}${levelRangeQuery}`;
    window.location.assign(isAuthenticated
      ? reservationUrl
      : `/compte/connexion?callbackURL=${encodeURIComponent(reservationUrl)}&notice=reservation`);
  }

  return (
    <section className="grid overflow-hidden border-y border-[#D7D4CC] md:grid-cols-2">
      <div className="bg-[#F1EEE7] px-6 py-9 sm:px-10 md:border-r md:border-[#D7D4CC]">
        <h2 className="text-2xl font-light text-[#16203F] sm:text-3xl">{includedTitle}</h2>
        {points[language].length > 0 && (
          <ul className="mt-6 text-base leading-7 text-[#16203F]">
            {points[language].map((point, index) => <li key={index} className="border-t border-[#D7D4CC] py-3">{point}</li>)}
          </ul>
        )}
      </div>
      <div className="bg-[#FAF8F4] px-6 py-9 sm:px-10">
        <h2 className="text-2xl font-light text-[#16203F] sm:text-3xl">Choisissez votre cours</h2>
        <div className="mt-6 space-y-6">
          {category === "individual_group" ? (
            <fieldset>
              <legend className="text-sm font-semibold text-slate-800">Type de cours</legend>
              <div className="mt-2 inline-flex border border-[#D6CFC2] bg-white p-1" role="group" aria-label="Type de cours">
                {(["individual", "group"] as const).map((type) => (
                  <button key={type} type="button" aria-pressed={courseType === type} onClick={() => { setCourseType(type); setChoiceError(""); }} className={`min-h-10 px-3 text-sm font-semibold ${courseType === type ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-[#F1EEE7]"}`}>
                    {type === "individual" ? "Cours individuel" : "Cours en groupe"}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : (
            <p className="text-sm font-semibold text-slate-700">Type de cours : {category === "individual" ? "Cours individuel" : "Cours en groupe"}</p>
          )}
          <fieldset>
            <legend className="text-sm font-semibold text-slate-800">Niveau du cours</legend>
            <div className="mt-2 inline-flex border border-[#D6CFC2] bg-white p-1" role="group" aria-label="Niveau du cours">
              {difficultyOptions.map((option) => (
                <button key={option.difficulty} type="button" aria-pressed={difficulty === option.difficulty} onClick={() => { setDifficulty(option.difficulty); setChoiceError(""); }} className={`min-h-10 px-3 text-sm font-semibold ${difficulty === option.difficulty ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-[#F1EEE7]"}`}>
                  {option.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-5 text-[#555A6B]">Débutant : débutant complet, A1, A2 et B1. Avancé : B2, C1 et C2.</p>
          </fieldset>
          <fieldset>
            <legend className="text-sm font-semibold text-slate-800">Devise</legend>
            <div className="mt-2 inline-flex border border-[#D6CFC2] bg-white p-1" role="group" aria-label="Devise">
              <button type="button" aria-pressed={currency === "INR"} onClick={() => setSiteCurrency("INR")} className={`min-h-9 px-3 text-xs font-semibold ${currency === "INR" ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-[#F1EEE7]"}`}>₹ INR</button>
              <button type="button" aria-pressed={currency === "EUR"} onClick={() => setSiteCurrency("EUR")} className={`min-h-9 px-3 text-xs font-semibold ${currency === "EUR" ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-[#F1EEE7]"}`}>€ EUR</button>
            </div>
          </fieldset>
          {selectedPrice !== null && <p className="text-lg font-semibold text-[#1C2C6B]">Tarif : {formatPrice(selectedPrice)} / séance</p>}
          {courseType === "group" && difficulty !== null && (
            <p className="text-sm text-slate-600">Le groupe ouvre dès {selectedGroupMinimum} personnes.</p>
          )}
        </div>
      </div>
      <div className="flex flex-col items-center bg-[#1C2C6B] px-6 py-8 text-center text-white md:col-span-2 sm:px-10">
        <h2 className="text-3xl font-light sm:text-4xl">{finalQuestionText}</h2>
        {choiceError && <p role="alert" className="mt-3 max-w-lg text-sm font-semibold text-white">{choiceError}</p>}
        <button type="button" onClick={reserveCourse} className="mt-5 inline-flex min-h-12 items-center justify-center bg-[#D9A93A] px-7 py-3 text-sm font-semibold text-[#16203F] transition hover:bg-[#E9BC55]">
          Réserver
        </button>
      </div>
    </section>
  );
}

export default function OfferDetailPoints({ points, finalQuestion }: {
  points: Record<SiteLanguage, string[]>;
  finalQuestion: Record<SiteLanguage, string>;
}) {
  const language = useSiteLanguage();
  const localizedPoints = points[language];
  const conclusion = finalQuestion[language].trim();

  if (localizedPoints.length === 0 && !conclusion) return null;

  return (
    <>
      {localizedPoints.length > 0 && (
        <div className="mt-8 bg-[#ECE9E1] p-6 sm:p-8">
          <h2 className="text-xl font-medium text-[#16203F]">{detailTitles[language].included}</h2>
          <ul className="mt-4 text-base leading-7 text-[#16203F]">
            {localizedPoints.map((point, index) => <li key={index} className="border-t border-[#D7D4CC] py-3">{point}</li>)}
          </ul>
        </div>
      )}
      {conclusion && (
        <section className="mt-6 border-t border-[#D7D4CC] pt-6">
          <MarkdownContent content={conclusion} className="text-base leading-7 text-[#555A6B]" />
        </section>
      )}
    </>
  );
}
