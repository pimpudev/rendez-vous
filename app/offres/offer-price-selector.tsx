"use client";

import { useSiteLanguage } from "../site-language";
import { setSiteCurrency, useSiteCurrency } from "../site-currency";
import Link from "next/link";
import { useState } from "react";
import type { CourseOffer, OfferPriceMatrix } from "../../lib/course-offers";

const currencyText = {
  fr: { label: "Choisir la devise", inr: "Afficher les prix en roupies indiennes", eur: "Afficher les prix en euros", rate: "Tarif", hour: "heure" },
  en: { label: "Choose currency", inr: "Show prices in Indian rupees", eur: "Show prices in euros", rate: "Rate", hour: "hour" },
  es: { label: "Elegir moneda", inr: "Mostrar precios en rupias indias", eur: "Mostrar precios en euros", rate: "Tarifa", hour: "hora" },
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

  return (
    <div className="flex flex-col items-start gap-5">
      {category === "individual_group" && (
        <div>
          <p className="mb-1 text-xs font-semibold text-white">Type de cours</p>
          <div className="inline-flex border border-white/40 p-1" role="group" aria-label="Type de cours">
            {(["individual", "group"] as const).map((type) => (
              <button key={type} type="button" aria-pressed={courseType === type} onClick={() => setCourseType(type)} className={`min-h-9 px-3 text-xs font-semibold transition ${courseType === type ? "bg-white text-[#1C2C6B]" : "text-white hover:bg-white/10"}`}>
                {type === "individual" ? "Individuel" : "Groupe"}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="mb-1 text-xs font-semibold text-white">Difficulté</p>
        <div className="inline-flex border border-white/40 p-1" role="group" aria-label="Difficulté">
          {(["beginner", "advanced"] as const).map((level) => (
            <button key={level} type="button" aria-pressed={difficulty === level} onClick={() => setDifficulty(level)} className={`min-h-9 px-3 text-xs font-semibold transition ${difficulty === level ? "bg-white text-[#1C2C6B]" : "text-white hover:bg-white/10"}`}>
              {level === "beginner" ? "Beginner" : "Advanced"}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="inline-flex border border-white/40 p-1" role="group" aria-label={text.label}>
          <button type="button" aria-pressed={currency === "INR"} aria-label={text.inr} onClick={() => setSiteCurrency("INR")} className={`min-h-8 px-2.5 text-xs font-semibold transition ${currency === "INR" ? "bg-white text-[#1C2C6B]" : "text-white hover:bg-white/10"}`}>₹ INR</button>
          <button type="button" aria-pressed={currency === "EUR"} aria-label={text.eur} onClick={() => setSiteCurrency("EUR")} className={`min-h-8 px-2.5 text-xs font-semibold transition ${currency === "EUR" ? "bg-white text-[#1C2C6B]" : "text-white hover:bg-white/10"}`}>€ EUR</button>
        </div>
        <p className="mt-3 text-lg text-white"><span className="mr-2">{text.rate} :</span><span className="text-2xl font-semibold text-[#E9C77A]">{formattedPrice}</span> / {text.hour}</p>
      </div>
      <Link href={reservationHref} className="inline-flex min-h-12 items-center justify-center bg-[#D9A93A] px-7 py-3 text-sm font-semibold text-[#16203F] transition hover:bg-[#E9BC55]">{isAuthenticated ? "Réserver ce cours" : "Se connecter"}</Link>
    </div>
  );
}
