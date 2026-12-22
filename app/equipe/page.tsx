"use client";

import Image from "next/image";
import Link from "next/link";
import SiteHeader from "../site-header";
import { useSiteLanguage } from "../site-language";

const teamContent = {
  fr: {
    header: { topline: "En ligne, ou en personne sur demande · groupes de 8 personnes maximum ou en individuel · séances de 1 h 15 ou 1 h", courses: "Les cours", approach: "L’approche", team: "L’équipe" },
    title: "L’équipe Rendez-Vous",
    shared: "En commun :\nL’Amour de la langue française,\nla vocation d’enseigner,\nminimum dix ans d’expérience.",
    members: [
      {
        id: "vaishakee",
        name: "Vaishakhee Jariwala",
        image: "/teachers/vaishakee-portrait.jpg",
        intro: ["Née à Gandhinagar.", "Habite aujourd’hui à Mumbai.", "Langues maternelles : Gujarati, Marathi, Anglais.", "Puis : Français (C2), Hindi (C1).", "Hors des cours : méditation."],
        details: ["Pédagogue et linguiste.", "Examinatrice certifiée DELF, DALF, TEF et TCF, ainsi que pour l’IB et Cambridge.", "Master 2 Didactique du FLE, Université de Nantes.", "Depuis 2014 : professeure de français dans des écoles internationales en Inde.", "2025-2026 : cheffe du département Langues, UWC Mahindra College."],
      },
      {
        id: "soma",
        name: "Soma Sundaram",
        image: "/teachers/soma-portrait.jpg",
        intro: ["Né à Pondichéry.", "Habite aujourd’hui à Pondichéry.", "Langues maternelles : Tamoul, Français.", "Puis : Hindi (C2), Anglais (C2).", "Hors des cours : théâtre et moto."],
        details: ["Pédagogue et artiste.", "Examinateur certifié DELF, DALF, TCF et TEF.", "Lycée et bac littéraire au Lycée français de Pondichéry.", "Depuis 1983 : professeur titulaire à l’Alliance française de Delhi.", "Depuis toujours : écrit, met en scène et joue des pièces en hindi, en anglais et en français."],
      },
      {
        id: "benjamin",
        name: "Benjamin Bruneau",
        image: "/teachers/benjamin-portrait.jpg",
        intro: ["Né à Paris.", "Habite aujourd’hui à Delhi.", "Langue maternelle : Français.", "Puis : Anglais (C1), Allemand (B1), Hindi (A2).", "Hors des cours : hatha yoga et danses latines."],
        details: ["Linguiste et pédagogue.", "Examinateur certifié DELF, DALF et TCF.", "Master 2 Pro Didactique du FLE, Université de Dijon.", "Master 2 Recherche Sciences du langage, Université Paris V.", "Depuis 2015 : professeur dans des Alliances françaises en France, en Inde et en Ukraine.", "Depuis 2026 : anime le podcast Voix-Liées.", "Rejoint l’équipe en février 2027."],
      },
    ],
    listen: "Écouter",
    cta: "Prenons rendez-vous.",
    courses: "Voir les cours",
  },
  en: {
    header: { topline: "Online or in person on request · groups of up to 8 or individual · 1-hour or 1-hour-15 sessions", courses: "Courses", approach: "Our approach", team: "The team" },
    title: "The Rendez-Vous team",
    shared: "What we share:\nA love of the French language,\na vocation for teaching,\nat least ten years of experience.",
    members: [
      {
        id: "vaishakee",
        name: "Vaishakhee Jariwala",
        image: "/teachers/vaishakee-portrait.jpg",
        intro: ["Born in Gandhinagar.", "Now lives in Mumbai.", "Mother tongues: Gujarati, Marathi, English.", "Also speaks: French (C2), Hindi (C1).", "Outside class: meditation."],
        details: ["Educator and linguist.", "Certified DELF, DALF, TEF and TCF examiner, as well as an IB and Cambridge examiner.", "Master's in FFL Didactics, University of Nantes.", "Since 2014: French teacher at international schools in India.", "2025-2026: Head of Languages, UWC Mahindra College."],
      },
      {
        id: "soma",
        name: "Soma Sundaram",
        image: "/teachers/soma-portrait.jpg",
        intro: ["Born in Pondicherry.", "Now lives in Pondicherry.", "Mother tongues: Tamil, French.", "Also speaks: Hindi (C2), English (C2).", "Outside class: theatre and motorcycling."],
        details: ["Educator and artist.", "Certified DELF, DALF, TCF and TEF examiner.", "High school and literary baccalaureate at the French Lycée of Pondicherry.", "Since 1983: tenured professor at Alliance Française de Delhi.", "For as long as he can remember: writes, directs and performs plays in Hindi, English and French."],
      },
      {
        id: "benjamin",
        name: "Benjamin Bruneau",
        image: "/teachers/benjamin-portrait.jpg",
        intro: ["Born in Paris.", "Now lives in Delhi.", "Mother tongue: French.", "Also speaks: English (C1), German (B1), Hindi (A2).", "Outside class: hatha yoga and Latin dance."],
        details: ["Linguist and educator.", "Certified DELF, DALF and TCF examiner.", "Master 2 in FFL Didactics, University of Dijon.", "Master 2 in Language Sciences Research, Paris V University.", "Since 2015: teacher at Alliance Française locations in France, India and Ukraine.", "Since 2026: host of the Voix-Liées podcast.", "Joined the team in February 2027."],
      },
    ],
    listen: "Listen",
    cta: "Let’s meet.",
    courses: "View courses",
  },
} as const;

export default function TeamPage() {
  const language = useSiteLanguage();
  const content = teamContent[language];
  const links = { courses: "/offres", approach: "/approche", team: "/equipe" };

  return (
    <main className="min-h-screen bg-[#FAF8F4] text-[#16203F]">
      <SiteHeader homepage homepageText={content.header} homepageLinks={links} />
      <article className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-8">
        <section className="grid items-center gap-8 py-12 md:grid-cols-[1fr_0.85fr] md:py-16">
          <div>
            <h1 className="text-5xl font-light leading-[0.98] tracking-tight text-[#16203F] sm:text-7xl">{content.title}</h1>
            <p className="mt-6 whitespace-pre-line text-lg leading-7 text-[#555A6B] sm:text-xl">{content.shared}</p>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[22rem] rounded-full border border-[#B8892A]">
            {content.members.map((member, index) => {
              const positions = ["left-[14%] top-[16%]", "right-[14%] top-[16%]", "left-1/2 top-[56%] -translate-x-1/2"];
              return (
                <a key={member.id} href={`#${member.id}`} className={`absolute ${positions[index]} flex w-24 -translate-y-0 flex-col items-center text-center sm:w-28`}>
                  <span className="relative block aspect-square w-20 overflow-hidden rounded-full bg-[#DCDFE8] sm:w-24">
                    <Image src={member.image} alt={member.name} fill sizes="96px" className="object-cover" />
                  </span>
                  <span className="mt-2 text-sm font-medium text-[#16203F]">{member.name.split(" ")[0]}</span>
                </a>
              );
            })}
          </div>
        </section>

        <div className="space-y-20 md:space-y-28">
          {content.members.map((member, index) => (
            <section key={member.id} id={member.id} className="grid scroll-mt-8 items-center gap-8 md:grid-cols-2 md:gap-16">
              <div className={`relative mx-auto aspect-[4/5] w-full max-w-[20rem] overflow-hidden bg-[#DCDFE8] ${index % 2 ? "md:order-2" : ""}`}>
                <Image src={member.image} alt={member.name} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
              </div>
              <div className={`${index % 2 ? "md:order-1 md:pl-8" : "md:pr-8"}`}>
                <h2 className="text-3xl font-semibold tracking-tight text-[#16203F] sm:text-4xl">{member.name}</h2>
                <div className="mt-4 space-y-1 text-base leading-7 text-[#555A6B]">
                  {member.intro.map((line) => <p key={line}>{line}</p>)}
                </div>
                <div className="mt-6 space-y-2 text-sm font-medium leading-6 text-[#1C2C6B]">
                  {member.details.map((line, detailIndex) => <p key={detailIndex}>{line}</p>)}
                </div>
              </div>
            </section>
          ))}
        </div>
      </article>
      <section className="bg-[#1C2C6B] px-4 py-14 text-center text-white sm:py-16">
        <h2 className="text-4xl font-light sm:text-5xl">{content.cta}</h2>
        <Link href="/offres" className="mt-6 inline-flex min-h-11 items-center justify-center bg-[#D9A93A] px-6 py-3 text-sm font-semibold text-[#16204A] hover:bg-[#B8892A]">{content.courses}</Link>
      </section>
    </main>
  );
}
