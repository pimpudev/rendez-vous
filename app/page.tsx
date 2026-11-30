"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import SiteHeader from "./site-header";
import { useSiteLanguage, type SiteLanguage } from "./site-language";
import type { CourseOffer } from "../lib/course-offers";

const content = {
  fr: {
    subtitle: "Bienvenue sur notre plateforme de cours de français en ligne.\nDébutant ou expert, nous avons la formation qui correspond à vos objectifs.",
    primaryCta: "Réserver un cours",
    secondaryCta: "Découvrir la présentation",
    stats: [
      { value: "10+", label: "années d’expérience" },
      { value: "500+", label: "élèves accompagnés" },
      { value: "92%", label: "de satisfaction" },
    ],
    teacherName: "Benjamin Bruneau",
    teacherRole: "Directeur",
    teacherBio: [
      "Linguiste et pédagogue, Benjamin Bruneau a étudié la linguistique (Master 2 sciences du langage – Université Paris V) et la didactique du français langue étrangère (Master 2 Didactique du FLE – Université de Dijon).",
      "Depuis 2017, il a travaillé dans des Alliances françaises en France, en Inde et en Ukraine.",
      "Depuis 2026, il anime le podcast Voix-Liées.",
      "En 2027, il fonde la plateforme Rendez-Vous pour offrir un accompagnement plus personnalisé aux francophones du monde entier.",
    ],
    videoPlaceholder: "Vidéo de présentation",
    photoPlaceholder: "Photo du professeur",
    methodTitle: "Méthode",
    methodParagraphs: [
      "Rendez-Vous met GRATUITEMENT à disposition de ses étudiants toutes les ressources nécessaires (pdf, audios, vidéos, manuels scolaires, films, etc).",
      "Les cours sont assurés via Zoom et les documents disponibles sur Drive.",
      "Afin de garantir un accompagnement personnalisé, les cours sont soit individuels, soit en petits groupes (jamais plus de 10 étudiants).",
      "Bien que Rendez-Vous privilégie la communication interactive et les documents authentiques dans une ambiance conviviale, nous ajustons notre méthode à chaque étudiant, chaque groupe et chaque objectif.",
      "La meilleure méthode qui existe...est celle qui marche.",
    ],
    methodOfferStart: "Selon votre objectif, votre disponibilité et votre budget, choisissez ",
    methodOffer: "l’offre",
    methodOfferEnd: " qui vous correspond.",
    programsTitle: "OFFRES",
    offerLinkLabel: "Plus de détails",
    offerBlocks: [
      {
        title: "INDIVIDUELLES",
        items: [
          { slug: "individuel-professionnel", name: "Sur Mesure", price: "3000 roupies = 30 euros / heure" },
          { slug: "individuel-delf-dalf", name: "Académique", price: "2500 roupies = 25 euros / heure" },
          { slug: "individuel-cours-libre", name: "C’est la vie", price: "2500 roupies = 25 euros / heure" },
          { slug: "individuel-conversation", name: "BlaBlaBla", price: "2000 roupies = 20 euros / heure" },
        ],
      },
      {
        title: "GROUPES",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Académique", price: "1000 roupies = 10 euros / heure" },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Académique Avancé", price: "1500 roupies = 15 euros / heure" },
          { slug: "groupe-cours-libre", name: "C’est la vie", price: "1000 roupies = 10 euros / heure" },
          { slug: "groupe-conversation", name: "BlaBlaBla", price: "500 roupies = 5 euros / heure" },
        ],
      },
    ],
    testimonialsTitle: "Avis",
    testimonials: [
      "J’ai retrouvé confiance pour parler au travail. Les cours sont clairs, motivants et très bien structurés.",
      "La méthode m’a permis de progresser rapidement sans stress. Je pratique enfin le français naturellement.",
      "Très professionnelle, à l’écoute et exigeante dans le bon sens. J’ai vu une vraie progression en quelques mois.",
    ],
    faqTitle: "FAQ",
    levelFaqTitle: "Quel est mon niveau de français ?",
    faq: [
      { question: "À qui s’adressent les cours ?", answer: "Les cours s’adressent aux adultes, étudiants et professionnels, quel que soit votre niveau." },
      { question: "Les cours sont-ils individuels ?", answer: "Oui, les cours sont personnalisés pour respecter votre rythme et vos objectifs." },
      { question: "Comment réserver un cours ?", answer: "Écrivez-moi pour échanger sur votre besoin et choisir le format qui vous convient." },
      { question: "Quel est mon niveau de français ?", answer: "Choisissez le niveau qui correspond le mieux à vos acquis. Si vous hésitez, sélectionnez « Je ne connais pas mon niveau » dans le formulaire et nous vous aiderons à le déterminer." },
    ],
    ctaTitle: "Prêt(e) à faire passer votre français au niveau supérieur ?",
    ctaText: "Rendez votre objectif accessible avec un accompagnement humain et personnalisé.",
    ctaButton: "Prendre rendez-vous",
    footer: "© 2026 Rendez-Vous • Formations linguistiques",
  },
  en: {
    subtitle:
      "Individual or group online French courses for adults, students, and professionals.\nTo discover or deepen the French language, choose Rendez-Vous, the online French platform that adapts to your needs.",
    primaryCta: "Book a lesson",
    secondaryCta: "Discover the presentation",
    stats: [
      { value: "10+", label: "years of experience" },
      { value: "500+", label: "students guided" },
      { value: "92%", label: "satisfaction rate" },
    ],
    teacherName: "Benjamin Bruneau",
    teacherRole: "Director",
    teacherBio: [
      "A linguist and educator, Benjamin Bruneau studied linguistics (Master 2 in Language Sciences – Paris V University) and French as a Foreign Language teaching (Master 2 in FFL Didactics – University of Dijon).",
      "Since 2017, he has worked with Alliance Française locations in France, India, and Ukraine.",
      "Since 2026, he hosts the Voix-Liées podcast.",
      "In 2027, he will found the Rendez-Vous platform to offer more personalized support to French speakers around the world.",
    ],
    videoPlaceholder: "Presentation video",
    photoPlaceholder: "Teacher photo",
    methodTitle: "The method",
    methodParagraphs: [
      "Rendez-Vous provides students with all the resources they need (PDFs, audio, videos, textbooks, films, etc.).",
      "Lessons take place on Zoom, and materials are available on Drive.",
      "To ensure personalized support, groups never exceed 10 students.",
      "While Rendez-Vous favors interactive communication and authentic materials in a friendly atmosphere, we adapt our method to every student, group, and goal.",
      "The best method there is... is the one that works.",
    ],
    methodOfferStart: "Depending on your goals, availability, and budget, choose ",
    methodOffer: "the offer",
    methodOfferEnd: " that suits you.",
    programsTitle: "OFFERS",
    offerLinkLabel: "More details",
    offerBlocks: [
      {
        title: "INDIVIDUAL",
        items: [
          { slug: "individuel-professionnel", name: "Tailor-made", price: "3,000 rupees = 30 euros / hour" },
          { slug: "individuel-delf-dalf", name: "Academic", price: "2,500 rupees = 25 euros / hour" },
          { slug: "individuel-cours-libre", name: "C’est la vie", price: "2,500 rupees = 25 euros / hour" },
          { slug: "individuel-conversation", name: "BlaBlaBla", price: "2,000 rupees = 20 euros / hour" },
        ],
      },
      {
        title: "GROUP",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Academic", price: "1,000 rupees = 10 euros / hour" },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Advanced Academic", price: "1,500 rupees = 15 euros / hour" },
          { slug: "groupe-cours-libre", name: "C’est la vie", price: "1,000 rupees = 10 euros / hour" },
          { slug: "groupe-conversation", name: "BlaBlaBla", price: "500 rupees = 5 euros / hour" },
        ],
      },
    ],
    testimonialsTitle: "Reviews",
    testimonials: [
      "I regained confidence at work. The lessons are clear, motivating, and very well structured.",
      "The method helped me improve quickly without stress. I finally speak French naturally.",
      "Very professional, attentive, and demanding in the best way. I saw real progress in just a few months.",
    ],
    faqTitle: "FAQ",
    levelFaqTitle: "What is my French level?",
    faq: [
      { question: "Who are the courses for?", answer: "The courses are for adults, students, and professionals at every level." },
      { question: "Are the courses individual?", answer: "Yes, each course is personalized to your pace and goals." },
      { question: "How do I book a lesson?", answer: "Send me a message to discuss your needs and choose the right format." },
      { question: "What is my French level?", answer: "Choose the level that best matches your current French. If you are unsure, select “I don’t know my level” in the form and we will help you determine it." },
    ],
    ctaTitle: "Ready to move your French to the next level?",
    ctaText: "Turn your goal into a clear plan with human, personalized support.",
    ctaButton: "Schedule a session",
    footer: "© 2026 Rendez-Vous • Language training",
  },
  es: {
    subtitle:
      "Cursos de francés en línea individuales o grupales para adultos, estudiantes y profesionales.\nPara descubrir o perfeccionar el francés, elige Rendez-Vous, la plataforma en línea que se adapta a tus necesidades.",
    primaryCta: "Reservar una clase",
    secondaryCta: "Descubrir la presentación",
    stats: [
      { value: "10+", label: "años de experiencia" },
      { value: "500+", label: "alumnos acompañados" },
      { value: "92%", label: "de satisfacción" },
    ],
    teacherName: "Benjamin Bruneau",
    teacherRole: "Director",
    teacherBio: [
      "Lingüista y pedagogo, Benjamin Bruneau estudió lingüística (Máster 2 en Ciencias del Lenguaje – Universidad Paris V) y la enseñanza del francés como lengua extranjera (Máster 2 en Didáctica del FLE – Universidad de Dijon).",
      "Desde 2017, ha trabajado en sedes de la Alliance Française en Francia, India y Ucrania.",
      "Desde 2026, presenta el pódcast Voix-Liées.",
      "En 2027, fundará la plataforma Rendez-Vous para ofrecer un acompañamiento más personalizado a los francófonos de todo el mundo.",
    ],
    videoPlaceholder: "Vídeo de presentación",
    photoPlaceholder: "Foto del profesor",
    methodTitle: "El método",
    methodParagraphs: [
      "Rendez-Vous pone a disposición de sus estudiantes todos los recursos necesarios (PDF, audios, vídeos, manuales, películas, etc.).",
      "Las clases se imparten por Zoom y los documentos están disponibles en Drive.",
      "Para garantizar un acompañamiento personalizado, los grupos nunca superan los 10 estudiantes.",
      "Aunque Rendez-Vous prioriza la comunicación interactiva y los documentos auténticos en un ambiente agradable, adaptamos nuestro método a cada estudiante, grupo y objetivo.",
      "El mejor método que existe... es el que funciona.",
    ],
    methodOfferStart: "Según tus objetivos, disponibilidad y presupuesto, elige ",
    methodOffer: "la oferta",
    methodOfferEnd: " que mejor se adapte a ti.",
    programsTitle: "OFERTAS",
    offerLinkLabel: "Más detalles",
    offerBlocks: [
      {
        title: "INDIVIDUAL",
        items: [
          { slug: "individuel-professionnel", name: "A medida", price: "3000 rupias = 30 euros / hora" },
          { slug: "individuel-delf-dalf", name: "Académico", price: "2500 rupias = 25 euros / hora" },
          { slug: "individuel-cours-libre", name: "C’est la vie", price: "2500 rupias = 25 euros / hora" },
          { slug: "individuel-conversation", name: "BlaBlaBla", price: "2000 rupias = 20 euros / hora" },
        ],
      },
      {
        title: "GRUPO",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Académico", price: "1000 rupias = 10 euros / hora" },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Académico avanzado", price: "1500 rupias = 15 euros / hora" },
          { slug: "groupe-cours-libre", name: "C’est la vie", price: "1000 rupias = 10 euros / hora" },
          { slug: "groupe-conversation", name: "BlaBlaBla", price: "500 rupias = 5 euros / hora" },
        ],
      },
    ],
    testimonialsTitle: "Opiniones",
    testimonials: [
      "He recuperado la confianza para hablar en el trabajo. Las clases son claras, motivadoras y muy bien estructuradas.",
      "El método me permitió progresar rápidamente y sin estrés. Por fin practico francés de forma natural.",
      "Muy profesional, atenta y exigente en el buen sentido. Vi un progreso real en pocos meses.",
    ],
    faqTitle: "FAQ",
    levelFaqTitle: "¿Cuál es mi nivel de francés?",
    faq: [
      { question: "¿A quién van dirigidos los cursos?", answer: "Los cursos están dirigidos a adultos, estudiantes y profesionales de cualquier nivel." },
      { question: "¿Son clases individuales?", answer: "Sí, cada clase se personaliza según tu ritmo y tus objetivos." },
      { question: "¿Cómo reservar una clase?", answer: "Escríbeme para hablar de tus necesidades y elegir el formato adecuado." },
      { question: "¿Cuál es mi nivel de francés?", answer: "Elige el nivel que mejor corresponda a tus conocimientos. Si tienes dudas, selecciona « No conozco mi nivel » en el formulario y te ayudaremos a determinarlo." },
    ],
    ctaTitle: "¿Listo para llevar tu francés al siguiente nivel?",
    ctaText: "Haz que tu objetivo sea alcanzable con un acompañamiento humano y personalizado.",
    ctaButton: "Pedir una cita",
    footer: "© 2026 Rendez-Vous • Formación lingüística",
  },
} as const;

const offerPrices = {
  "groupe-conversation": { inr: 500, eur: 5 },
  "groupe-delf-a1-a2-b1": { inr: 1000, eur: 10 },
  "groupe-cours-libre": { inr: 1000, eur: 10 },
  "groupe-delf-b2-dalf-c1-c2": { inr: 1500, eur: 15 },
  "individuel-conversation": { inr: 2000, eur: 20 },
  "individuel-delf-dalf": { inr: 2500, eur: 25 },
  "individuel-cours-libre": { inr: 2500, eur: 25 },
  "individuel-professionnel": { inr: 3000, eur: 30 },
} as const;

const offerCopy = {
  "individuel-conversation": {
    fr: { highlights: ["Conversation détendue", "Focus sur la prononciation et l’aisance orale"] },
    en: { highlights: ["Relaxed conversation", "Focus on pronunciation and speaking confidence"] },
    es: { highlights: ["Conversación relajada", "Enfoque en la pronunciación y la soltura oral"] },
  },
  "individuel-cours-libre": {
    fr: { highlights: ["Documents authentiques", "Grammaire", "Sujets d’actualité", "Débat"] },
    en: { highlights: ["Authentic materials", "Grammar", "Current affairs", "Debate"] },
    es: { highlights: ["Documentos auténticos", "Gramática", "Temas de actualidad", "Debate"] },
  },
  "individuel-delf-dalf": {
    fr: { highlights: ["Préparation aux examens", "DELF DALF", "TCF", "TEF"] },
    en: { highlights: ["Exam preparation", "DELF DALF", "TCF", "TEF"] },
    es: { highlights: ["Preparación para los exámenes", "DELF DALF", "TCF", "TEF"] },
  },
  "individuel-professionnel": {
    fr: { highlights: ["Documents techniques / spécialisés", "Parcours unique créé pour l’étudiant", "Accompagnement vers un objectif personnel ou professionnel personnalisé"] },
    en: { highlights: ["Technical / specialised materials", "A unique course created for the student", "Personalised support towards a personal or professional goal"] },
    es: { highlights: ["Documentos técnicos / especializados", "Itinerario único creado para el estudiante", "Acompañamiento personalizado hacia un objetivo personal o profesional"] },
  },
  "groupe-conversation": {
    fr: { highlights: ["Conversation détendue", "Focus sur la prononciation et l’aisance orale"] },
    en: { highlights: ["Relaxed conversation", "Focus on pronunciation and speaking confidence"] },
    es: { highlights: ["Conversación relajada", "Enfoque en la pronunciación y la soltura oral"] },
  },
  "groupe-cours-libre": {
    fr: { highlights: ["Documents authentiques", "Grammaire", "Sujets d’actualité", "Débat"] },
    en: { highlights: ["Authentic materials", "Grammar", "Current affairs", "Debate"] },
    es: { highlights: ["Documentos auténticos", "Gramática", "Temas de actualidad", "Debate"] },
  },
  "groupe-delf-a1-a2-b1": {
    fr: { highlights: ["Préparation aux examens", "DELF A1 – A2 - B1"] },
    en: { highlights: ["Exam preparation", "DELF A1 – A2 - B1"] },
    es: { highlights: ["Preparación para los exámenes", "DELF A1 – A2 - B1"] },
  },
  "groupe-delf-b2-dalf-c1-c2": {
    fr: { highlights: ["Préparation aux examens", "DELF B2", "DALF C1 – C2", "TCF", "TEF"] },
    en: { highlights: ["Exam preparation", "DELF B2", "DALF C1 – C2", "TCF", "TEF"] },
    es: { highlights: ["Preparación para los exámenes", "DELF B2", "DALF C1 – C2", "TCF", "TEF"] },
  },
} as const;

type Currency = "INR" | "EUR";
type HomeOffer = {
  slug: string;
  category: "individual" | "group";
  name: string;
  highlights: string[];
  price_inr: number;
  price_eur: number;
};

const introStorageKey = "rendez-vous-intro-seen";
const introListeners = new Set<() => void>();

function subscribeToIntro(listener: () => void) {
  introListeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    introListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function hasSeenIntro() {
  try {
    return localStorage.getItem(introStorageKey) === "true";
  } catch {
    return false;
  }
}

function hasSeenIntroOnServer() {
  return false;
}

function rememberIntroSeen() {
  try {
    localStorage.setItem(introStorageKey, "true");
  } catch {}

  introListeners.forEach((listener) => listener());
}

function formatOfferPrice(offer: HomeOffer, currency: Currency, language: SiteLanguage) {
  const amount = currency === "INR" ? offer.price_inr : offer.price_eur;
  const locale = language === "fr" ? "fr-FR" : language === "en" ? "en-IN" : "es-ES";
  const formattedAmount = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
  const unit = language === "fr" ? " / heure" : language === "en" ? " / hour" : " / hora";

  return `${formattedAmount}${unit}`;
}

function emphasizeProjectName(text: string) {
  return text.split(/(rendez-vous)/gi).map((part, index) =>
    /^rendez-vous$/i.test(part) ? <strong key={index}>{part}</strong> : part,
  );
}

function renderTeacherBio(text: string, teacherName: string) {
  const phrasesToItalicize = [
    teacherName,
    "Université Paris V",
    "Université de Dijon",
    "Paris V University",
    "University of Dijon",
    "Universidad Paris V",
    "Universidad de Dijon",
  ].filter((phrase) => text.toLowerCase().includes(phrase.toLowerCase()));

  if (phrasesToItalicize.length === 0) return emphasizeProjectName(text);

  const escapeRegExp = (phrase: string) => phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const phrasePattern = new RegExp(`(${phrasesToItalicize.map(escapeRegExp).join("|")})`, "gi");

  return text.split(phrasePattern).map((part, index) =>
    phrasesToItalicize.some((phrase) => phrase.toLowerCase() === part.toLowerCase())
      ? <em key={index}>{part}</em>
      : emphasizeProjectName(part),
  );
}

export default function Home() {
  const lang: SiteLanguage = useSiteLanguage();
  const introSeen = useSyncExternalStore(subscribeToIntro, hasSeenIntro, hasSeenIntroOnServer);
  const introVisible = !introSeen;
  const [introLeaving, setIntroLeaving] = useState(false);
  const [currency, setCurrency] = useState<Currency>("INR");
  const [publishedOffers, setPublishedOffers] = useState<CourseOffer[] | null>(null);
  const t = content[lang];
  const homeOffers: HomeOffer[] = publishedOffers === null
    ? t.offerBlocks.flatMap((block) => block.items.map((offer) => {
      const price = offerPrices[offer.slug as keyof typeof offerPrices];
      const copy = offerCopy[offer.slug as keyof typeof offerCopy][lang];
      return {
        slug: offer.slug,
        category: offer.slug.startsWith("groupe-") ? "group" : "individual",
        name: offer.name,
        highlights: [...copy.highlights],
        price_inr: price.inr,
        price_eur: price.eur,
      };
    }))
    : publishedOffers.map((offer) => ({
      slug: offer.slug,
      category: offer.category,
      name: lang === "fr" ? offer.name_fr : lang === "en" ? offer.name_en || offer.name_fr : offer.name_es || offer.name_fr,
      highlights: lang === "fr"
        ? offer.requirements_fr
        : lang === "en"
          ? offer.requirements_en.length > 0 ? offer.requirements_en : offer.requirements_fr
          : offer.requirements_es.length > 0 ? offer.requirements_es : offer.requirements_fr,
      price_inr: offer.price_inr,
      price_eur: offer.price_eur,
    }));
  const orderedOfferBlocks = (["group", "individual"] as const).map((category) => ({
    title: t.offerBlocks.find((block) => block.items.some((offer) => offer.slug.startsWith(category === "group" ? "groupe-" : "individuel-")))?.title ?? category.toUpperCase(),
    items: homeOffers.filter((offer) => offer.category === category),
  })).filter((block) => block.items.length > 0)
    .map((block) => ({
      ...block,
      items: [...block.items].sort((first, second) => first.price_inr - second.price_inr),
    }))
    .sort((first, second) =>
      Math.min(...first.items.map((offer) => offer.price_inr))
      - Math.min(...second.items.map((offer) => offer.price_inr)),
    );

  useEffect(() => {
    let isActive = true;
    void fetch("/api/public/offers")
      .then((response) => response.ok ? response.json() as Promise<{ offers: CourseOffer[] }> : null)
      .then((result) => {
        if (isActive && result) setPublishedOffers(result.offers);
      })
      .catch(() => undefined);

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (!introVisible) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const leaveTimer = window.setTimeout(() => setIntroLeaving(true), 2600);
    const hideTimer = window.setTimeout(rememberIntroSeen, 3600);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(hideTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [introVisible]);

  return (
    <div className="site-shell min-h-screen bg-[linear-gradient(180deg,_#EAF3F8_0%,_#DDECF5_35%,_#C9DDEA_68%,_#B6CCE1_100%)] text-slate-800">
      {introVisible && (
        <div className={`brand-intro${introLeaving ? " brand-intro--leaving" : ""}`} aria-hidden="true">
          <div className="brand-intro-logo">
            <span className="brand-intro-name">Rendez-Vous</span>
            <div className="brand-intro-mark">
              <span className="brand-intro-r">R</span>
              <span className="brand-intro-v">V</span>
            </div>
          </div>
        </div>
      )}
      <div inert={introVisible} aria-hidden={introVisible}>
        <SiteHeader />
      </div>

      <main inert={introVisible} aria-hidden={introVisible}>
        <section className="mx-auto max-w-6xl px-6 pb-16 pt-8 lg:px-8 lg:pb-24">
          <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div className="text-center lg:text-left">
              <h1 className="mt-0 text-left text-3xl font-black tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                <span className="block text-red-600">Rendez-Vous</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600 lg:text-left" style={{ whiteSpace: "pre-line" }}>
                {emphasizeProjectName(t.subtitle)}
                {lang === "fr" && (
                  <>
                    <br />
                    Consultez les <Link href="#programs" className="font-bold text-red-600 underline decoration-red-300 underline-offset-4 hover:text-red-700">OFFRES</Link> pour en savoir plus.
                  </>
                )}
              </p>

              <div className="mt-8 flex flex-wrap justify-center gap-4 lg:justify-start">
                <button className="rounded-full bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-200 transition hover:bg-red-500">
                  {t.primaryCta}
                </button>
                <Link href="#presentation" className="rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100">
                  {t.secondaryCta}
                </Link>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {t.stats.map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="text-2xl font-bold text-slate-900">{stat.value}</div>
                    <div className="mt-1 text-sm text-slate-600">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-center lg:justify-end">
              <div className="flex min-h-[280px] w-full max-w-[380px] items-center justify-center">
                <div className="text-center">
                  <div className="mx-auto flex items-center justify-center">
                    <span className="flex h-24 w-24 items-center justify-center rounded-full bg-red-600 text-4xl font-black text-white shadow-lg shadow-red-200">R</span>
                    <span className="-ml-5 mt-8 flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#EAF3F8] bg-slate-900 text-3xl font-black text-white">V</span>
                  </div>
                  <p className="mt-6 text-4xl font-black tracking-tight text-slate-900">Rendez-Vous</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="presentation" className="bg-white py-20">
          <div className="mx-auto max-w-6xl px-6 lg:px-8">
            <section id="project">
              <div role="img" aria-label={t.videoPlaceholder} className="video-placeholder mx-auto flex aspect-video max-w-4xl flex-col items-center justify-center gap-4 rounded-2xl text-center text-white shadow-lg">
                <span aria-hidden="true" className="video-play-mark" />
                <span className="relative text-sm font-semibold uppercase tracking-[0.16em]">{t.videoPlaceholder}</span>
              </div>

              <div className="mt-6 grid items-center gap-8 border-t border-slate-200 pt-6 md:grid-cols-[1fr_0.72fr] md:gap-12">
                <div>
                  <h4 className="text-2xl font-bold text-slate-900">{t.teacherName}</h4>
                  <p className="mt-1 text-sm font-bold uppercase tracking-[0.14em] text-red-600">{t.teacherRole}</p>
                  <div className="mt-4 space-y-3 text-base leading-7 text-slate-600">
                    {t.teacherBio.map((paragraph) => (
                      <p key={paragraph}>{renderTeacherBio(paragraph, t.teacherName)}</p>
                    ))}
                  </div>
                </div>
                <div role="img" aria-label={t.photoPlaceholder} className="teacher-placeholder mx-auto flex aspect-[4/5] w-full max-w-xs flex-col items-center justify-center gap-5 overflow-hidden rounded-2xl text-center shadow-md">
                  <span aria-hidden="true" className="teacher-placeholder-avatar">RV</span>
                  <span className="text-sm font-semibold uppercase tracking-[0.14em]">{t.photoPlaceholder}</span>
                </div>
              </div>
            </section>

            <section id="method" className="mt-16 border-t border-slate-200 pt-12">
              <h3 className="text-2xl font-bold text-slate-900">{t.methodTitle}</h3>
              <div className="mx-auto mt-8 grid max-w-none gap-x-12 gap-y-2 text-left md:grid-cols-2">
                {t.methodParagraphs.map((paragraph) => (
                  <p key={paragraph} className="text-base leading-7 text-slate-600">{emphasizeProjectName(paragraph)}</p>
                ))}
                <p className="text-base leading-7 text-slate-600">
                  {t.methodOfferStart}
                  {t.methodOffer}
                  {t.methodOfferEnd}
                </p>
              </div>
            </section>
          </div>
        </section>

        <section id="programs" className="mx-auto max-w-6xl px-6 py-20 lg:px-8">
          <div className="flex flex-col items-center gap-8">
            <h2 className="text-center text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">{t.programsTitle}</h2>
            <div className="flex flex-wrap items-center justify-center gap-3" role="group" aria-label={lang === "fr" ? "Choisir la devise" : lang === "en" ? "Choose currency" : "Elegir moneda"}>
              <div className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1">
                <button
                  type="button"
                  aria-pressed={currency === "INR"}
                  aria-label={lang === "fr" ? "Afficher les prix en roupies indiennes" : lang === "en" ? "Show prices in Indian rupees" : "Mostrar precios en rupias indias"}
                  onClick={() => setCurrency("INR")}
                  className={`min-h-8 rounded-full px-2.5 text-xs font-semibold transition ${currency === "INR" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                >
                  ₹ INR
                </button>
                <button
                  type="button"
                  aria-pressed={currency === "EUR"}
                  aria-label={lang === "fr" ? "Afficher les prix en euros" : lang === "en" ? "Show prices in euros" : "Mostrar precios en euros"}
                  onClick={() => setCurrency("EUR")}
                  className={`min-h-8 rounded-full px-2.5 text-xs font-semibold transition ${currency === "EUR" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                >
                  € EUR
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 space-y-14">
            {orderedOfferBlocks.map((block) => (
              <section key={block.title} aria-label={block.title}>
                <div className="border-b border-slate-200 pb-4">
                  <h3 className="text-2xl font-black tracking-tight text-slate-900">{block.title}</h3>
                </div>
                <div className="mt-5">
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {block.items.map((offer) => (
                    <Link key={offer.slug} href={`/offres/${offer.slug}`} className="group flex min-h-[420px] flex-col rounded-lg border border-slate-200 bg-white px-6 py-7 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-red-600">
                        <h4 className="min-h-[4.5rem] text-center text-lg font-bold leading-6 text-slate-900">{offer.name}</h4>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600 marker:text-slate-500">
                          {offer.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                          <li className="pt-3 font-normal">{formatOfferPrice(offer, currency, lang)}</li>
                        </ul>
                        <span className="mt-auto inline-flex min-h-10 items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors group-hover:bg-red-600">
                          {t.offerLinkLabel}
                        </span>
                    </Link>
                  ))}
                  </div>
                </div>
              </section>
            ))}
          </div>

          <div className="mt-10 space-y-3 border-t border-slate-200 pt-6 text-center text-base leading-7 text-slate-700">
            <p>
              Vous n’êtes pas sûr de votre niveau (A1…B2 ?) ou vous hésitez entre plusieurs offres ?{" "}
              <Link href="/#faq-niveau-francais" className="font-bold text-red-600 underline decoration-red-300 underline-offset-4 hover:text-red-700">
                Cliquez ici
              </Link>
            </p>
            <p>
              Si vous avez une requête spéciale,{" "}
              <Link href="#contact" className="font-bold text-red-600 underline decoration-red-300 underline-offset-4 hover:text-red-700">
                contactez-nous
              </Link>
              !
            </p>
          </div>
        </section>

        <section id="faq" className="bg-white py-20">
          <div className="mx-auto max-w-4xl px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">{t.faqTitle}</h2>
            </div>

            <div className="mt-12 space-y-4">
              {t.faq.map((item) => (
                <details id={item.question === t.levelFaqTitle ? "faq-niveau-francais" : undefined} key={item.question} className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
                  <summary className="cursor-pointer font-semibold text-slate-900">{item.question}</summary>
                  <p className="mt-3 leading-7 text-slate-600">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="reviews" className="bg-slate-900 py-20 text-white">
          <div className="mx-auto max-w-6xl px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
                <h2 className="text-3xl font-black tracking-tight text-white sm:text-5xl">{t.testimonialsTitle}</h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {t.testimonials.map((quote) => (
                <blockquote key={quote} className="rounded-3xl border border-slate-700 bg-slate-800 p-6 text-base leading-7 text-slate-200">
                  “{quote}”
                </blockquote>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="mx-auto max-w-5xl px-6 py-20 text-center lg:px-8">
          <h2 className="mb-8 text-3xl font-black tracking-tight text-slate-900 sm:text-5xl">Contact</h2>
          <div className="rounded-[2rem] bg-gradient-to-r from-red-500 to-rose-600 p-[1px] shadow-[0_20px_60px_rgba(239,68,68,0.25)]">
            <div className="rounded-[calc(2rem-1px)] bg-white px-8 py-12">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{t.ctaTitle}</h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-slate-600">{t.ctaText}</p>
              <button className="mt-8 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
                {t.ctaButton}
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer inert={introVisible} aria-hidden={introVisible} className="border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-3 px-6 py-8 text-sm text-slate-500 sm:grid-cols-3 lg:px-8">
          <Link href="/admin" className="justify-self-start font-semibold transition hover:text-red-600">
            Admin
          </Link>
          <p>{emphasizeProjectName(t.footer)}</p>
          <a href="mailto:bonjour@rendez-vous.fr" className="justify-self-start transition hover:text-red-600 sm:justify-self-end">
            bonjour@rendez-vous.fr
          </a>
        </div>
      </footer>
    </div>
  );
}
