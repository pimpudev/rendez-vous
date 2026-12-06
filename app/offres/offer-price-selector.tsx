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
      <div className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1" role="group" aria-label={text.label}>
        <button
          type="button"
          aria-pressed={currency === "INR"}
          aria-label={text.inr}
          onClick={() => setSiteCurrency("INR")}
          className={`min-h-8 rounded-full px-2.5 text-xs font-semibold transition ${currency === "INR" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
        >
          ₹ INR
        </button>
        <button
          type="button"
          aria-pressed={currency === "EUR"}
          aria-label={text.eur}
          onClick={() => setSiteCurrency("EUR")}
          className={`min-h-8 rounded-full px-2.5 text-xs font-semibold transition ${currency === "EUR" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
        >
          € EUR
        </button>
      </div>
      <p className="text-lg font-bold text-slate-900"><span className="mr-2 font-semibold text-slate-600">{text.rate} :</span>{formattedPrice} / {text.hour}</p>
    </div>
  );
}
