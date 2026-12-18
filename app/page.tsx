"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import SiteHeader from "./site-header";
import OfferMedia from "./offer-media";
import { useSiteLanguage, type SiteLanguage } from "./site-language";
import type { CourseOffer } from "../lib/course-offers";

const content = {
  fr: {
    subtitle: "Cours en ligne ou en personne, en groupe ou en individuel.",
    primaryCta: "Voir les cours",
    heroTitle: "Un rendez-vous\nà la fois.",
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
  },
  en: {
    subtitle:
      "Online or in-person French courses, in groups or one-to-one.",
    primaryCta: "Browse courses",
    heroTitle: "One rendez-vous\nat a time.",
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
  },
  es: {
    subtitle:
      "Cursos de francés en línea individuales o grupales para adultos, estudiantes y profesionales.\nPara descubrir o perfeccionar el francés, elige Rendez-Vous, la plataforma en línea que se adapta a tus necesidades.",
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
  },
} as const;

const homepageDetails = {
  fr: {
    header: {
      topline: "En ligne, ou en personne sur demande · groupes de 4 à 10 ou en individuel · séances de 1 h 15 ou 1 h",
      courses: "Les cours", approach: "L’approche", team: "L’équipe",
    },
    heroEyebrow: "COURS DE FRANÇAIS",
    heroTitle: "Un rendez-vous à la fois.",
    heroQuestion: "Et si je fais une faute ?",
    heroPhoto: "Photo pleine largeur · une étudiante en cours, lumière naturelle",
    groupMeta: "En groupe · de 4 à 10 étudiants · 1 h 15",
    individualMeta: "En individuel · en tête-à-tête · 1 h",
    groupNote: "Un groupe = un niveau. Vous apprenez avec des étudiants de votre niveau, jamais dans un groupe mélangé. Vous ne payez rien avant l’ouverture de votre groupe.",
    hesitationEyebrow: "VOUS HÉSITEZ ?",
    hesitationTitle: "Vous vous reconnaissez ?",
    recognitions: [
      { quote: "Je comprends tout… mais je n’ose pas parler.", course: "BlaBlaBla", detail: "Pour prendre la parole, enfin.", slug: "individuel-conversation" },
      { quote: "Le DELF, c’est dans trois mois !", course: "Académique", detail: "Pour préparer l’examen sereinement.", slug: "individuel-delf-dalf" },
      { quote: "Je veux comprendre les infos, les films, les gens.", course: "C’est la vie", detail: "Pour le français de tous les jours.", slug: "individuel-cours-libre" },
      { quote: "J’ai un projet bien précis : un poste, un pays, un dossier…", course: "Sur Mesure", detail: "Pour un parcours créé pour vous.", slug: "individuel-professionnel" },
    ],
    approachEyebrow: "L’APPROCHE RENDEZ-VOUS",
    approachTitle: "Ce que tous nos cours partagent.",
    approachFeatures: [
      { title: "En direct, jamais enregistré", text: "En ligne sur Zoom ou en personne : un vrai professeur, face à vous." },
      { title: "Le français de la vraie vie", text: "Conversation et documents authentiques : films, articles, audio." },
      { title: "Dix étudiants au plus", text: "Assez pour échanger, assez peu pour que chacun parle." },
      { title: "Des ressources offertes", text: "PDF, audio, vidéos et manuels vous attendent sur Drive." },
    ],
    steps: ["Choisissez votre cours", "Créez votre compte", "Réservez votre premier rendez-vous"],
    teamEyebrow: "L’ÉQUIPE",
    teamTitle: "Ceux qui vous attendent.",
    pendingTeacher: "Présentation à venir",
    pendingRole: "Professeur·e",
    photoPlaceholder: "Photo",
    testimonialsEyebrow: "AVANT, APRÈS",
    testimonialsTitle: "Ils se sont reconnus.",
    faqEyebrow: "QUESTIONS",
    faqTitle: "Avant votre premier rendez-vous.",
    contactTitle: "Parlons ensemble.",
  },
  en: {
    header: {
      topline: "Online or in person on request · groups of 4 to 10 or individual · 1-hour or 1-hour-15 sessions",
      courses: "Courses", approach: "Our approach", team: "The team",
    },
    heroEyebrow: "FRENCH COURSES",
    heroTitle: "One rendez-vous at a time.",
    heroQuestion: "What if I make a mistake?",
    heroPhoto: "Full-width photo · a student in class, natural light",
    groupMeta: "Group · 4 to 10 students · 1 hour 15",
    individualMeta: "Individual · one-to-one · 1 hour",
    groupNote: "One group = one level. You learn with students at your level, never in a mixed-level group. You pay nothing until your group opens.",
    hesitationEyebrow: "NOT SURE?",
    hesitationTitle: "Does this sound like you?",
    recognitions: [
      { quote: "I understand everything… but I don’t dare speak.", course: "BlaBlaBla", detail: "Finally feel confident speaking.", slug: "individuel-conversation" },
      { quote: "My DELF exam is in three months!", course: "Academic", detail: "Prepare for your exam with confidence.", slug: "individuel-delf-dalf" },
      { quote: "I want to understand the news, films, people.", course: "C’est la vie", detail: "For everyday French.", slug: "individuel-cours-libre" },
      { quote: "I have a specific goal: a job, a country, an application…", course: "Tailor-made", detail: "A course designed around your goal.", slug: "individuel-professionnel" },
    ],
    approachEyebrow: "THE RENDEZ-VOUS APPROACH",
    approachTitle: "What all our courses share.",
    approachFeatures: [
      { title: "Live, never recorded", text: "Online on Zoom or in person: a real teacher, there with you." },
      { title: "Real-life French", text: "Conversation and authentic materials: films, articles, audio." },
      { title: "No more than ten students", text: "Enough people to exchange, small enough for everyone to speak." },
      { title: "Free learning resources", text: "PDFs, audio, videos and textbooks are available on Drive." },
    ],
    steps: ["Choose your course", "Create your account", "Book your first session"],
    teamEyebrow: "THE TEAM",
    teamTitle: "Meet your teachers.",
    pendingTeacher: "Profile coming soon",
    pendingRole: "Teacher",
    photoPlaceholder: "Photo",
    testimonialsEyebrow: "BEFORE, AFTER",
    testimonialsTitle: "They found their voice.",
    faqEyebrow: "QUESTIONS",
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

type HomeOffer = {
  slug: string;
  category: "individual" | "group";
  name: string;
  highlights: string[];
  price_inr: number;
  price_eur: number;
  image_mime_type: string | null;
  updated_at: string;
};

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
  const home = homepageDetails[lang];
  const [introVisible, setIntroVisible] = useState(true);
  const [introLeaving, setIntroLeaving] = useState(false);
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
        image_mime_type: null,
        updated_at: "",
      };
    }))
    : publishedOffers.map((offer) => ({
      slug: offer.slug,
      category: offer.category,
      name: lang === "fr" ? offer.name_fr : offer.name_en || offer.name_fr,
      highlights: lang === "fr"
        ? offer.requirements_fr
        : offer.requirements_en.length > 0 ? offer.requirements_en : offer.requirements_fr,
      price_inr: offer.price_inr,
      price_eur: offer.price_eur,
      image_mime_type: offer.image_mime_type,
      updated_at: offer.updated_at,
    }));
  const orderedOfferBlocks = (["group", "individual"] as const).map((category) => ({
    category,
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
  const teamCards = [
    { name: t.teacherName, role: t.teacherRole, description: t.teacherBio[0] },
    { name: home.pendingTeacher, role: home.pendingRole, description: "" },
    { name: home.pendingTeacher, role: home.pendingRole, description: "" },
  ];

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
        <section className="relative isolate min-h-[22rem] overflow-hidden bg-[#1C2C6B] text-white">
          <div role="img" aria-label={home.heroPhoto} className="home-hero-photo absolute inset-0" />
          <p className="absolute inset-x-4 top-3 z-10 text-center text-xs text-white/65">{home.heroPhoto}</p>
          <p className="home-bubble absolute right-4 top-12 z-10 max-w-[12rem] rounded-full bg-white px-4 py-2 text-center text-lg leading-6 text-[#16203F] shadow-sm sm:right-8 sm:top-14 sm:max-w-[13rem] sm:px-5 sm:py-3 sm:text-xl">
            {home.heroQuestion}
          </p>
          <div className="relative mx-auto flex min-h-[22rem] max-w-[1440px] items-center px-4 pb-10 pt-24 sm:px-8 sm:pt-28">
              <div className="max-w-3xl pr-0 sm:pr-36">
                <p className="text-xs font-semibold tracking-[0.16em] text-white/75">{home.heroEyebrow}</p>
                <h1 className="mt-4 max-w-xl whitespace-pre-line text-4xl font-light leading-[0.98] text-white sm:text-6xl">{t.heroTitle}</h1>
                <p className="mt-5 max-w-lg text-base leading-7 text-white/85">{t.subtitle}</p>
                <Link href="#programs" className="mt-7 inline-flex min-h-11 items-center justify-center bg-[#D9A93A] px-6 py-3 text-sm font-semibold text-[#16204A] transition-colors hover:bg-[#B8892A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D9B45A]">
                  {t.primaryCta}
                </Link>
              </div>
          </div>
        </section>

        <section id="programs" className="mx-auto max-w-6xl px-6 py-20 lg:px-8">
          <h2 className="text-3xl font-light tracking-tight text-[#16203F] sm:text-4xl">{t.programsTitle}</h2>
          <div className="mt-10 space-y-12">
            {orderedOfferBlocks.map((block) => (
              <section key={block.category} aria-label={block.title}>
                <div className="border-b border-[#D6CFC2] pb-3">
                  <h3 className="text-lg font-semibold text-[#16203F]">{block.category === "group" ? home.groupMeta : home.individualMeta}</h3>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
                  {block.items.map((offer, index) => (
                    <article key={offer.slug} className="group min-w-0">
                      {offer.image_mime_type ? (
                        <OfferMedia
                          src={`/api/public/offers/${encodeURIComponent(offer.slug)}/image?version=${encodeURIComponent(offer.updated_at)}`}
                          alt={`${home.photoPlaceholder} · ${offer.name}`}
                          imageType={offer.image_mime_type}
                          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                          href={`/offres/${offer.slug}`}
                          className={`aspect-[4/3] w-full ${index % 2 ? "home-photo-placeholder--blue" : "home-photo-placeholder--sand"}`}
                        />
                      ) : (
                        <div role="img" aria-label={`${home.photoPlaceholder} · ${offer.name}`} className={`home-photo-placeholder flex aspect-[4/3] items-center justify-center text-sm text-[#6A6F80] ${index % 2 ? "home-photo-placeholder--blue" : "home-photo-placeholder--sand"}`}>
                          {home.photoPlaceholder}
                        </div>
                      )}
                      <Link href={`/offres/${offer.slug}`} className="mt-3 inline-block text-sm font-semibold text-[#16203F] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8892A]">
                        <h4>{offer.name}</h4>
                      </Link>
                      <details className="group mt-2 border-y border-[#D6CFC2]">
                        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-[#16203F] marker:hidden [&::-webkit-details-marker]:hidden">
                          {lang === "fr" ? "Contenu du cours" : "Course content"}
                          <span aria-hidden="true" className="text-xl font-light transition-transform group-open:rotate-45">+</span>
                        </summary>
                        <ul className="space-y-1 pb-3 text-sm leading-5 text-[#6A6F80]">
                          {offer.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
                        </ul>
                      </details>
                      <Link href={`/offres/${offer.slug}`} className="mt-2 inline-block text-xs font-semibold text-[#16203F] underline underline-offset-4 group-hover:text-[#2C3E86] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8892A]">{t.offerLinkLabel}</Link>
                    </article>
                  ))}
                </div>
                {block.category === "group" && <p className="mt-5 border-t border-[#D6CFC2] pt-4 text-sm leading-6 text-[#555A6B]">{home.groupNote}</p>}
              </section>
            ))}
          </div>
        </section>

        <section className="bg-[#ECE7DD] px-4 py-14 sm:px-8 lg:py-20">
          <div className="mx-auto max-w-[1440px]">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#555A6B]">{home.hesitationEyebrow}</p>
            <h2 className="mt-2 text-3xl font-light text-[#16203F] sm:text-4xl">{home.hesitationTitle}</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {home.recognitions.map((item) => (
                <Link key={item.slug} href={`/offres/${item.slug}`} className="group min-w-0">
                  <p className="home-bubble relative min-h-20 rounded-full bg-white px-5 py-4 text-center text-lg leading-6 text-[#16203F]">{item.quote}</p>
                  <div className="mt-5 border-t border-[#D6CFC2] pt-3">
                    <p className="text-sm font-semibold text-[#16203F]">{item.course} <span aria-hidden="true">→</span></p>
                    <p className="mt-1 text-xs leading-5 text-[#6A6F80]">{item.detail}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="method" className="px-4 py-16 sm:px-8 lg:py-20">
          <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-[#6A6F80]">{home.approachEyebrow}</p>
              <h2 className="mt-2 max-w-md text-3xl font-light leading-tight text-[#16203F] sm:text-4xl">{home.approachTitle}</h2>
              <Link href="#how-it-works" className="mt-4 inline-block text-sm font-medium text-[#16203F] underline underline-offset-4 hover:text-[#2C3E86]">{lang === "fr" ? "En savoir plus" : "Learn more"}</Link>
            </div>
            <div className="grid divide-y divide-[#E4E0D8] border-y border-[#E4E0D8] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              {home.approachFeatures.map((feature) => (
                <article key={feature.title} className="p-5 sm:border-b sm:border-[#E4E0D8]">
                  <h3 className="text-base font-semibold text-[#16203F]">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#6A6F80]">{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="bg-[#1C2C6B] px-4 py-7 text-white sm:px-8">
          <ol className="mx-auto grid max-w-[1440px] gap-2 sm:grid-cols-3">
            {home.steps.map((step, index) => (
              <li key={step} className="min-h-20 bg-[#2C3E86] px-5 py-4">
                <span className="text-xs text-white/70">{index + 1}</span>
                <p className="mt-1 text-base font-medium">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="team" className="px-4 py-16 sm:px-8 lg:py-20">
          <div className="mx-auto max-w-[1440px]">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#6A6F80]">{home.teamEyebrow}</p>
            <h2 className="mt-2 text-3xl font-light text-[#16203F] sm:text-4xl">{home.teamTitle}</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {teamCards.map((person, index) => (
                <article key={`${person.name}-${index}`}>
                  <div role="img" aria-label={`${home.photoPlaceholder} · ${person.name}`} className={`home-photo-placeholder flex aspect-[4/3] items-center justify-center text-sm text-[#6A6F80] ${index % 2 ? "home-photo-placeholder--blue" : "home-photo-placeholder--sand"}`}>
                    {home.photoPlaceholder}
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-[#16203F]">{person.name}</h3>
                  <p className="text-xs text-[#6A6F80]">{person.role}</p>
                  {person.description && <p className="mt-3 text-sm leading-6 text-[#555A6B]">{renderTeacherBio(person.description, t.teacherName)}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="reviews" className="px-4 py-14 sm:px-8 lg:py-16">
          <div className="mx-auto max-w-[1440px]">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#6A6F80]">{home.testimonialsEyebrow}</p>
            <h2 className="mt-2 text-3xl font-light text-[#16203F] sm:text-4xl">{home.testimonialsTitle}</h2>
            <div className="mt-7 grid gap-6 md:grid-cols-3">
              {t.testimonials.map((quote) => (
                <blockquote key={quote} className="border-t border-[#B8892A] pt-4 text-base leading-7 text-[#555A6B]">{quote}</blockquote>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="px-4 py-16 sm:px-8 lg:py-20">
          <div className="mx-auto grid max-w-[1440px] gap-8 lg:grid-cols-[0.7fr_1.3fr]">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-[#6A6F80]">{home.faqEyebrow}</p>
              <h2 className="mt-2 text-3xl font-light leading-tight text-[#16203F] sm:text-4xl">{home.faqTitle}</h2>
            </div>
            <div className="border-t border-[#6A6F80]">
              {t.faq.map((item) => (
                <details id={item.question === t.levelFaqTitle ? "faq-niveau-francais" : undefined} key={item.question} className="border-b border-[#E4E0D8] py-4">
                  <summary className="cursor-pointer list-none text-sm font-medium text-[#16203F] marker:hidden">{item.question}<span aria-hidden="true" className="float-right">+</span></summary>
                  <p className="mt-3 max-w-3xl text-sm leading-6 text-[#6A6F80]">{item.answer}</p>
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
