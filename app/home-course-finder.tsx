"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { setSiteCurrency, useSiteCurrency } from "./site-currency";
import { useSiteLanguage, type SiteLanguage } from "./site-language";
import type { CourseOffer } from "../lib/course-offers";

type Intent = "speak" | "improve" | "exam" | "project";
type CourseFormat = "group" | "individual";
type Difficulty = "beginner" | "advanced";
type CurrencyPrices = { INR: number | null; EUR: number | null };
type CoursePriceMatrix = {
  group: Record<Difficulty, CurrencyPrices>;
  individual: Record<Difficulty, CurrencyPrices>;
};
type FinderCourse = {
  slug: string;
  name: string;
  subtitle: string;
  points: string[];
  prices: CoursePriceMatrix;
};
type CourseOption<Value extends string> = { value: Value; label: string };

const emptyPrice = { INR: null, EUR: null };
const price = (INR: number | null, EUR: number | null): CurrencyPrices => ({ INR, EUR });

const fallbackCourses: Record<string, FinderCourse> = {
  "groupe-conversation": {
    slug: "groupe-conversation", name: "BlaBlaBla", subtitle: "Conversation & prononciation",
    points: ["Discussions libres sur des sujets variés", "Prononciation et confiance à l’oral", "Expressions de la vraie vie", "Documents authentiques pour alimenter les échanges"],
    prices: { group: { beginner: price(500, 5), advanced: price(500, 5) }, individual: { beginner: emptyPrice, advanced: emptyPrice } },
  },
  "individuel-conversation": {
    slug: "individuel-conversation", name: "BlaBlaBla", subtitle: "Conversation & prononciation",
    points: ["Discussions libres sur des sujets variés", "Prononciation et confiance à l’oral", "Expressions de la vraie vie", "Documents authentiques pour alimenter les échanges"],
    prices: { group: { beginner: emptyPrice, advanced: emptyPrice }, individual: { beginner: price(2000, 20), advanced: price(2000, 20) } },
  },
  "groupe-cours-libre": {
    slug: "groupe-cours-libre", name: "Chapitre", subtitle: "Cours complet",
    points: ["Une progression claire, sur la durée", "Grammaire, vocabulaire et culture", "Manuels de français et documents authentiques variés", "Discussions, jeux de rôle et débats"],
    prices: { group: { beginner: price(550, 5.5), advanced: price(800, 8) }, individual: { beginner: emptyPrice, advanced: emptyPrice } },
  },
  "individuel-cours-libre": {
    slug: "individuel-cours-libre", name: "Chapitre", subtitle: "Cours complet",
    points: ["Une progression claire, sur la durée", "Grammaire, vocabulaire et culture", "Manuels de français et documents authentiques variés", "Discussions, jeux de rôle et débats"],
    prices: { group: { beginner: emptyPrice, advanced: emptyPrice }, individual: { beginner: price(2100, 21), advanced: price(2300, 23) } },
  },
  "groupe-delf-a1-a2-b1": {
    slug: "groupe-delf-a1-a2-b1", name: "Académique", subtitle: "Préparation aux examens",
    points: ["Préparation aux examens", "DELF A1 – A2 – B1"],
    prices: { group: { beginner: price(600, 6), advanced: price(600, 6) }, individual: { beginner: emptyPrice, advanced: emptyPrice } },
  },
  "groupe-delf-b2-dalf-c1-c2": {
    slug: "groupe-delf-b2-dalf-c1-c2", name: "Académique", subtitle: "Préparation aux examens",
    points: ["Préparation aux examens", "DELF B2", "DALF C1 – C2", "TCF et TEF"],
    prices: { group: { beginner: price(1000, 10), advanced: price(1000, 10) }, individual: { beginner: emptyPrice, advanced: emptyPrice } },
  },
  "individuel-delf-dalf": {
    slug: "individuel-delf-dalf", name: "Académique", subtitle: "Préparation aux examens",
    points: ["Préparation aux examens", "DELF DALF", "TCF", "TEF"],
    prices: { group: { beginner: emptyPrice, advanced: emptyPrice }, individual: { beginner: price(2100, 21), advanced: price(2500, 25) } },
  },
  "individuel-professionnel": {
    slug: "individuel-professionnel", name: "Sur Mesure", subtitle: "Selon votre objectif",
    points: ["Documents techniques ou spécialisés", "Parcours unique créé pour vous", "Accompagnement vers un objectif personnel ou professionnel"],
    prices: { group: { beginner: emptyPrice, advanced: emptyPrice }, individual: { beginner: price(3000, 30), advanced: price(3000, 30) } },
  },
};

const copy: Record<SiteLanguage, {
  prompt: string;
  intentLabel: string;
  formatLabel: string;
  levelLabel: string;
  intents: CourseOption<Intent>[];
  formats: CourseOption<CourseFormat>[];
  levels: CourseOption<string>[];
  levelPhrase: string;
  groupPhrase: (minimum: number) => string;
  individualPhrase: string;
  viewCourse: string;
  notices: { speak: string; exam: string; project: string };
}> = {
  fr: {
    prompt: "Je veux",
    intentLabel: "Ce que vous souhaitez faire",
    formatLabel: "Format du cours",
    levelLabel: "Niveau de français",
    intents: [
      { value: "speak", label: "parler" },
      { value: "improve", label: "progresser" },
      { value: "exam", label: "préparer un examen" },
      { value: "project", label: "préparer un projet" },
    ],
    formats: [{ value: "group", label: "en groupe" }, { value: "individual", label: "en individuel" }],
    levels: [{ value: "beginner", label: "Débutant" }, ...["A1", "A2", "B1", "B2", "C1", "C2"].map((level) => ({ value: level, label: level }))],
    levelPhrase: "au niveau",
    groupPhrase: (minimum) => `${minimum} à 8 personnes`,
    individualPhrase: "Un professeur rien que pour vous",
    viewCourse: "Voir ce cours",
    notices: {
      speak: "Pour discuter librement, il faut le niveau B1. Chapitre vous y amène, et on y parle déjà.",
      exam: "On commence par apprendre. L’examen vient ensuite, dès le A1.",
      project: "Sur Mesure est préparé pour une seule personne : c’est toujours en individuel.",
    },
  },
  en: {
    prompt: "I want to",
    intentLabel: "Your goal",
    formatLabel: "Course format",
    levelLabel: "French level",
    intents: [
      { value: "speak", label: "speak" },
      { value: "improve", label: "improve" },
      { value: "exam", label: "prepare for an exam" },
      { value: "project", label: "prepare a project" },
    ],
    formats: [{ value: "group", label: "in a group" }, { value: "individual", label: "one-to-one" }],
    levels: [{ value: "beginner", label: "Beginner" }, ...["A1", "A2", "B1", "B2", "C1", "C2"].map((level) => ({ value: level, label: level }))],
    levelPhrase: "at level",
    groupPhrase: (minimum) => `${minimum} to 8 people`,
    individualPhrase: "A teacher just for you",
    viewCourse: "View this course",
    notices: {
      speak: "To chat freely, you need B1. Chapitre will help you get there, and you can already speak along the way.",
      exam: "We start by learning. Exam preparation comes next, from A1.",
      project: "Tailor-made is designed for one person: it is always individual.",
    },
  },
};

function fromPublishedOffer(offer: CourseOffer, language: SiteLanguage): FinderCourse {
  const fallback = fallbackCourses[offer.slug];
  const detailPoints = language === "fr" ? offer.detail_points_fr : offer.detail_points_en;
  const subtitle = language === "fr" ? offer.subtitle_fr : offer.subtitle_en || offer.subtitle_fr;
  const name = language === "fr" ? offer.name_fr : offer.name_en || offer.name_fr;
  const priceOrFallback = (value: number | null, backup: number | null) => value ?? backup;

  return {
    slug: offer.slug,
    name: name || fallback.name,
    subtitle: subtitle || fallback.subtitle,
    points: detailPoints.length > 0 ? detailPoints.slice(0, 4) : fallback.points,
    prices: {
      group: {
        beginner: {
          INR: priceOrFallback(offer.price_group_beginner_inr, fallback.prices.group.beginner.INR),
          EUR: priceOrFallback(offer.price_group_beginner_eur, fallback.prices.group.beginner.EUR),
        },
        advanced: {
          INR: priceOrFallback(offer.price_group_advanced_inr, fallback.prices.group.advanced.INR),
          EUR: priceOrFallback(offer.price_group_advanced_eur, fallback.prices.group.advanced.EUR),
        },
      },
      individual: {
        beginner: {
          INR: priceOrFallback(offer.price_individual_beginner_inr, fallback.prices.individual.beginner.INR),
          EUR: priceOrFallback(offer.price_individual_beginner_eur, fallback.prices.individual.beginner.EUR),
        },
        advanced: {
          INR: priceOrFallback(offer.price_individual_advanced_inr, fallback.prices.individual.advanced.INR),
          EUR: priceOrFallback(offer.price_individual_advanced_eur, fallback.prices.individual.advanced.EUR),
        },
      },
    },
  };
}

function InlineSelect<Value extends string>({
  value,
  options,
  label,
  onChange,
}: {
  value: Value;
  options: CourseOption<Value>[];
  label: string;
  onChange: (value: Value) => void;
}) {
  const selectedLabel = options.find((option) => option.value === value)?.label ?? "";

  return (
    <span className="relative inline-grid align-baseline">
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-nowrap pl-1 pr-5">{selectedLabel}</span>
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value as Value)} className="absolute inset-0 h-full w-full appearance-none border-b-2 border-dotted border-[#B8892A] bg-[#F3EBDD]/70 py-0 pl-1 pr-5 font-medium text-[#1C2C6B] outline-none hover:bg-[#ECE7DD] focus-visible:border-solid focus-visible:ring-2 focus-visible:ring-[#D9B45A]">
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <ChevronDown aria-hidden="true" size={14} className="pointer-events-none absolute right-0 bottom-1" />
    </span>
  );
}

export default function HomeCourseFinder({ offers }: { offers: CourseOffer[] | null }) {
  const language = useSiteLanguage();
  const currency = useSiteCurrency();
  const text = copy[language];
  const [intent, setIntent] = useState<Intent>("speak");
  const [format, setFormat] = useState<CourseFormat>("group");
  const [level, setLevel] = useState("beginner");
  const isBeginner = level === "beginner" || ["A1", "A2", "B1"].includes(level);
  const isBelowB1 = level === "beginner" || ["A1", "A2"].includes(level);
  const difficulty: Difficulty = isBeginner ? "beginner" : "advanced";
  const isAdvanced = !isBeginner;
  let resolvedIntent = intent;
  let resolvedFormat = format;
  let specialCase: keyof typeof text.notices | null = null;

  if (intent === "speak" && isBelowB1) {
    resolvedIntent = "improve";
    specialCase = "speak";
  } else if (intent === "exam" && level === "beginner") {
    resolvedIntent = "improve";
    specialCase = "exam";
  } else if (intent === "project" && format === "group") {
    resolvedFormat = "individual";
    specialCase = "project";
  }

  let selectedSlug: string;
  if (resolvedIntent === "speak") {
    selectedSlug = resolvedFormat === "group" ? "groupe-conversation" : "individuel-conversation";
  } else if (resolvedIntent === "improve") {
    selectedSlug = resolvedFormat === "group" ? "groupe-cours-libre" : "individuel-cours-libre";
  } else if (resolvedIntent === "exam") {
    selectedSlug = resolvedFormat === "group"
      ? isAdvanced ? "groupe-delf-b2-dalf-c1-c2" : "groupe-delf-a1-a2-b1"
      : "individuel-delf-dalf";
  } else {
    selectedSlug = "individuel-professionnel";
  }

  const publishedOffer = offers?.find((offer) => offer.slug === selectedSlug);
  const course = publishedOffer
    ? fromPublishedOffer(publishedOffer, language)
    : fallbackCourses[selectedSlug];
  let priceValue = course.prices[resolvedFormat][difficulty][currency];
  if (course.slug === "groupe-cours-libre" && difficulty === "beginner") {
    priceValue = currency === "INR" ? 550 : 5.5;
  }
  const priceFormatter = new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "INR" ? 0 : 2,
  });
  const minimumPeople = isAdvanced && course.slug !== "groupe-conversation" ? 3 : 4;
  const groupInfo = resolvedFormat === "group" ? text.groupPhrase(minimumPeople) : text.individualPhrase;
  const viewCourseHref = `/offres/${course.slug}?${new URLSearchParams({
    type: resolvedFormat,
    difficulty,
    level,
  }).toString()}`;

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1 text-[18px] font-light leading-[1.55] text-[#16203F] sm:text-xl">
        <span>{text.prompt}</span>
        <InlineSelect value={intent} options={text.intents} label={text.intentLabel} onChange={setIntent} />
        <InlineSelect value={specialCase === "project" ? "individual" : format} options={text.formats} label={text.formatLabel} onChange={setFormat} />
        <span>{text.levelPhrase}</span>
        <InlineSelect value={level} options={text.levels} label={text.levelLabel} onChange={setLevel} />
      </div>

      <article className="mt-6 grid gap-6 bg-[#1C2C6B] px-5 py-5 text-white sm:px-7 sm:py-6 md:grid-cols-[1.5fr_0.8fr]">
        <div>
          <h3 className="text-4xl font-light leading-tight sm:text-5xl">{course.name}</h3>
          {course.subtitle && <p className="mt-1 text-lg font-medium">{course.subtitle}</p>}
          {specialCase && <p aria-live="polite" className="mt-3 text-sm leading-5 text-white/85">{text.notices[specialCase]}</p>}
          {course.points.length > 0 && (
            <ul className="mt-4 space-y-1 text-sm leading-5 text-white/90">
              {course.points.slice(0, 4).map((point) => <li key={point}>{point}</li>)}
            </ul>
          )}
        </div>
        <div className="flex flex-col items-start justify-center md:pl-2">
          <div className="mb-2 inline-flex border border-white/30 bg-white/10 p-0.5" role="group" aria-label={language === "fr" ? "Devise" : "Currency"}>
            <button type="button" aria-pressed={currency === "INR"} onClick={() => setSiteCurrency("INR")} className={`min-h-6 px-2 text-[10px] font-semibold transition ${currency === "INR" ? "bg-[#F1EEE7] text-[#1C2C6B]" : "text-white/80 hover:bg-white/10"}`}>₹ INR</button>
            <button type="button" aria-pressed={currency === "EUR"} onClick={() => setSiteCurrency("EUR")} className={`min-h-6 px-2 text-[10px] font-semibold transition ${currency === "EUR" ? "bg-[#F1EEE7] text-[#1C2C6B]" : "text-white/80 hover:bg-white/10"}`}>€ EUR</button>
          </div>
          <p className="text-4xl font-light leading-tight sm:text-5xl">{priceValue === null ? "–" : priceFormatter.format(priceValue)}</p>
          <p className="mt-1 text-sm leading-5 text-white/90">{resolvedFormat === "group"
            ? language === "fr" ? "par étudiant et par séance de 1 h 15," : "per student per 1 hr 15 min session,"
            : language === "fr" ? "par séance individuelle d’une heure," : "per individual one-hour session,"}</p>
          <p className="text-sm leading-5 text-white/90">{groupInfo}</p>
          <Link href={viewCourseHref} className="mt-5 inline-flex min-h-11 items-center justify-center bg-[#D9A93A] px-6 py-3 text-sm font-semibold text-[#16204A] transition-colors hover:bg-[#E9BC55]">
            {text.viewCourse}
          </Link>
        </div>
      </article>
    </div>
  );
}