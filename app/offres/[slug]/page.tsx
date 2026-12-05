import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { Image as ImagePlaceholder } from "lucide-react";
import SiteHeader from "../../site-header";
import MarkdownContent from "../../markdown-content";
import { listCourseOffers } from "../../../lib/course-offers-server";
import { assertAuthConfigured, auth } from "../../../lib/auth";
import OfferDetailPoints, { OfferDescription, OfferSubtitle } from "./offer-detail-points";

const legacyOffers = {
  "individuel-professionnel": {
    category: "INDIVIDUEL",
    name: "Sur Mesure",
    price: "3000 roupies = 30 euros / heure",
    description: "Documents techniques / spécialisés",
    limits: ["Parcours unique créé pour l’étudiant", "Accompagnement vers un objectif personnel ou professionnel personnalisé"],
  },
  "individuel-delf-dalf": {
    category: "INDIVIDUEL",
    name: "Académique",
    price: "2500 roupies = 25 euros / heure",
    description: "Préparation aux examens",
    limits: ["DELF DALF", "TCF", "TEF"],
  },
  "individuel-cours-libre": {
    category: "INDIVIDUEL",
    name: "C’est la vie",
    price: "2500 roupies = 25 euros / heure",
    description: "Documents authentiques",
    limits: ["Grammaire", "Sujets d’actualité", "Débat"],
  },
  "individuel-conversation": {
    category: "INDIVIDUEL",
    name: "BlaBlaBla",
    price: "2000 roupies = 20 euros / heure",
    description: "Conversation détendue",
    limits: ["Focus sur la prononciation et l’aisance orale"],
  },
  "groupe-delf-a1-a2-b1": {
    category: "GROUPE",
    name: "Académique",
    price: "1000 roupies = 10 euros / heure",
    description: "Préparation aux examens",
    limits: ["DELF A1 – A2 - B1"],
  },
  "groupe-delf-b2-dalf-c1-c2": {
    category: "GROUPE",
    name: "Académique Avancé",
    price: "1500 roupies = 15 euros / heure",
    description: "Préparation aux examens",
    limits: ["DELF B2", "DALF C1 – C2", "TCF", "TEF"],
  },
  "groupe-cours-libre": {
    category: "GROUPE",
    name: "C’est la vie",
    price: "1000 roupies = 10 euros / heure",
    description: "Documents authentiques",
    limits: ["Grammaire", "Sujets d’actualité", "Débat"],
  },
  "groupe-conversation": {
    category: "GROUPE",
    name: "BlaBlaBla",
    price: "500 roupies = 5 euros / heure",
    description: "Conversation détendue",
    limits: ["Focus sur la prononciation et l’aisance orale"],
  },
} as const;

export default async function OfferPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const publishedOffers = await listCourseOffers();
  const publishedOffer = publishedOffers?.find((item) => item.slug === slug);
  const legacyOffer = legacyOffers[slug as keyof typeof legacyOffers];
  const offer = !publishedOffers || publishedOffers.length === 0
    ? legacyOffer
    : publishedOffer
      ? {
        category: publishedOffer.category === "individual" ? "INDIVIDUEL" : "GROUPE",
        name: publishedOffer.name_fr,
        description: publishedOffer.description_fr,
        price: `${new Intl.NumberFormat("fr-FR", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(publishedOffer.price_inr)} = ${new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(publishedOffer.price_eur)} / heure`,
      }
      : undefined;
  const detailPoints = publishedOffer
    ? {
      fr: publishedOffer.detail_points_fr,
      en: publishedOffer.detail_points_en,
      es: publishedOffer.detail_points_es,
    }
    : {
      fr: [...(legacyOffer?.limits ?? [])],
      en: [],
      es: [],
    };
  const subtitle = publishedOffer
    ? { fr: publishedOffer.subtitle_fr, en: publishedOffer.subtitle_en, es: publishedOffer.subtitle_es }
    : { fr: legacyOffer?.description ?? "", en: "", es: "" };
  const descriptions = publishedOffer
    ? { fr: publishedOffer.description_fr, en: publishedOffer.description_en, es: publishedOffer.description_es }
    : { fr: legacyOffer?.description ?? "", en: "", es: "" };
  const finalQuestion = publishedOffer
    ? { fr: publishedOffer.final_question_fr, en: publishedOffer.final_question_en, es: publishedOffer.final_question_es }
    : { fr: "", en: "", es: "" };

  if (!offer) {
    notFound();
  }
  const reservationUrl = `/formulaire?offre=${encodeURIComponent(offer.name)}&type=${offer.category === "INDIVIDUEL" ? "individual" : "group"}`;

  let session: any = null;
  if (process.env.BETTER_AUTH_SECRET && process.env.DATABASE_URL) {
    try {
      const headersList = await headers();
      session = await Promise.resolve().then(() =>
        auth.api.getSession({ headers: headersList })
      ).catch(() => null);
    } catch (error) {
      session = null;
    }
  }

  return (
    <main className="site-shell min-h-screen bg-[linear-gradient(180deg,_#EAF3F8_0%,_#DDECF5_45%,_#C9DDEA_100%)] px-6 py-8 text-slate-800 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <SiteHeader />

        <section className="mx-auto grid max-w-6xl items-start gap-10 px-2 pb-16 pt-12 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)] lg:pt-16">
          <div className="min-w-0">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-red-600">
              Offre {offer.category === "INDIVIDUEL" ? "individuelle" : "de groupe"}
            </p>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">{offer.name}</h1>
            <OfferSubtitle subtitle={subtitle} />
            <OfferDescription descriptions={descriptions} subtitle={subtitle} />
            <OfferDetailPoints points={detailPoints} finalQuestion={finalQuestion} />

            <div className="mt-8 border-t border-slate-300 pt-6">
              <p className="text-lg font-bold text-slate-900">{offer.price}</p>
              <div className="mt-5">
                {session ? (
                  <Link
                    href={reservationUrl}
                    className="inline-flex min-h-14 items-center justify-center rounded-full bg-red-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-red-200 transition hover:bg-red-500 sm:text-lg"
                  >
                    Réserver ce cours
                  </Link>
                ) : (
                  <Link
                    href={`/compte/connexion?callbackURL=${encodeURIComponent(reservationUrl)}`}
                    className="inline-flex min-h-14 items-center justify-center rounded-full bg-red-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-red-200 transition hover:bg-red-500 sm:text-lg"
                  >
                    Se connecter
                  </Link>
                )}
              </div>
            </div>
          </div>

          <aside className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-xl bg-[linear-gradient(145deg,_#DDECF5_0%,_#AFC9DB_100%)] lg:mt-2">
            {publishedOffer?.image_mime_type ? (
              <Image
                src={`/api/public/offers/${encodeURIComponent(publishedOffer.slug)}/image?version=${encodeURIComponent(publishedOffer.updated_at)}`}
                alt={offer.name}
                fill
                unoptimized
                sizes="(max-width: 1024px) 90vw, 33vw"
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-600" role="img" aria-label={`Image à ajouter pour ${offer.name}`}>
                <ImagePlaceholder size={42} strokeWidth={1.4} aria-hidden="true" />
                <span className="text-sm font-semibold">Image de l’offre</span>
              </div>
            )}
          </aside>
        </section>
      </div>
    </main>
  );
}