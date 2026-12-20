"use client";

import { useSiteLanguage } from "../site-language";
import { setSiteCurrency, useSiteCurrency } from "../site-currency";
import Link from "next/link";
import { useState } from "react";
import type { CourseOffer, OfferPriceMatrix } from "../../lib/course-offers";

const currencyText = {
  fr: { label: "Choisir la devise", inr: "Afficher les prix en roupies indiennes", eur: "Afficher les prix en euros", rate: "Tarif", session: "séance" },
  en: { label: "Choose currency", inr: "Show prices in Indian rupees", eur: "Show prices in euros", rate: "Rate", session: "session" },
  es: { label: "Elegir moneda", inr: "Mostrar precios en rupias indias", eur: "Mostrar precios en euros", rate: "Tarifa", session: "sesión" },
} as const;

const locales = { fr: "fr-FR", en: "en-IN", es: "es-ES" } as const;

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

export default function OfferPriceSelector({
  category,
  prices,
  offerName,
  isAuthenticated,
}: {
  category: CourseOffer["category"];
  prices: OfferPriceMatrix;
  offerName: string;
  isAuthenticated: boolean;
}) {
  const language = useSiteLanguage();
  const currency = useSiteCurrency();
  const text = currencyText[language];
  const [courseType, setCourseType] = useState<"individual" | "group">(category === "group" ? "group" : "individual");
  const [difficulty, setDifficulty] = useState<"beginner" | "advanced">("beginner");
  const price = prices[priceKeys[courseType][difficulty][currency]] ?? 0;
  const formattedPrice = new Intl.NumberFormat(locales[language], {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(price);
  const reservationUrl = `/formulaire?offre=${encodeURIComponent(offerName)}&type=${courseType}&difficulty=${difficulty}`;
  const reservationHref = isAuthenticated ? reservationUrl : `/compte/connexion?callbackURL=${encodeURIComponent(reservationUrl)}`;
  const beginnerDescription = language === "fr" ? "Débutant complet, A1, A2 et B1" : "Complete beginner, A1, A2 and B1";
  const advancedDescription = language === "fr" ? "B2, C1 et C2" : "B2, C1 and C2";
  const typeLabel = courseType === "individual" ? "Cours individuel" : "Cours en groupe";
  const label = (value: string) => language === "fr" ? value : value === "Cours individuel" ? "Individual course" : "Group course";

  return (
    <div className="flex flex-col items-start gap-5 text-[#16203F]">
      {category === "individual_group" ? (
        <div>
          <p className="mb-1 text-xs font-semibold text-[#555A6B]">Type de cours</p>
          <div className="inline-flex border border-[#D6CFC2] bg-white p-1" role="group" aria-label="Type de cours">
            {(["individual", "group"] as const).map((type) => (
              <button key={type} type="button" aria-pressed={courseType === type} onClick={() => setCourseType(type)} className={`min-h-9 px-3 text-xs font-semibold transition ${courseType === type ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-[#F1EEE7]"}`}>
                {type === "individual" ? "Cours individuel" : "Cours en groupe"}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-sm font-semibold text-[#16203F]">Type de cours : {label(typeLabel)}</p>
      )}
      <div>
        <p className="mb-1 text-xs font-semibold text-[#555A6B]">Niveau du cours</p>
        <div className="inline-flex border border-[#D6CFC2] bg-white p-1" role="group" aria-label="Niveau du cours">
          {(["beginner", "advanced"] as const).map((level) => (
            <button key={level} type="button" aria-pressed={difficulty === level} onClick={() => setDifficulty(level)} className={`min-h-9 px-3 text-xs font-semibold transition ${difficulty === level ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-[#F1EEE7]"}`}>
              {level === "beginner" ? "Débutant" : "Avancé"}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#555A6B]">{difficulty === "beginner" ? beginnerDescription : advancedDescription}</p>
      </div>
      <div>
        <div className="inline-flex border border-[#D6CFC2] bg-white p-1" role="group" aria-label={text.label}>
          <button type="button" aria-pressed={currency === "INR"} aria-label={text.inr} onClick={() => setSiteCurrency("INR")} className={`min-h-8 px-2.5 text-xs font-semibold transition ${currency === "INR" ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-[#F1EEE7]"}`}>₹ INR</button>
          <button type="button" aria-pressed={currency === "EUR"} aria-label={text.eur} onClick={() => setSiteCurrency("EUR")} className={`min-h-8 px-2.5 text-xs font-semibold transition ${currency === "EUR" ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-[#F1EEE7]"}`}>€ EUR</button>
        </div>
        <p className="mt-3 text-lg text-[#16203F]"><span className="mr-2">{text.rate} :</span><span className="text-2xl font-semibold text-[#1C2C6B]">{formattedPrice}</span> / {text.session}</p>
      </div>
      <Link href={reservationHref} className="inline-flex min-h-12 items-center justify-center bg-[#D9A93A] px-7 py-3 text-sm font-semibold text-[#16203F] transition hover:bg-[#E9BC55]">{isAuthenticated ? "Réserver ce cours" : "Se connecter"}</Link>
    </div>
  );
}
