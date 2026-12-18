"use client";

import { useSiteLanguage, type SiteLanguage } from "../../site-language";
import { BookOpen, Check, Headphones, MessageCircle, Minus, Pencil } from "lucide-react";
import MarkdownContent from "../../markdown-content";
import { offerSkillKeys, type OfferSkill } from "../../../lib/course-offers";
import { shouldShowOfferDescription, shouldShowOfferSubtitle } from "../../../lib/offer-copy";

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

export function OfferSubtitle({ subtitle }: { subtitle: Record<SiteLanguage, string> }) {
  const language = useSiteLanguage();
  const text = subtitle[language].trim();
  if (!shouldShowOfferSubtitle(text)) return null;

  return <p className="mt-4 text-lg leading-7 text-[#555A6B] sm:text-xl">{text}</p>;
}

export function OfferThoughts({ thoughts }: { thoughts: Record<SiteLanguage, string[]> }) {
  const language = useSiteLanguage();
  const localizedThoughts = thoughts[language];
  if (localizedThoughts.length === 0) return null;

  return (
    <div className="mt-8 space-y-4 bg-[#ECE9E1] p-6 sm:p-8">
      {localizedThoughts.map((thought, index) => (
        <p key={index} className={`w-fit max-w-[90%] rounded-[1.5rem] bg-white px-5 py-4 font-[family-name:var(--font-patrick-hand)] text-lg leading-6 text-[#16203F] ${index % 2 ? "ml-auto" : "mr-auto"}`}>
          {thought}
        </p>
      ))}
    </div>
  );
}

export function OfferDescription({ descriptions, subtitle, minimumPeople }: {
  descriptions: Record<SiteLanguage, string>;
  subtitle: Record<SiteLanguage, string>;
  minimumPeople?: number;
}) {
  const language = useSiteLanguage();
  const content = descriptions[language].trim();
  const showDescription = shouldShowOfferDescription(content, subtitle[language]);
  if (!showDescription && !minimumPeople) return null;

  return (
    <section className="max-w-3xl">
      {showDescription && (
        <>
          <h2 className="text-3xl font-light text-[#16203F] sm:text-4xl">{detailTitles[language].description}</h2>
          <MarkdownContent content={content} className="mt-6 text-base leading-7 text-[#555A6B]" />
        </>
      )}
      {minimumPeople && <p className="mt-4 text-sm leading-6 text-[#555A6B]">{language === "fr" ? `Le groupe ouvre dès ${minimumPeople} personnes.` : `The group opens once at least ${minimumPeople} people have signed up.`}</p>}
    </section>
  );
}

export function OfferBottomDetails({ name, points, commonPoints }: {
  name: string;
  points: Record<SiteLanguage, string[]>;
  commonPoints: Record<SiteLanguage, string[]>;
}) {
  const language = useSiteLanguage();
  const titles = {
    fr: { included: `Inclus dans ${name}`, common: "Et comme toujours..." },
    en: { included: `Included in ${name}`, common: "As always..." },
  };

  return (
    <section className="grid overflow-hidden border-y border-[#D7D4CC] md:grid-cols-2">
      <div className="bg-[#F1EEE7] px-6 py-9 sm:px-10 md:border-r md:border-[#D7D4CC]">
        <h2 className="text-2xl font-light text-[#16203F] sm:text-3xl">{titles[language].included}</h2>
        {points[language].length > 0 && (
          <ul className="mt-6 text-base leading-7 text-[#16203F]">
            {points[language].map((point, index) => <li key={index} className="border-t border-[#D7D4CC] py-3">{point}</li>)}
          </ul>
        )}
      </div>
      {commonPoints[language].length > 0 && (
        <div className="bg-[#FAF8F4] px-6 py-9 sm:px-10">
          <h2 className="text-2xl font-light text-[#16203F] sm:text-3xl">{titles[language].common}</h2>
          <ul className="mt-6 text-base leading-7 text-[#16203F]">
            {commonPoints[language].map((point, index) => <li key={index} className="border-t border-[#D7D4CC] py-3">{point}</li>)}
          </ul>
        </div>
      )}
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
