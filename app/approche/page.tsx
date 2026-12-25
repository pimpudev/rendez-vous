"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { Headphones, MessageCircle, BookOpen, Pencil } from "lucide-react";
import SiteHeader from "../site-header";
import { useSiteLanguage } from "../site-language";

const text = {
  fr: {
    header: { courses: "Les cours", approach: "L’approche", team: "L’équipe" },
    title: "L’approche Rendez-Vous",
    artTitle: "Un art et une science",
    art: [
      "Nous avons tous appris nos langues maternelles avant d’aller à l’école. Naturellement.",
      "C’est pourquoi, dans les cours, nous privilégions l’interaction et la communication. Parce que c’est en parlant qu’on apprend à parler. Comme une chanson.",
      "Dès les premiers cours pour débutants, on commence à parler en français. Pas besoin de tout traduire quand on se comprend.",
      "On se lance, on essaie, on se trompe, on s’amuse.",
    ],
    immersion: "Immersion, jeux de rôle, conversations, débats…",
    musicPhoto: "Un saxophoniste et un guitariste jouent sur scène",
    dancePhoto: "Une danseuse s’entraîne à la barre",
    practice: [
      "Mais on improvise bien que ce qu’on a beaucoup répété. Alors on doit aussi faire ses gammes, encore et encore.",
      "Les professeurs connaissent cet équilibre et vous aideront à trouver le vôtre.",
      "La meilleure méthode… sera celle qui marche pour vous.",
    ],
    practiceSkills: "Grammaire, conjugaison, prononciation.",
    timeTitle: "Du temps et de l’espace",
    groups: [
      "La langue nous lie aux autres et au monde. Donc Rendez-Vous propose des cours en groupe… mais des petits groupes : le professeur a du temps pour chacun, et chacun a de l’espace pour s’exprimer.",
      "Dans un groupe, différents âges, parcours, nationalités…\nMais toujours un seul niveau et un seul objectif.",
    ],
    groupFormat: "En groupe, 4 à 8 personnes.\nRéservation minimum : 4 séances (4 × 1 h 15).\nEn individuel.\nRéservation minimum : 1 séance (1 × 1 h)",
    faqLink: "Une question sur les niveaux ou les groupes ? Voir la FAQ.",
    groupPhoto: "Un groupe discute autour d’une table",
    individual: "La langue, c’est aussi l’intime. D’où des cours individuels,\ncentrés sur vous : prêt-à-porter ou sur mesure.",
    individualFormat: "En individuel.\nRéservation minimum : 1 séance (1 × 1 h).",
    individualPhoto: "Une personne lit près d’une fenêtre",
    sessionTitle: "Concrètement, une séance, c’est…",
    steps: [
      { title: "On se retrouve", body: "Comment ça va ? On papote un peu, puis un retour rapide sur le dernier cours." },
      { title: "On découvre", body: "Un film ? Une règle de grammaire ? Un podcast ?…" },
      { title: "On essaie", body: "À vous de parler, ou dʼécrire." },
      { title: "On garde", body: "Corrections et ressources, à revoir chez vous." },
    ],
    live: "En direct sur Zoom, jamais en vidéo préenregistrée.\nEn personne : sur demande spéciale.",
    priorities: "Et chaque cours a ses priorités : certains objectifs, certaines compétences (parler, écouter, lire, écrire).",
    seeCourses: "Voir les cours",
    languagesTitle: "Le rendez-vous des langues",
    questionTitle: "Vous aimez ce genre de questions ? On va bien s’entendre !",
    questionBody: [
      "Bien sûr, Rendez-Vous est une école de français. Mais c’est aussi un lieu de rencontre de différentes langues, cultures, horizons.",
      "Nos professeurs, amoureux des langues, vous feront aussi redécouvrir votre langue maternelle.",
    ],
    teamLink: "Rencontrer l’équipe",
    finalTitle: "Prenons rendez-vous.",
  },
  en: {
    header: { courses: "Courses", approach: "Our approach", team: "The team" },
    title: "The Rendez-Vous approach",
    artTitle: "An art and a science",
    art: [
      "We all learned our native languages before going to school. Naturally.",
      "That is why our courses focus on interaction and communication. We learn to speak by speaking, just like learning a song.",
      "From the very first beginner lessons, we start speaking French. There is no need to translate everything when we understand each other.",
      "We get started, try, make mistakes and have fun.",
    ],
    immersion: "Immersion, role play, conversations, debates…",
    musicPhoto: "A saxophonist and a guitarist performing on stage",
    dancePhoto: "A dancer practising at the barre",
    practice: [
      "But we can only improvise well what we have practised many times. So we also need to work on the basics, again and again.",
      "Our teachers understand this balance and will help you find yours.",
      "The best method… is the one that works for you.",
    ],
    practiceSkills: "Grammar, conjugation, pronunciation.",
    timeTitle: "Time and space",
    groups: [
      "Language connects us to others and to the world. Rendez-Vous offers group courses, but keeps them small: the teacher has time for everyone, and everyone has space to express themselves.",
      "A group brings together different ages, backgrounds and nationalities… but always one level and one shared goal.",
    ],
    groupFormat: "Groups of 4 to 10. Minimum booking: 4 sessions (4 × 1 hour 15).",
    faqLink: "Questions about levels or groups? See the FAQ.",
    groupPhoto: "A group talking around a table",
    individual: "Language is personal too. That is why we offer one-to-one courses centred on you: ready-made or tailor-made.",
    individualFormat: "Individual courses.\nMinimum booking: 1 session (1 × 1 hour).",
    individualPhoto: "A person reading by a window",
    sessionTitle: "What does a session look like?",
    steps: [
      { title: "We meet", body: "How are you? We chat for a little while, then quickly review the previous lesson." },
      { title: "We discover", body: "A film? A grammar rule? A podcast?…" },
      { title: "We try", body: "It’s your turn to speak or write." },
      { title: "We keep", body: "Corrections and resources to review at home." },
    ],
    live: "Live on Zoom, never pre-recorded.\nIn person: available on special request.",
    priorities: "Each course has its priorities and goals, and skills to develop: speaking, listening, reading and writing.",
    seeCourses: "View courses",
    languagesTitle: "The rendez-vous of languages",
    questionTitle: "Like these kinds of questions? We’ll get along!",
    questionBody: [
      "Rendez-Vous is a French school, of course. It is also a meeting place for different languages, cultures and horizons.",
      "Our teachers love languages and will help you rediscover your own, too.",
    ],
    teamLink: "Our team",
    finalTitle: "Let’s meet.",
  },
} as const;

function ThreeWordsGame({ language }: { language: "fr" | "en" }) {
  return (
    <label className="approach-tri-game">
      <input type="checkbox" aria-label={language === "fr" ? "Fusionner les trois mots" : "Combine the three words"} />
      <span className="approach-tri-mix">
        <span className="approach-tri-word approach-tri-word-en"><span className="approach-tri-letters" lang="en"><b>t</b><i>h</i><b>r</b><i>ee</i></span><small>{language === "fr" ? "anglais" : "English"}</small></span>
        <span className="approach-tri-word approach-tri-word-fr"><span className="approach-tri-letters" lang="fr"><b>tr</b><i>ois</i></span><small>{language === "fr" ? "français" : "French"}</small></span>
        <span className="approach-tri-word approach-tri-word-lt"><span className="approach-tri-letters" lang="lt"><b>tr</b><i>ys</i></span><small>{language === "fr" ? "lituanien" : "Lithuanian"}</small></span>
        <span className="approach-tri-result"><span className="approach-tri-gold">1</span> {language === "fr" ? "même racine" : "shared root"}</span>
      </span>
      <span className="approach-tri-question">{language === "fr" ? "Pourquoi ces " : "Why do these "}<span className="approach-tri-gold">3</span><span className="approach-tri-button">{language === "fr" ? "se ressemblent" : "look alike"}</span> ?</span>
    </label>
  );
}

function TamoulGame({ language }: { language: "fr" | "en" }) {
  const [choice, setChoice] = useState<"with" | "without">("with");

  return (
    <div className="approach-tamoul">
      <svg className="approach-tamoul-circle" viewBox="34 0 358 260" role="img" aria-label={language === "fr" ? "Un cercle pour nous, avec ou sans vous" : "A circle for we, with or without you"}>
        <circle cx="270" cy="130" fill="none" r="118" stroke="#B8892A" strokeWidth="2" />
        <circle cx="322" cy="102" fill="#1C2C6B" r="13" /><circle cx="294" cy="172" fill="#1C2C6B" r="13" /><circle cx="262" cy="78" fill="#1C2C6B" r="13" />
        <g className={choice === "without" ? "approach-tamoul-point approach-tamoul-point-out" : "approach-tamoul-point"}><circle cx="216" cy="146" fill="#D9A93A" r="13" /><text fill="#16203F" fontSize="25" textAnchor="middle" x="216" y="188">vous</text></g>
      </svg>
      <div className="approach-tamoul-copy">
        <p>{language === "fr" ? "Le tamoul a deux « nous » : avec vous, ou sans vous. Et votre langue ?" : "Tamil has two forms of “we”: with you, or without you. What about your language?"}</p>
        <div className="approach-tamoul-options">
          <button type="button" aria-pressed={choice === "with"} onClick={() => setChoice("with")}>
            <span lang="ta" className="approach-tamoul-word">நாம்</span><span><i>nām</i>, {language === "fr" ? "avec vous" : "with you"}</span>
          </button>
          <button type="button" aria-pressed={choice === "without"} onClick={() => setChoice("without")}>
            <span lang="ta" className="approach-tamoul-word">நாங்கள்</span><span><i>nāṅgaḷ</i>, {language === "fr" ? "sans vous" : "without you"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function RoosterGame({ language }: { language: "fr" | "en" }) {
  const [chante, setChante] = useState(false);
  const soundRef = useRef<HTMLAudioElement | null>(null);

  function play() {
    if (!soundRef.current) soundRef.current = new Audio("/coq.mp3");
    soundRef.current.volume = 0.25;
    soundRef.current.currentTime = 0;
    void soundRef.current.play().catch(() => undefined);
    setChante(false);
    window.setTimeout(() => setChante(true), 20);
  }

  const cries = [
    { text: "cocorico", left: "50%", top: "6%", delay: "0s", flag: "fr" },
    { text: "ò ó o", left: "87%", top: "31%", delay: "420ms", flag: "vn" },
    { text: "tiktilaok", left: "80%", top: "80%", delay: "840ms", flag: "ph" },
    { text: "cock-a-doodle-doo", left: "26%", top: "91%", delay: "1260ms", flag: "gb" },
    { text: "कुकड़ू कू", left: "12%", top: "36%", delay: "1680ms", flag: "in" },
  ];

  return (
    <div className="approach-rooster-wrap">
      <p>{language === "fr" ? "Tous les coqs chantent. Mais dans quelle langue ?" : "All roosters crow. But in which language?"}</p>
      <div className={chante ? "approach-rooster chante" : "approach-rooster"}>
        <svg className="approach-rooster-dotted" viewBox="0 0 520 430" aria-hidden="true"><ellipse cx="260" cy="215" fill="none" rx="186" ry="166" stroke="#B8892A" strokeDasharray="1 9" strokeLinecap="round" strokeWidth="1.5" /></svg>
        {cries.map((cry) => (
          <div key={cry.text} className="approach-rooster-cri" style={{ left: cry.left, top: cry.top, "--d": cry.delay } as CSSProperties}>
            <span>{cry.text}</span>
            <small>{cry.flag.toUpperCase()}</small>
          </div>
        ))}
        <button type="button" className="approach-rooster-button" aria-label={language === "fr" ? "Écouter le chant du coq" : "Listen to the rooster"} onClick={play}>
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <path d="M62 96C40 92 22 70 26 40C36 52 42 54 48 54C42 42 44 30 52 20C58 44 76 62 92 84Z" fill="#1C2C6B" />
            <path d="M60 92C56 128 76 154 106 154C138 154 150 128 146 98C144 82 146 70 148 58C150 42 122 36 116 56C110 78 92 92 60 92Z" fill="#1C2C6B" />
            <path d="M116 48C110 36 118 28 124 36C124 24 136 24 136 34C142 26 152 32 146 46Z" fill="#D9A93A" /><path d="M148 54L168 60L148 68Z" fill="#D9A93A" /><circle cx="135" cy="56" fill="#FAF8F4" r="3.6" />
            <path d="M78 108C88 128 108 130 120 112" fill="none" stroke="#FAF8F4" strokeLinecap="round" strokeWidth="2.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export default function ApproachPage() {
  const language = useSiteLanguage();
  const content = text[language];
  const headerLinks = { courses: "/offres", approach: "/approche", team: "/equipe" };

  return (
    <main className="min-h-screen bg-[#FAF8F4] text-[#16203F]">
      <SiteHeader homepage homepageText={content.header} homepageLinks={headerLinks} />
      <article className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-8">
        <h1 className="py-12 text-5xl font-light tracking-tight sm:py-16 sm:text-7xl">{content.title}</h1>

        <section className="grid items-center gap-8 pb-16 md:grid-cols-2 md:gap-12">
          <Image src="/approche-musiciens.jpg" alt={content.musicPhoto} width={1153} height={768} sizes="(max-width: 768px) 100vw, 50vw" className="h-auto w-full" />
          <div className="space-y-4">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{content.artTitle}</h2>
            {content.art.map((paragraph) => <p key={paragraph} className="text-base leading-7 text-[#555A6B] sm:text-lg">{paragraph}</p>)}
            <p className="text-sm font-semibold text-[#1C2C6B]">{content.immersion}</p>
          </div>
        </section>

        <section className="grid items-center gap-8 pb-20 md:grid-cols-2 md:gap-12">
          <div className="space-y-5 md:px-4">
            {content.practice.map((paragraph) => <p key={paragraph} className="text-base leading-7 text-[#555A6B] sm:text-lg">{paragraph}</p>)}
            <p className="text-sm font-semibold text-[#1C2C6B]">{content.practiceSkills}</p>
          </div>
          <Image src="/approche-danse.jpg" alt={content.dancePhoto} width={1152} height={768} sizes="(max-width: 768px) 100vw, 50vw" className="h-auto w-full" />
        </section>

        <section className="grid items-center gap-8 py-12 md:grid-cols-2 md:gap-12">
          <Image src="/approche-groupe.jpg" alt={content.groupPhoto} width={1152} height={768} sizes="(max-width: 768px) 100vw, 50vw" className="h-auto w-full" />
          <div className="space-y-5">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{content.timeTitle}</h2>
            {content.groups.map((paragraph) => <p key={paragraph} className="whitespace-pre-line text-base leading-7 text-[#555A6B] sm:text-lg">{paragraph}</p>)}
            <p className="whitespace-pre-line text-sm font-semibold leading-6 text-[#1C2C6B]">{content.groupFormat}</p>
            <Link href="/#faq" className="inline-block text-sm font-medium text-[#1C2C6B] underline underline-offset-4 hover:text-[#2C3E86">{content.faqLink}</Link>
          </div>
        </section>

        <section className="grid items-center gap-8 py-16 md:grid-cols-2 md:gap-12">
          <div className="text-center">
            <p className="whitespace-pre-line text-xl leading-8 text-[#555A6B] sm:text-2xl">{content.individual}</p>
            <p className="mt-4 whitespace-pre-line text-sm font-semibold leading-6 text-[#1C2C6B]">{content.individualFormat}</p>
          </div>
          <Image src="/approche-lecture.jpg" alt={content.individualPhoto} width={1152} height={768} sizes="(max-width: 768px) 100vw, 50vw" className="h-auto w-full" />
        </section>

        <section className="border-t border-[#E4E0D8] py-12">
          <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.45fr_1.55fr] lg:items-start">
            <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{content.sessionTitle}</h2>
            <div className="approach-session-lgs">
              {content.steps.map((step, index) => (
                <label key={step.title} className="approach-session-lg" style={{ background: index === 0 ? "#1C2C6B" : index === 1 ? "#DCDFE8" : index === 2 ? "#ECE7DD" : "#FFFFFF", color: index === 0 ? "#FFFFFF" : "#16203F", marginTop: `${index * 10}px`, border: index === 3 ? "1px solid #D6CFC2" : undefined }}>
                  <input name="approach-session" type="radio" defaultChecked={index === 0} aria-label={step.title} />
                  <b>{step.title}</b>
                  <i>{step.body}</i>
                </label>
              ))}
            </div>
          </div>
          <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.45fr_1.55fr]">
            <div />
            <div>
            <p className="mt-6 whitespace-pre-line text-sm font-semibold text-[#1C2C6B]">{content.live}
              {language === "fr" && <><br /><a href="mailto:info@rendez-vous-francais.com" className="approach-inline-link">Contactez-nous</a></>}
              {language === "en" && <><br /><a href="mailto:info@rendez-vous-francais.com" className="approach-inline-link">Contact us</a></>}
            </p>
            <p className="mt-8 text-lg leading-7 text-[#555A6B]">
              {language === "fr" ? "Et chaque cours a ses priorités : certains objectifs, certaines compétences" : "Each course has priorities and goals, and skills to develop"}
              <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>(</span>
                <span className="inline-flex items-center gap-1"><MessageCircle size={19} strokeWidth={1.5} aria-hidden="true" /><span>{language === "fr" ? "parler" : "speaking"}</span></span>
                <span>,</span>
                <span className="inline-flex items-center gap-1"><Headphones size={19} strokeWidth={1.5} aria-hidden="true" /><span>{language === "fr" ? "écouter" : "listening"}</span></span>
                <span>,</span>
                <span className="inline-flex items-center gap-1"><BookOpen size={19} strokeWidth={1.5} aria-hidden="true" /><span>{language === "fr" ? "lire" : "reading"}</span></span>
                <span>,</span>
                <span className="inline-flex items-center gap-1"><Pencil size={19} strokeWidth={1.5} aria-hidden="true" /><span>{language === "fr" ? "écrire" : "writing"}</span></span>
                <span>)</span>
              </span><span>.</span>
            </p>
            <Link href="/offres" className="approach-inline-link mt-4 inline-block text-sm font-medium text-[#1C2C6B]">{content.seeCourses}</Link>
            </div>
          </div>
        </section>

        <section className="border-t border-[#E4E0D8] py-16">
          <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{content.languagesTitle}</h2>
          <div className="mt-10 grid lg:grid-cols-2 lg:items-center">
            <div className="grid">
              <div className="approach-language-game border-b border-dotted border-[#B8892A] pb-16">
                <ThreeWordsGame language={language} />
              </div>
              <div className="approach-language-game pt-16 lg:pb-16">
                <TamoulGame language={language} />
              </div>
            </div>
            <div className="approach-language-rooster border-t border-dotted border-[#B8892A] pt-16 lg:border-l lg:border-t-0 lg:pl-16 lg:pt-0">
              <RoosterGame language={language} />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl py-14 text-center">
          <h2 className="text-3xl font-light leading-tight text-[#1C2C6B] sm:text-4xl">{content.questionTitle}</h2>
          <div className="mt-6 space-y-4 text-base leading-7 text-[#555A6B]">
            {content.questionBody.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <Link href="/equipe" className="approach-inline-link mt-5 inline-block text-sm font-medium text-[#1C2C6B] hover:text-[#2C3E86">{content.teamLink}</Link>
        </section>
      </article>
      <section className="bg-[#1C2C6B] px-4 py-14 text-center text-white sm:py-16">
        <p className="text-sm text-white/75">« Dans la nature, rien n’existe seul. » Rachel Carson</p>
        <h2 className="mt-3 text-4xl font-light sm:text-5xl">{content.finalTitle}</h2>
        <Link href="/offres" className="mt-6 inline-flex min-h-11 items-center justify-center bg-[#D9A93A] px-6 py-3 text-sm font-semibold text-[#16204A] hover:bg-[#B8892A]">{content.seeCourses}</Link>
      </section>
    </main>
  );
}
