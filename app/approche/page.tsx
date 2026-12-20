"use client";

import Link from "next/link";
import SiteHeader from "../site-header";
import { useSiteLanguage } from "../site-language";

const text = {
  fr: {
    header: { topline: "En ligne, ou en personne sur demande · groupes de 8 personnes maximum ou en individuel · séances de 1 h 15 ou 1 h", courses: "Les cours", approach: "L’approche", team: "L’équipe" },
    title: "L’approche Rendez-Vous",
    artTitle: "Un art et une science",
    art: [
      "Nous avons tous appris nos langues maternelles avant d’aller à l’école. Naturellement.",
      "C’est pourquoi, dans les cours, nous privilégions l’interaction et la communication. Parce que c’est en parlant qu’on apprend à parler. Comme une chanson.",
      "Dès les premiers cours pour débutants, on commence à parler en français. Pas besoin de tout traduire quand on se comprend.",
      "On se lance, on essaie, on se trompe, on s’amuse.",
    ],
    immersion: "Immersion, jeux de rôle, conversations, débats…",
    musicPhoto: "Photo : deux musiciens échangent sur scène, avec plaisir",
    dancePhoto: "Photo : une danseuse classique à la barre",
    practice: [
      "Mais on n’improvise bien que ce qu’on a beaucoup répété. Alors on doit aussi faire ses gammes, encore et encore.",
      "Les professeurs connaissent cet équilibre et vous aideront à trouver le vôtre.",
      "La meilleure méthode… sera celle qui marche pour vous.",
    ],
    practiceSkills: "Grammaire, conjugaison, prononciation.",
    timeTitle: "Du temps et de l’espace",
    groups: [
      "La langue nous lie aux autres et au monde. Donc Rendez-Vous propose des cours en groupe… mais des petits groupes : le professeur a du temps pour chacun, et chacun a de l’espace pour s’exprimer.",
      "Dans un groupe, différents âges, parcours, nationalités… Mais toujours un seul niveau et un seul objectif.",
    ],
    groupFormat: "En groupe, 4 à 10 personnes. Réservation minimum : 4 séances (4 × 1 h 15).",
    faqLink: "Une question sur les niveaux ou les groupes ? Voir la FAQ.",
    groupPhoto: "Photo : un petit groupe en pleine conversation",
    individual: "La langue, c’est aussi l’intime. D’où des cours individuels, centrés sur vous : prêt-à-porter ou sur mesure.",
    individualFormat: "En individuel. Réservation minimum : 1 séance (1 × 1 h).",
    sessionTitle: "Concrètement, une séance, c’est…",
    steps: [
      { title: "On se retrouve", body: "Comment ça va ? On papote un peu, puis un retour rapide sur le dernier cours." },
      { title: "On découvre", body: "Un nouveau sujet, un document authentique, une idée à partager." },
      { title: "On essaie", body: "On pratique, on échange et le professeur vous accompagne." },
      { title: "On garde", body: "Vous repartez avec les idées et les ressources utiles pour continuer." },
    ],
    live: "En direct sur Zoom, jamais en vidéo préenregistrée. En personne : sur demande spéciale.",
    priorities: "Et chaque cours a ses priorités : certains objectifs, certaines compétences (parler, écouter, lire, écrire).",
    seeCourses: "Voir les cours",
    questionTitle: "Vous aimez ce genre de questions ? On va bien s’entendre !",
    questionBody: [
      "Bien sûr, Rendez-Vous est une école de français. Mais c’est aussi un lieu de rencontre de différentes langues, cultures, horizons.",
      "Nos professeurs, amoureux des langues, vous feront aussi redécouvrir votre langue maternelle.",
    ],
    teamLink: "Notre équipe",
    finalTitle: "Prenons rendez-vous.",
  },
  en: {
    header: { topline: "Online or in person on request · groups of up to 8 or individual · 1-hour or 1-hour-15 sessions", courses: "Courses", approach: "Our approach", team: "The team" },
    title: "The Rendez-Vous approach",
    artTitle: "An art and a science",
    art: [
      "We all learned our native languages before going to school. Naturally.",
      "That is why our courses focus on interaction and communication. We learn to speak by speaking, just like learning a song.",
      "From the very first beginner lessons, we start speaking French. There is no need to translate everything when we understand each other.",
      "We get started, try, make mistakes and have fun.",
    ],
    immersion: "Immersion, role play, conversations, debates…",
    musicPhoto: "Photo: two musicians exchanging joyfully on stage",
    dancePhoto: "Photo: a classical dancer at the barre",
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
    groupPhoto: "Photo: a small group in lively conversation",
    individual: "Language is personal too. That is why we offer one-to-one courses centred on you: ready-made or tailor-made.",
    individualFormat: "Individual courses. Minimum booking: 1 session (1 × 1 hour).",
    sessionTitle: "What does a session look like?",
    steps: [
      { title: "We meet", body: "How are you? We chat for a little while, then quickly review the previous lesson." },
      { title: "We discover", body: "A new topic, an authentic resource, an idea to share." },
      { title: "We try", body: "We practise and exchange while your teacher guides you." },
      { title: "We keep", body: "You leave with useful ideas and resources to keep learning." },
    ],
    live: "Live on Zoom, never pre-recorded. In person: available on special request.",
    priorities: "Each course has its priorities and goals, and skills to develop: speaking, listening, reading and writing.",
    seeCourses: "View courses",
    questionTitle: "Like these kinds of questions? We’ll get along!",
    questionBody: [
      "Rendez-Vous is a French school, of course. It is also a meeting place for different languages, cultures and horizons.",
      "Our teachers love languages and will help you rediscover your own, too.",
    ],
    teamLink: "Our team",
    finalTitle: "Let’s meet.",
  },
} as const;

function PhotoPlaceholder({ caption, tone = "blue" }: { caption: string; tone?: "blue" | "sand" }) {
  return (
    <div role="img" aria-label={caption} className={`home-photo-placeholder flex aspect-[4/3] items-center justify-center px-6 text-center text-sm text-[#6A6F80] ${tone === "sand" ? "home-photo-placeholder--sand" : "home-photo-placeholder--blue"}`}>
      {caption}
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
          <div className="space-y-4">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{content.artTitle}</h2>
            {content.art.map((paragraph) => <p key={paragraph} className="text-base leading-7 text-[#555A6B] sm:text-lg">{paragraph}</p>)}
            <p className="text-sm font-semibold text-[#1C2C6B]">{content.immersion}</p>
          </div>
          <PhotoPlaceholder caption={content.musicPhoto} />
        </section>

        <section className="grid items-center gap-8 pb-20 md:grid-cols-2 md:gap-12">
          <PhotoPlaceholder caption={content.dancePhoto} tone="sand" />
          <div className="space-y-5 md:px-4">
            {content.practice.map((paragraph) => <p key={paragraph} className="text-base leading-7 text-[#555A6B] sm:text-lg">{paragraph}</p>)}
            <p className="text-sm font-semibold text-[#1C2C6B]">{content.practiceSkills}</p>
          </div>
        </section>

        <section className="grid items-center gap-8 py-12 md:grid-cols-2 md:gap-12">
          <div className="space-y-5">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{content.timeTitle}</h2>
            {content.groups.map((paragraph) => <p key={paragraph} className="text-base leading-7 text-[#555A6B] sm:text-lg">{paragraph}</p>)}
            <p className="text-sm font-semibold leading-6 text-[#1C2C6B]">{content.groupFormat}</p>
            <Link href="/#faq" className="inline-block text-sm font-medium text-[#1C2C6B] underline underline-offset-4 hover:text-[#2C3E86">{content.faqLink}</Link>
          </div>
          <PhotoPlaceholder caption={content.groupPhoto} />
        </section>

        <section className="mx-auto max-w-3xl py-16 text-center">
          <p className="text-xl leading-8 text-[#555A6B] sm:text-2xl">{content.individual}</p>
          <p className="mt-4 text-sm font-semibold leading-6 text-[#1C2C6B]">{content.individualFormat}</p>
        </section>

        <section className="border-t border-[#E4E0D8] py-12">
          <div className="grid gap-6 lg:grid-cols-[0.7fr_1.3fr] lg:items-start">
            <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{content.sessionTitle}</h2>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {content.steps.map((step, index) => (
                <details key={step.title} open={index === 0} className={`min-h-36 border border-[#E4E0D8] p-4 ${index === 0 ? "bg-[#1C2C6B] text-white" : index === 1 ? "bg-[#DCDFE8] text-[#16203F]" : index === 2 ? "bg-[#ECE7DD] text-[#16203F]" : "bg-white text-[#16203F]"}`}>
                  <summary className="cursor-pointer text-lg font-medium">{step.title}</summary>
                  <p className="mt-4 text-sm leading-6">{step.body}</p>
                </details>
              ))}
            </div>
          </div>
          <p className="mt-6 text-sm font-semibold text-[#1C2C6B]">{content.live}</p>
          <p className="mt-8 max-w-4xl text-lg leading-7 text-[#555A6B]">{content.priorities}</p>
          <Link href="/offres" className="mt-4 inline-block text-sm font-medium text-[#1C2C6B] underline underline-offset-4 hover:text-[#2C3E86">{content.seeCourses}</Link>
        </section>

        <section className="mx-auto max-w-3xl py-14 text-center">
          <h2 className="text-3xl font-light leading-tight text-[#1C2C6B] sm:text-4xl">{content.questionTitle}</h2>
          <div className="mt-6 space-y-4 text-base leading-7 text-[#555A6B]">
            {content.questionBody.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <Link href="/equipe" className="mt-5 inline-block text-sm font-medium text-[#1C2C6B] underline underline-offset-4 hover:text-[#2C3E86">{content.teamLink}</Link>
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
