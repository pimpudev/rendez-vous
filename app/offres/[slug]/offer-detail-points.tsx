"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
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
    <div data-offer-thoughts className="mt-8 space-y-4 bg-[#ECE9E1] p-6 sm:p-8">
      {localizedThoughts.map((thought, index) => (
        <div key={index} className={`w-fit max-w-[90%] rounded-[1.5rem] bg-white px-5 py-4 font-[family-name:var(--font-patrick-hand)] text-lg leading-6 text-[#16203F] ${index % 2 ? "ml-auto" : "mr-auto"}`}>
          <MarkdownContent content={thought} />
        </div>
      ))}
    </div>
  );
}

export function OfferHeroGrid({ photo, content }: { photo: ReactNode; content: ReactNode }) {
  const photoRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const updateHeight = () => {
      const photoElement = photoRef.current;
      const contentElement = contentRef.current;
      if (!photoElement || !contentElement) return;

      if (window.matchMedia("(min-width: 768px)").matches) {
        const photoTop = photoElement.getBoundingClientRect().top;
        const thoughtsElement = contentElement.querySelector<HTMLElement>("[data-offer-thoughts]");
        const thoughtsBottom = thoughtsElement?.getBoundingClientRect().bottom;
        const contentBottom = thoughtsBottom ?? contentElement.getBoundingClientRect().bottom;
        photoElement.style.height = `${Math.max(240, contentBottom - photoTop)}px`;
      } else {
        photoElement.style.height = "";
      }
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    if (contentRef.current) observer.observe(contentRef.current);
    window.addEventListener("resize", updateHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, [photo, content]);

  return (
    <section className="grid items-start gap-8 py-8 md:grid-cols-2 md:gap-12">
      <div ref={photoRef} className="relative h-[240px] w-full overflow-hidden bg-[#DCDFE8] sm:h-[300px] md:mt-[68px]">
        {photo}
      </div>
      <div ref={contentRef} className="min-w-0 md:pt-2">
        {content}
      </div>
    </section>
  );
}

export function OfferSubtitle({ subtitle }: { subtitle: Record<SiteLanguage, string> }) {
  const language = useSiteLanguage();
  const subtitleText = subtitle[language].trim();
  if (!shouldShowOfferSubtitle(subtitleText)) return null;

  return <p className="mt-3 text-lg leading-7 text-[#555A6B]">{subtitleText}</p>;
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
  const showDescription = shouldShowOfferDescription(content, subtitle[language]);
  if (!showDescription && !minimumPeople) return null;

  return (
    <section className="mt-5 max-w-3xl space-y-4 text-base leading-7 text-[#555A6B]">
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

export function OfferBottomDetails({ name, points, category, prices, isAuthenticated, finalQuestion, offerLevel, offerLevelCustom, initialCourseType, initialDifficulty, initialLevel, groupMinimums, commonContent }: {
  name: string;
  points: Record<SiteLanguage, string[]>;
  category: CourseOffer["category"];
  prices: OfferPriceMatrix;
  isAuthenticated: boolean;
  finalQuestion: Record<SiteLanguage, string>;
  offerLevel: CourseOffer["offer_level"];
  offerLevelCustom: string;
  initialCourseType?: "individual" | "group";
  initialDifficulty?: "beginner" | "advanced";
  initialLevel?: string;
  groupMinimums: { beginner: number; advanced: number; other: number };
  commonContent: { group: { fr: string[]; en: string[]; es: string[] }; individual: { fr: string[]; en: string[]; es: string[] } };
}) {
  const language = useSiteLanguage();
  const currency = useSiteCurrency();
  const defaultCourseType: "individual" | "group" = category === "group" ? "group" : "individual";
  const [courseType, setCourseType] = useState<"individual" | "group" | null>(initialCourseType ?? defaultCourseType);
  const defaultDifficulty: "beginner" | "advanced" = offerLevel === "advanced"
    ? "advanced"
    : offerLevel === "other"
      ? (offerLevelCustom.split("-")[0] && ["B2", "C1", "C2"].includes(offerLevelCustom.split("-")[0]) ? "advanced" : "beginner")
      : "beginner";
  const [difficulty, setDifficulty] = useState<"beginner" | "advanced" | null>(initialDifficulty ?? defaultDifficulty);
  const [selectedLevel, setSelectedLevel] = useState(initialLevel ?? "");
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
  const commonPoints = courseType === "group"
    ? commonContent.group[language]
    : commonContent.individual[language];
  const commonPointsTitle = courseType === "group"
    ? language === "fr" ? "Et comme toujours pour les cours en groupe" : language === "en" ? "And as always for group courses" : "Y como siempre en los cursos grupales"
    : language === "fr" ? "Et comme toujours pour les cours individuels" : language === "en" ? "And as always for individual courses" : "Y como siempre en los cursos individuales";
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
          <fieldset>
            <legend className="text-sm font-semibold text-slate-800">Niveau du cours</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-2" role="group" aria-label="Niveau du cours">
              {difficultyOptions.map((option) => (
                <button key={option.difficulty} type="button" aria-pressed={difficulty === option.difficulty} onClick={() => { setDifficulty(option.difficulty); setSelectedLevel(""); setChoiceError(""); }} className={`grid min-h-[88px] grid-cols-[52px_1fr] items-center gap-3 border px-4 text-left ${difficulty === option.difficulty ? "border-[#1C2C6B] bg-[#1C2C6B] text-white" : "border-[#1C2C6B] bg-white text-[#16203F] hover:bg-[#F5F7FB]"}`}>
                  <span className="flex h-8 items-end gap-1" aria-hidden="true">
                    {[
                      ["A1", 14], ["A2", 18], ["B1", 22], ["B2", 26], ["C1", 30], ["C2", 34],
                    ].map(([level, height], index) => {
                      const beginnerBar = index < 3;
                      const included = option.difficulty === "beginner" ? beginnerBar : !beginnerBar;
                      const selected = difficulty === option.difficulty;
                      return (
                        <span
                          key={String(level)}
                          className={`w-2 ${included ? (selected ? "bg-white" : "bg-[#1C2C6B]") : "bg-[#E6E8ED]"}`}
                          style={{ height: `${height}px` }}
                        />
                      );
                    })}
                  </span>
                  <span>
                    <span className="block text-base font-bold">{option.label}</span>
                    <span className={`mt-1 block text-xs tracking-[0.08em] ${difficulty === option.difficulty ? "text-white/80" : "text-[#747C90]"}`}>{option.difficulty === "beginner" ? "A1  A2  B1" : "B2  C1  C2"}</span>
                  </span>
                </button>
              ))}
            </div>
            {selectedLevel && <p className="mt-2 text-xs text-[#747C90]">{language === "fr" ? "Niveau choisi :" : "Selected level:"} {selectedLevel}</p>}
          </fieldset>
          {category === "individual_group" ? (
            <fieldset>
              <legend className="text-sm font-semibold text-slate-800">Type de cours</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2" role="group" aria-label="Type de cours">
                {(["individual", "group"] as const).map((type) => (
                  <button key={type} type="button" aria-pressed={courseType === type} onClick={() => { setCourseType(type); setChoiceError(""); }} className={`grid min-h-[88px] grid-cols-[52px_1fr_20px] items-center gap-3 border px-4 text-left ${courseType === type ? "border-[#1C2C6B] bg-[#1C2C6B] text-white" : "border-[#1C2C6B] bg-white text-[#16203F] hover:bg-[#F5F7FB]"}`}>
                    <span className="flex items-end justify-center gap-1.5" aria-hidden="true">
                      {type === "individual" ? (
                        <><span className="h-3 w-3 rounded-full border border-current bg-white" /><span className="h-3 w-3 rounded-full border border-current bg-[#1C2C6B]" /><span className="h-3 w-3 rounded-full border border-current bg-[#E3AE00]" /></>
                      ) : (
                        <><span className="h-3 w-3 rounded-full border border-current bg-white" /><span className="h-3 w-3 rounded-full border border-current bg-[#1C2C6B]" /><span className="h-3 w-3 rounded-full border border-current bg-[#E3AE00]" /></>
                      )}
                    </span>
                    <span>
                      <span className="block text-base font-bold">{type === "individual" ? "Cours individuel" : "Cours en groupe"}</span>
                      <span className={`mt-1 block text-xs ${courseType === type ? "text-white/80" : "text-[#747C90]"}`}>{type === "individual" ? "1 personne" : "Plusieurs personnes"}</span>
                    </span>
                    <span className={`mx-auto grid h-5 w-5 place-items-center rounded-full border ${courseType === type ? "border-white" : "border-[#1C2C6B]"}`}>{courseType === type && <span className="h-2.5 w-2.5 rounded-full bg-white" />}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          ) : (
            <p className="text-sm font-semibold text-slate-700">Type de cours : {category === "individual" ? "Cours individuel" : "Cours en groupe"}</p>
          )}
          <fieldset>
            <legend className="text-sm font-semibold text-slate-800">Devise</legend>
            <div className="mt-2 inline-flex bg-white" role="group" aria-label="Devise">
              <button type="button" aria-pressed={currency === "INR"} onClick={() => setSiteCurrency("INR")} className={`grid h-12 w-16 place-items-center border text-sm font-bold ${currency === "INR" ? "border-[#1C2C6B] bg-[#1C2C6B] text-white" : "border-[#1C2C6B] text-[#1C2C6B]"}`}><span>₹ INR</span></button>
              <button type="button" aria-pressed={currency === "EUR"} onClick={() => setSiteCurrency("EUR")} className={`grid h-12 w-16 place-items-center border border-l-0 text-sm font-bold ${currency === "EUR" ? "border-[#1C2C6B] bg-[#1C2C6B] text-white" : "border-[#1C2C6B] text-[#1C2C6B]"}`}><span>€ EUR</span></button>
            </div>
          </fieldset>
          {selectedPrice !== null && <p className="text-lg font-semibold text-[#1C2C6B]">Tarif : {formatPrice(selectedPrice)} / séance</p>}
          {courseType === "group" && difficulty !== null && (
            <p className="text-sm text-slate-600">Le groupe ouvre dès {selectedGroupMinimum} personnes.</p>
          )}
        </div>
      </div>
      {commonPoints.length > 0 && (
          <section className="border-t border-[#D7D4CC] bg-[#FAF8F4] px-6 py-6 md:col-span-2 sm:px-10" aria-label={courseType === "group" ? "Points communs du cours en groupe" : "Points communs du cours individuel"}>
          <h2 className="mb-1 border-b border-[#D7D4CC] pb-3 text-2xl font-light text-[#16203F] sm:text-3xl">{commonPointsTitle}</h2>
          <ul className="space-y-2 text-sm leading-6 text-[#16203F]">
            {commonPoints.map((point, index) => (
              <li key={`${index}-${point}`} className="border-b border-[#D7D4CC] py-2 last:border-b-0">
                {point}
              </li>
            ))}
          </ul>
        </section>
      )}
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
