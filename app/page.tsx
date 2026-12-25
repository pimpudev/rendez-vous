"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import SiteHeader from "./site-header";
import OfferMedia from "./offer-media";
import HomeCourseFinder from "./home-course-finder";
import { setSiteCurrency, useSiteCurrency } from "./site-currency";
import { useSiteLanguage, type SiteLanguage } from "./site-language";
import type { CourseOffer } from "../lib/course-offers";
import type { HomeHeroMetadata } from "../lib/home-hero-media";

const content = {
  fr: {
    primaryCta: "Voir les cours",
    teacherName: "Benjamin Bruneau",
    teacherRole: "Professeur natif",
    teacherBio: [
      "Linguiste et pédagogue, Benjamin Bruneau a étudié la linguistique (Master 2 sciences du langage – Université Paris V) et la didactique du français langue étrangère (Master 2 Didactique du FLE – Université de Dijon).",
      "Depuis 2017, il a travaillé dans des Alliances françaises en France, en Inde et en Ukraine.",
      "Depuis 2026, il anime le podcast Voix-Liées.",
    ],
    videoPlaceholder: "Vidéo de présentation",
    photoPlaceholder: "Photo du professeur",
    methodTitle: "L’approche Rendez-Vous",
    methodParagraphs: [
      "Rendez-Vous met GRATUITEMENT à disposition de ses étudiants toutes les ressources nécessaires (pdf, audios, vidéos, manuels scolaires, films, etc).",
      "Les cours sont assurés via Zoom et les documents disponibles sur Drive.",
      "Afin de garantir un accompagnement personnalisé, les cours sont soit individuels, soit en petits groupes (jamais plus de 10 étudiants).",
      "Bien que Rendez-Vous privilégie la communication interactive et les documents authentiques dans une ambiance conviviale, nous ajustons notre méthode à chaque étudiant, chaque groupe et chaque objectif.",
      "La meilleure méthode qui existe...est celle qui marche.",
    ],
    methodOfferStart: "Selon votre objectif, votre disponibilité et votre budget, choisissez ",
    methodOffer: "le cours",
    methodOfferEnd: " qui vous correspond.",
    programsTitle: "Choisissez votre rendez-vous.",
    offerLinkLabel: "Voir le cours",
    offerBlocks: [
      {
        title: "INDIVIDUELLES",
        items: [
          { slug: "individuel-professionnel", name: "Sur Mesure", price: "3000 roupies = 30 euros / séance" },
          { slug: "individuel-delf-dalf", name: "Académique", price: "2500 roupies = 25 euros / séance" },
          { slug: "individuel-cours-libre", name: "C’est la vie", price: "2500 roupies = 25 euros / séance" },
          { slug: "individuel-conversation", name: "BlaBlaBla", price: "2000 roupies = 20 euros / séance" },
        ],
      },
      {
        title: "GROUPES",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Académique", price: "1000 roupies = 10 euros / séance" },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Académique Avancé", price: "1500 roupies = 15 euros / séance" },
          { slug: "groupe-cours-libre", name: "C’est la vie", price: "1000 roupies = 10 euros / séance" },
          { slug: "groupe-conversation", name: "BlaBlaBla", price: "500 roupies = 5 euros / séance" },
        ],
      },
    ],
    faqTitle: "FAQ",
    faq: [
      { question: "Je suis perdu : quel cours choisir ?", kind: "courseFinder", answer: "" },
      { question: "Combien coûte une séance ?", kind: "prices", answer: "" },
      { question: "Comment se forment les groupes ?", kind: "text", answer: "Un groupe réunit toujours des étudiants du même niveau : débutant complet, A1, A2, B1, B2, C1 ou C2. Jamais de groupe mélangé.\n\nQuand vous réservez, vous choisissez le niveau que vous voulez travailler. Si un groupe de ce niveau existe, vous le rejoignez. Sinon, vous indiquez vos disponibilités et nous le créons dès 3 ou 4 inscrits, selon le cours.\n\nVous ne payez rien à l’inscription : vous recevez la confirmation et la facture par mail." },
      { question: "Puis-je choisir mon professeur ?", kind: "text", answer: "Vous pouvez indiquer votre préférence dans la partie commentaires du formulaire de réservation. Nous essaierons autant que possible de vous satisfaire." },
    ],
    ctaTitle: "Prêt(e) à faire passer votre français au niveau supérieur ?",
    ctaText: "Rendez votre objectif accessible avec un accompagnement humain et personnalisé.",
    ctaButton: "Prendre rendez-vous",
  },
  en: {
    primaryCta: "Browse courses",
    teacherName: "Benjamin Bruneau",
    teacherRole: "Native French teacher",
    teacherBio: [
      "A linguist and educator, Benjamin Bruneau studied linguistics (Master 2 in Language Sciences – Paris V University) and French as a Foreign Language teaching (Master 2 in FFL Didactics – University of Dijon).",
      "Since 2017, he has worked with Alliance Française locations in France, India, and Ukraine.",
      "Since 2026, he hosts the Voix-Liées podcast.",
    ],
    videoPlaceholder: "Presentation video",
    photoPlaceholder: "Teacher photo",
    methodTitle: "The Rendez-Vous approach",
    methodParagraphs: [
      "Rendez-Vous provides students with all the resources they need (PDFs, audio, videos, textbooks, films, etc.).",
      "Lessons take place on Zoom, and materials are available on Drive.",
      "To ensure personalized support, groups never exceed 10 students.",
      "While Rendez-Vous favors interactive communication and authentic materials in a friendly atmosphere, we adapt our method to every student, group, and goal.",
      "The best method there is... is the one that works.",
    ],
    methodOfferStart: "Depending on your goals, availability, and budget, choose ",
    methodOffer: "the course",
    methodOfferEnd: " that suits you.",
    programsTitle: "Choose your rendez-vous.",
    offerLinkLabel: "View course",
    offerBlocks: [
      {
        title: "INDIVIDUAL",
        items: [
          { slug: "individuel-professionnel", name: "Tailor-made", price: "3,000 rupees = 30 euros / session" },
          { slug: "individuel-delf-dalf", name: "Academic", price: "2,500 rupees = 25 euros / session" },
          { slug: "individuel-cours-libre", name: "C’est la vie", price: "2,500 rupees = 25 euros / session" },
          { slug: "individuel-conversation", name: "BlaBlaBla", price: "2,000 rupees = 20 euros / session" },
        ],
      },
      {
        title: "GROUP",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Academic", price: "1,000 rupees = 10 euros / session" },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Advanced Academic", price: "1,500 rupees = 15 euros / session" },
          { slug: "groupe-cours-libre", name: "C’est la vie", price: "1,000 rupees = 10 euros / session" },
          { slug: "groupe-conversation", name: "BlaBlaBla", price: "500 rupees = 5 euros / session" },
        ],
      },
    ],
    faqTitle: "FAQ",
    faq: [
      { question: "I'm lost: which course should I choose?", kind: "courseFinder", answer: "" },
      { question: "Would you like to compare the prices of all offers?", kind: "prices", answer: "" },
      { question: "How are groups formed?", kind: "text", answer: "Groups always bring together students at the same level: complete beginner, A1, A2, B1, B2, C1 or C2. Levels are never mixed.\n\nWhen you book, you choose the level you want to work on. If a group at that level already exists, you join it. Otherwise, share your availability and we will form the group once 3 or 4 students have signed up, depending on the course.\n\nYou pay nothing when you sign up: you receive confirmation and the invoice by email." },
      { question: "Can I choose my teacher?", kind: "text", answer: "You can mention your preference in the comments section of the reservation form. We will do our best to accommodate it." },
    ],
    ctaTitle: "Ready to move your French to the next level?",
    ctaText: "Turn your goal into a clear plan with human, personalized support.",
    ctaButton: "Schedule a session",
  },
  es: {
    primaryCta: "Ver ofertas",
    teacherName: "Benjamin Bruneau",
    teacherRole: "Profesor nativo de francés",
    teacherBio: [
      "Lingüista y pedagogo, Benjamin Bruneau estudió lingüística (Máster 2 en Ciencias del Lenguaje – Universidad Paris V) y la enseñanza del francés como lengua extranjera (Máster 2 en Didáctica del FLE – Universidad de Dijon).",
      "Desde 2017, ha trabajado en sedes de la Alliance Française en Francia, India y Ucrania.",
      "Desde 2026, presenta el pódcast Voix-Liées.",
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
          { slug: "individuel-professionnel", name: "A medida", price: "3000 rupias = 30 euros / sesión" },
          { slug: "individuel-delf-dalf", name: "Académico", price: "2500 rupias = 25 euros / sesión" },
          { slug: "individuel-cours-libre", name: "C’est la vie", price: "2500 rupias = 25 euros / sesión" },
          { slug: "individuel-conversation", name: "BlaBlaBla", price: "2000 rupias = 20 euros / sesión" },
        ],
      },
      {
        title: "GRUPO",
        items: [
          { slug: "groupe-delf-a1-a2-b1", name: "Académico", price: "1000 rupias = 10 euros / sesión" },
          { slug: "groupe-delf-b2-dalf-c1-c2", name: "Académico avanzado", price: "1500 rupias = 15 euros / sesión" },
          { slug: "groupe-cours-libre", name: "C’est la vie", price: "1000 rupias = 10 euros / sesión" },
          { slug: "groupe-conversation", name: "BlaBlaBla", price: "500 rupias = 5 euros / sesión" },
        ],
      },
    ],
    faqTitle: "FAQ",
    faq: [
      { question: "Estoy perdido/a: ¿qué curso debería elegir?", kind: "text", answer: "" },
      { question: "¿Quieres comparar los precios de todas las ofertas?", kind: "prices", answer: "" },
      { question: "¿Cómo se forman los grupos?", kind: "text", answer: "Los grupos siempre reúnen a estudiantes del mismo nivel: principiante absoluto, A1, A2, B1, B2, C1 o C2. Nunca se mezclan niveles.\n\nAl reservar, eliges el nivel que quieres trabajar. Si ya existe un grupo de ese nivel, te unes a él. Si no, indicas tu disponibilidad y lo formaremos cuando se inscriban 3 o 4 personas, según el curso.\n\nNo pagas nada al inscribirte: recibirás la confirmación y la factura por correo electrónico." },
      { question: "¿Puedo elegir a mi profesor/a?", kind: "text", answer: "Puedes indicar tu preferencia en los comentarios del formulario de reserva. Haremos todo lo posible para tenerla en cuenta." },
    ],
    ctaTitle: "¿Listo para llevar tu francés al siguiente nivel?",
    ctaText: "Haz que tu objetivo sea alcanzable con un acompañamiento humano y personalizado.",
    ctaButton: "Pedir una cita",
  },
} as const;

const homepageDetails = {
  fr: {
    header: {
      courses: "Les cours", approach: "L’approche", team: "L’équipe",
    },
    heroTitle: "Rendez-vous",
    photoPlaceholder: "Photo",
    groupMeta: "En groupe · de 4 à 10 étudiants · 1 h 15",
    individualMeta: "En individuel · en tête-à-tête · 1 h",
    groupNote: "Un groupe = un niveau. Vous apprenez avec des étudiants de votre niveau, jamais dans un groupe mélangé. Vous ne payez rien avant l’ouverture de votre groupe.",
    approachTitle: "Dans la nature, rien n’existe seul.",
    approachDescription: "Bien sûr, Rendez-Vous est une école de français. Mais c'est aussi un lieu de rencontre de différentes langues, cultures, horizons.",
    teamTitle: "L’équipe",
    teamSummary: "En commun : l’Amour de la langue française, la vocation d’enseigner, minimum dix ans d’expérience.",
    faqTitle: "Avant votre premier rendez-vous",
    contactTitle: "Parlons ensemble.",
  },
  en: {
    header: {
      courses: "Courses", approach: "Our approach", team: "The team",
    },
    heroTitle: "Rendez-vous",
    photoPlaceholder: "Photo",
    groupMeta: "Group · 4 to 10 students · 1 hour 15",
    individualMeta: "Individual · one-to-one · 1 hour",
    groupNote: "One group = one level. You learn with students at your level, never in a mixed-level group. You pay nothing until your group opens.",
    approachTitle: "In nature, nothing exists alone.",
    approachDescription: "Of course, Rendez-Vous is a French school. But it is also a meeting place for different languages, cultures and horizons.",
    teamTitle: "The team",
    teamSummary: "What we share: a love of the French language, a vocation for teaching, and at least ten years of experience.",
    faqTitle: "Before your first session.",
    contactTitle: "Let’s talk.",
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

type FaqPriceRow = {
  nameFr: string;
  nameEn: string;
  levelFr: string;
  levelEn: string;
  group: number | null;
  individual: number;
};

const faqPriceRows: FaqPriceRow[] = [
  {
    nameFr: "BlaBlaBla", nameEn: "BlaBlaBla", levelFr: "B1 à C2", levelEn: "B1 to C2",
    group: 500,
    individual: 2000,
  },
  {
    nameFr: "Chapitre", nameEn: "Chapter", levelFr: "Débutant / Intermédiaire · A1 · A2 · B1", levelEn: "Beginner / Intermediate · A1 · A2 · B1",
    group: 550,
    individual: 2100,
  },
  {
    nameFr: "Chapitre", nameEn: "Chapter", levelFr: "Avancé · B2 · C1 · C2", levelEn: "Advanced · B2 · C1 · C2",
    group: 800,
    individual: 2300,
  },
  {
    nameFr: "Académique", nameEn: "Academic", levelFr: "Débutant / Intermédiaire · A1 · A2 · B1", levelEn: "Beginner / Intermediate · A1 · A2 · B1",
    group: 600,
    individual: 2100,
  },
  {
    nameFr: "Académique", nameEn: "Academic", levelFr: "Avancé · B2 · C1 · C2", levelEn: "Advanced · B2 · C1 · C2",
    group: 1000,
    individual: 2500,
  },
  {
    nameFr: "Sur Mesure", nameEn: "Tailor-made", levelFr: "Selon votre objectif", levelEn: "Based on your goals",
    group: null,
    individual: 3000,
  },
];

const faqPriceCopy: Record<SiteLanguage, { course: string; group: string; individual: string; note: string; currency: string; inr: string; eur: string }> = {
  fr: { course: "Cours", group: "En groupe", individual: "En individuel", note: "Prix par étudiant et par séance. En groupe : 1 h 15, 8 personnes maximum, 4 séances minimum. En individuel : 1 h, dès une séance.", currency: "Devise", inr: "₹ INR", eur: "€ EUR" },
  en: { course: "Course", group: "Group", individual: "Individual", note: "Price per student per session. Groups: 1 hr 15 min, up to 8 people, 4 sessions minimum. Individual: 1 hour, from one session.", currency: "Currency", inr: "₹ INR", eur: "€ EUR" },
};

type HomeOffer = {
  slug: string;
  category: CourseOffer["category"];
  name: string;
  highlights: string[];
  price_inr: number;
  price_eur: number;
  image_mime_type: string | null;
  updated_at: string;
};

export default function Home() {
  const lang: SiteLanguage = useSiteLanguage();
  const currency = useSiteCurrency();
  const home = homepageDetails[lang];
  const [introVisible, setIntroVisible] = useState(true);
  const [introLeaving, setIntroLeaving] = useState(false);
  const [publishedOffers, setPublishedOffers] = useState<CourseOffer[] | null>(null);
  const [heroMedia, setHeroMedia] = useState<HomeHeroMetadata | null>(null);
  const [heroVideoPlaying, setHeroVideoPlaying] = useState(false);
  const [heroVideoError, setHeroVideoError] = useState(false);
  const heroVideoRef = useRef<HTMLVideoElement>(null);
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
        image_mime_type: null,
        updated_at: "",
      };
    }))
    : publishedOffers.map((offer) => ({
      slug: offer.slug,
      category: offer.category,
      name: lang === "fr" ? offer.name_fr : offer.name_en || offer.name_fr,
      highlights: lang === "fr"
        ? offer.detail_points_fr
        : offer.detail_points_en.length > 0 ? offer.detail_points_en : offer.detail_points_fr,
      price_inr: offer.price_inr,
      price_eur: offer.price_eur,
      image_mime_type: offer.image_mime_type,
      updated_at: offer.updated_at,
    }));
  const orderedOffers = homeOffers;
  const faqPriceLocale = lang === "fr" ? "fr-FR" : "en-IN";
  const faqPriceFormatter = new Intl.NumberFormat(faqPriceLocale, {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "INR" ? 0 : 2,
  });
  const faqDisplayRows = faqPriceRows.map((row) => ({
    name: lang === "fr" ? row.nameFr : row.nameEn,
    level: lang === "fr" ? row.levelFr : row.levelEn,
    group: row.group === null ? null : currency === "INR" ? row.group : row.group / 100,
    individual: currency === "INR" ? row.individual : row.individual / 100,
  }));
  const teamCards = [
    { id: "vaishakee", name: "Vaishakhee Jariwala", image: "/teachers/vaishakee-portrait.jpg" },
    { id: "soma", name: "Soma Sundaram", image: "/teachers/soma-portrait.jpg" },
    { id: "benjamin", name: "Benjamin Bruneau", image: "/teachers/benjamin-portrait.jpg" },
  ];

  useEffect(() => {
    const controller = new AbortController();
    async function loadHeroMedia() {
      try {
        const response = await fetch("/api/public/home-hero-image?metadata=1", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result: HomeHeroMetadata = await response.json();
        if (!controller.signal.aborted) setHeroMedia(result);
      } catch (error) {
        if (!controller.signal.aborted) console.error("Impossible de charger le média d’accueil :", error);
      }
    }
    void loadHeroMedia();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let active = true;
    void video.play().catch((error: unknown) => {
      if (active) {
        console.error("Impossible de lire la vidéo d’accueil :", error);
        setHeroVideoError(true);
      }
    });
    return () => { active = false; video.pause(); };
  }, [heroMedia]);

  useEffect(() => {
    let isActive = true;
    void fetch("/api/public/offers")
      .then((response) => response.ok ? response.json() as Promise<{ offers: CourseOffer[] | null }> : null)
      .then((result) => {
        if (isActive && result && result.offers !== null) setPublishedOffers(result.offers);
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
    const leaveTimer = window.setTimeout(() => setIntroLeaving(true), 1200);
    const hideTimer = window.setTimeout(() => setIntroVisible(false), 1900);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(hideTimer);
      document.body.style.overflow = previousOverflow;
    };
  }, [introVisible]);

  return (
    <div className="site-shell min-h-screen bg-[#FAF8F4] text-[#16203F]">
      {introVisible && (
        <div className={`brand-intro${introLeaving ? " brand-intro--leaving" : ""}`} aria-hidden="true">
          <div className="brand-intro-logo">
            <Image src="/logo-rv.png" alt="" width={96} height={87} className="brand-intro-mark" priority />
          </div>
        </div>
      )}
      <div inert={introVisible} aria-hidden={introVisible}>
        <SiteHeader
          homepage
          homepageText={home.header}
          homepageLinks={{ courses: "/offres", approach: "/approche", team: "/equipe" }}
        />
      </div>

      <main inert={introVisible} aria-hidden={introVisible}>
        <h1 className="sr-only">{home.heroTitle}</h1>
        <section className="relative min-h-[22rem] overflow-hidden bg-[#1C2C6B]">
          {heroMedia?.version && heroMedia.mediaType?.startsWith("video/") ? (
            <>
              <video
                ref={heroVideoRef}
                src={`/api/public/home-hero-image?version=${encodeURIComponent(heroMedia.version)}`}
                aria-hidden="true"
                muted
                loop
                playsInline
                className="absolute inset-0 h-full w-full object-fill"
                onPlay={() => { setHeroVideoPlaying(true); setHeroVideoError(false); }}
                onPause={() => setHeroVideoPlaying(false)}
                onError={() => setHeroVideoError(true)}
              />
              <button
                type="button"
                className="absolute bottom-4 right-4 min-h-11 bg-[#16203F] px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B45A]"
                aria-label={heroVideoPlaying ? (lang === "fr" ? "Mettre la vidéo en pause" : "Pause video") : (lang === "fr" ? "Lire la vidéo" : "Play video")}
                onClick={() => {
                  const video = heroVideoRef.current;
                  if (!video) return;
                  if (!video.paused) video.pause();
                  else void video.play().catch((error: unknown) => {
                    console.error("Impossible de lire la vidéo d’accueil :", error);
                    setHeroVideoError(true);
                  });
                }}
              >
                {heroVideoPlaying ? "Pause" : lang === "fr" ? "Lire" : "Play"}
              </button>
              {heroVideoError && <p role="alert" className="absolute bottom-4 left-4 bg-[#16203F] px-3 py-2 text-sm text-white">{lang === "fr" ? "Impossible de lire la vidéo." : "Unable to play the video."}</p>}
            </>
          ) : (
            <div
              aria-hidden="true"
              className="home-hero-photo absolute inset-0"
              style={heroMedia?.version ? {
                backgroundImage: `url("/api/public/home-hero-image?version=${encodeURIComponent(heroMedia.version)}")`,
                backgroundPosition: "center",
                backgroundSize: "100% 100%",
              } : undefined}
            />
          )}
        </section>

        <section id="programs" className="mx-auto max-w-[1440px] px-6 py-20 lg:px-8">
          <h2 className="text-3xl font-light tracking-tight text-[#16203F] sm:text-4xl">{t.programsTitle}</h2>
          <div className="mt-10 grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
                  {orderedOffers.map((offer, index) => (
                    <article key={offer.slug} className="group min-w-0">
                      {offer.image_mime_type ? (
                        <OfferMedia
                          src={`/api/public/offers/${encodeURIComponent(offer.slug)}/image?version=${encodeURIComponent(offer.updated_at)}`}
                          alt={`${home.photoPlaceholder} · ${offer.name}`}
                          imageType={offer.image_mime_type}
                          fit="contain"
                          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                          href={`/offres/${offer.slug}`}
                          className={`aspect-[4/3] w-full ${index % 2 ? "home-photo-placeholder--blue" : "home-photo-placeholder--sand"}`}
                        />
                      ) : (
                        <div role="img" aria-label={`${home.photoPlaceholder} · ${offer.name}`} className={`home-photo-placeholder flex aspect-[4/3] items-center justify-center text-sm text-[#6A6F80] ${index % 2 ? "home-photo-placeholder--blue" : "home-photo-placeholder--sand"}`}>
                          {home.photoPlaceholder}
                        </div>
                      )}
                      <details className="group mt-2 border-y border-[#D6CFC2]">
                        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-[#16203F] marker:hidden [&::-webkit-details-marker]:hidden">
                          {lang === "fr" ? "Contenu du cours" : "Course content"}
                          <span aria-hidden="true" className="text-xl font-light transition-transform group-open:rotate-45">+</span>
                        </summary>
                        <ul className="space-y-1 pb-3 text-sm leading-5 text-[#6A6F80]">
                          {offer.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                        </ul>
                      </details>
                    </article>
                  ))}
          </div>
        </section>

        <section aria-label={lang === "fr" ? "L’approche et l’équipe" : "The approach and team"} className="bg-white px-4 py-14 sm:px-8 lg:py-20">
          <div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-2 lg:gap-0">
            <section id="method" className="lg:pr-10">
              <h2 className="mt-2 text-3xl font-light text-[#16203F] sm:text-4xl">{lang === "fr" ? "L’approche" : "The approach"}</h2>
              <blockquote className="mt-2 text-base leading-6 text-[#555A6B]">« {home.approachTitle} »</blockquote>
              <cite className="mt-1 block text-xs not-italic text-[#6A6F80]">Rachel Carson</cite>
              <label className="approach-mini-game tri">
                <input type="checkbox" aria-label={lang === "fr" ? "Fusionner les trois mots" : "Combine the three words"} />
                <span className="approach-mini-game-mix">
                  <span className="approach-mini-game-word approach-mini-game-word--english">
                    <span className="approach-mini-game-letters" lang="en"><b>t</b><i>h</i><b>r</b><i>ee</i></span>
                    <small>anglais</small>
                  </span>
                  <span className="approach-mini-game-word approach-mini-game-word--french">
                    <span className="approach-mini-game-letters" lang="fr"><b>tr</b><i>ois</i></span>
                    <small>français</small>
                  </span>
                  <span className="approach-mini-game-word approach-mini-game-word--lithuanian">
                    <span className="approach-mini-game-letters" lang="lt"><b>tr</b><i>ys</i></span>
                    <small>lituanien</small>
                  </span>
                  <span className="approach-mini-game-result"><span className="approach-mini-game-gold">1</span> même racine</span>
                </span>
                <span className="approach-mini-game-question">
                  {lang === "fr" ? "Pourquoi ces " : "Why do these "}
                  <span className="approach-mini-game-gold">3</span>
                  <span className="approach-mini-game-button">{lang === "fr" ? "se ressemblent" : "look alike"}</span>?
                </span>
              </label>
              <p className="mt-4 text-sm leading-6 text-[#555A6B]">{home.approachDescription}</p>
              <Link href="/approche" className="homepage-underlined-link mx-auto mt-3 block w-fit text-center text-sm font-bold text-[#16203F] hover:text-[#2C3E86]">{lang === "fr" ? "Découvrir l’approche" : "Discover the approach"}</Link>
            </section>

            <section id="team" className="border-t border-[#D6CFC2] pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <h2 className="mt-2 text-3xl font-light text-[#16203F] sm:text-4xl">{home.teamTitle}</h2>
              <p className="mt-2 text-base leading-6 text-[#555A6B]">{home.teamSummary}</p>
              <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-5">
                {teamCards.map((person) => (
                  <Link key={person.id} href={`/equipe#${person.id}`} className="group min-w-0 text-center">
                    <span className="relative mx-auto block aspect-square w-full max-w-36 overflow-hidden rounded-full bg-[#DCDFE8] ring-2 ring-[#B8892A]">
                      <Image src={person.image} alt={person.name} fill sizes="(max-width: 640px) 28vw, 144px" className="object-cover transition-transform duration-300 group-hover:scale-105" />
                    </span>
                    <span className="mt-3 block text-xs font-semibold text-[#16203F] sm:text-sm">{person.name}</span>
                  </Link>
                ))}
              </div>
              <Link href="/equipe" className="homepage-underlined-link mx-auto mt-6 block w-fit text-center text-sm font-bold text-[#16203F] hover:text-[#2C3E86]">{lang === "fr" ? "Rencontrer l’équipe" : "Meet the team"}</Link>
            </section>
          </div>
        </section>

        <section id="faq" className="px-4 py-16 sm:px-8 lg:py-20">
          <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[0.7fr_1.3fr]">
            <div>
              <h2 className="mt-2 text-3xl font-light leading-tight text-[#16203F] sm:text-4xl">{home.faqTitle}</h2>
            </div>
            <div className="border-t border-[#6A6F80]">
              {t.faq.map((item) => (
                <details key={item.question} className="border-b border-[#E4E0D8] py-4">
                  <summary className="cursor-pointer list-none text-sm font-medium text-[#16203F] marker:hidden">{item.question}<span aria-hidden="true" className="faq-toggle-icon float-right">+</span></summary>
                  {item.kind === "courseFinder" && <HomeCourseFinder offers={publishedOffers} />}
                  {item.kind === "prices" && (
                    <div className="mt-3 overflow-x-auto text-[#16203F]">
                      <div className="mb-3 flex justify-end">
                        <div className="inline-flex border border-[#D6CFC2] bg-white p-1" role="group" aria-label={faqPriceCopy[lang].currency}>
                          <button type="button" aria-pressed={currency === "INR"} aria-label={faqPriceCopy[lang].inr} onClick={() => setSiteCurrency("INR")} className={`min-h-6 px-2 text-[10px] font-semibold transition ${currency === "INR" ? "bg-[#F1EEE7] text-[#1C2C6B]" : "text-[#747C90] hover:bg-[#F7F5F0]"}`}>{faqPriceCopy[lang].inr}</button>
                          <button type="button" aria-pressed={currency === "EUR"} aria-label={faqPriceCopy[lang].eur} onClick={() => setSiteCurrency("EUR")} className={`min-h-6 px-2 text-[10px] font-semibold transition ${currency === "EUR" ? "bg-[#F1EEE7] text-[#1C2C6B]" : "text-[#747C90] hover:bg-[#F7F5F0]"}`}>{faqPriceCopy[lang].eur}</button>
                        </div>
                      </div>
                      <table className="w-full table-fixed border-collapse text-left text-xs leading-5 sm:text-sm" aria-label={faqPriceCopy[lang].course}>
                        <thead>
                          <tr className="border-b border-[#D6CFC2]">
                            <th scope="col" className="w-[56%] py-2 pr-2 font-semibold">{faqPriceCopy[lang].course}</th>
                            <th scope="col" className="w-[22%] px-1 py-2 text-right font-semibold">{faqPriceCopy[lang].group}</th>
                            <th scope="col" className="w-[22%] py-2 pl-1 text-right font-semibold">{faqPriceCopy[lang].individual}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {faqDisplayRows.map((row) => (
                            <tr key={`${row.name}-${row.level}`} className="border-b border-[#D6CFC2] last:border-b-0">
                              <td className="py-2.5 pr-2 align-top">
                                <span className="block font-medium">{row.name}</span>
                                <span className="block text-[#555A6B]">{row.level}</span>
                              </td>
                              <td className="whitespace-nowrap px-1 py-2.5 text-right align-top">{row.group === null ? "–" : faqPriceFormatter.format(row.group)}</td>
                              <td className="whitespace-nowrap py-2.5 pl-1 text-right align-top">{faqPriceFormatter.format(row.individual)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p className="mt-3 text-xs leading-5 text-[#6A6F80]">{faqPriceCopy[lang].note}</p>
                    </div>
                  )}
                  {item.answer && (
                    <div className="mt-3 max-w-3xl space-y-3 text-sm leading-6 text-[#6A6F80]">
                      {item.answer.split("\n\n").map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                    </div>
                  )}
                </details>
              ))}
            </div>
          </div>
        </section>
        <section id="contact" className="bg-[#1C2C6B] px-4 py-16 text-center text-white sm:px-8 lg:py-20">
          <h2 className="text-4xl font-light sm:text-5xl">{home.contactTitle}</h2>
          <Link href="/offres" className="mt-6 inline-flex min-h-11 items-center justify-center border border-[#D9B45A] px-5 py-3 text-sm font-medium text-[#F2D58B] transition-colors hover:bg-[#2C3E86] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B45A]">
            {t.primaryCta}
          </Link>
        </section>
      </main>
    </div>
  );
}
