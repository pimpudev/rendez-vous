"use client";

import { useSiteLanguage, type SiteLanguage } from "../../site-language";
import MarkdownContent from "../../markdown-content";
import { shouldShowOfferDescription, shouldShowOfferSubtitle } from "../../../lib/offer-copy";

const conclusionTitles: Record<SiteLanguage, string> = {
  fr: "Question / Conclusion finale",
  en: "Final question / conclusion",
  es: "Pregunta / conclusión final",
};

export function OfferSubtitle({ subtitle }: { subtitle: Record<SiteLanguage, string> }) {
  const language = useSiteLanguage();
  const text = subtitle[language].trim();
  if (!shouldShowOfferSubtitle(text)) return null;

  return <p className="mt-3 text-lg font-semibold leading-7 text-slate-700 sm:text-xl">{text}</p>;
}

export function OfferDescription({ descriptions, subtitle }: {
  descriptions: Record<SiteLanguage, string>;
  subtitle: Record<SiteLanguage, string>;
}) {
  const language = useSiteLanguage();
  const content = descriptions[language].trim();
  if (!shouldShowOfferDescription(content, subtitle[language])) return null;

  return <div className="mt-8"><MarkdownContent content={content} className="text-left text-lg leading-8 text-slate-600" /></div>;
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
        <div className="mt-8 rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
          <ul className="list-disc space-y-2 pl-5 text-base leading-7 text-slate-700 marker:text-red-600">
            {localizedPoints.map((point) => <li key={point}>{point}</li>)}
          </ul>
        </div>
      )}
      {conclusion && (
        <section className="mt-8 border-t border-slate-300 pt-6">
          <h2 className="text-xl font-black text-slate-900">{conclusionTitles[language]}</h2>
          <MarkdownContent content={conclusion} className="mt-3 text-base leading-7 text-slate-700" />
        </section>
      )}
    </>
  );
}
