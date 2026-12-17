"use client";

import { useSiteLanguage } from "../site-language";
import { setSiteCurrency, useSiteCurrency } from "../site-currency";

const currencyText = {
  fr: { label: "Choisir la devise", inr: "Afficher les prix en roupies indiennes", eur: "Afficher les prix en euros", rate: "Tarif", hour: "heure" },
  en: { label: "Choose currency", inr: "Show prices in Indian rupees", eur: "Show prices in euros", rate: "Rate", hour: "hour" },
  es: { label: "Elegir moneda", inr: "Mostrar precios en rupias indias", eur: "Mostrar precios en euros", rate: "Tarifa", hour: "hora" },
} as const;

const locales = { fr: "fr-FR", en: "en-IN", es: "es-ES" } as const;

export default function OfferPriceSelector({ priceInr, priceEur }: { priceInr: number; priceEur: number }) {
  const language = useSiteLanguage();
  const currency = useSiteCurrency();
  const text = currencyText[language];
  const price = currency === "INR" ? priceInr : priceEur;
  const formattedPrice = new Intl.NumberFormat(locales[language], {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(price);

  return (
    <div className="flex flex-col items-start gap-3">
      <div className="inline-flex border border-white/40 p-1" role="group" aria-label={text.label}>
        <button
          type="button"
          aria-pressed={currency === "INR"}
          aria-label={text.inr}
          onClick={() => setSiteCurrency("INR")}
          className={`min-h-8 px-2.5 text-xs font-semibold transition ${currency === "INR" ? "bg-white text-[#1C2C6B]" : "text-white hover:bg-white/10"}`}
        >
          ₹ INR
        </button>
        <button
          type="button"
          aria-pressed={currency === "EUR"}
          aria-label={text.eur}
          onClick={() => setSiteCurrency("EUR")}
          className={`min-h-8 px-2.5 text-xs font-semibold transition ${currency === "EUR" ? "bg-white text-[#1C2C6B]" : "text-white hover:bg-white/10"}`}
        >
          € EUR
        </button>
      </div>
      <p className="text-lg text-white"><span className="mr-2">{text.rate} :</span><span className="text-2xl font-semibold text-[#E9C77A]">{formattedPrice}</span> / {text.hour}</p>
    </div>
  );
}
