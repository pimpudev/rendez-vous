import SiteHeader from "../site-header";

const documents: { id: string; title: string; updated?: string; sections: { title?: string; paragraphs?: string[]; items?: string[] }[] }[] = [
  {
    id: "mentions-legales",
    title: "Mentions Légales — rendez-vous-francais.com",
    sections: [
      {
        title: "1. Éditeur du site",
        paragraphs: ["Le site internet rendez-vous-francais.com est édité par Tchicha Linguistics LLP, société enregistrée en Inde en vertu du Limited Liability Partnership Act, 2008."],
        items: [
          "Numéro d'immatriculation (LLPIN) : ADE-8390",
          "Siège social : 19, Goubert Street, Orleanpet, Rajivgandhi Nagar, Pondicherry - 605011, India",
          "Représentant légal (Designated Partner) : Sarfaraz Hamid",
          "E-mail officiel : info@rendez-vous-francais.com",
        ],
      },
      {
        title: "2. Hébergement",
        paragraphs: ["Le site est hébergé par :"],
        items: ["Nom de l'hébergeur : OVH SAS", "Adresse : 2 rue Kellermann, 59100 Roubaix, France"],
      },
      {
        title: "3. Propriété intellectuelle",
        paragraphs: ["Tous les contenus présents sur rendez-vous-francais.com (textes, supports de cours, logos, visuels) sont la propriété exclusive de Tchicha Linguistics LLP. Toute reproduction sans autorisation écrite préalable est interdite."],
      },
      {
        title: "4. Responsable des réclamations (Grievance Officer)",
        paragraphs: ["Conformément aux dispositions de l'Information Technology Act, 2000 (Inde), pour toute réclamation ou signalement concernant le site :"],
        items: [
          "Nom : Sarfaraz Hamid",
          "Fonction : Designated Partner & Grievance Officer",
          "E-mail : customer-service@rendez-vous-francais.com",
          "Délai de traitement : Accusé de réception sous 48 heures et réponse sous 30 jours maximum.",
        ],
      },
    ],
  },
  {
    id: "confidentialite",
    title: "Politique de Confidentialité",
    updated: "Dernière mise à jour : Novembre 2026",
    sections: [
      {
        title: "1. Collecte des données",
        paragraphs: ["Sur le site rendez-vous-francais.com, nous collectons uniquement les données que vous nous transmettez volontairement via nos formulaires de contact ou par e-mail (nom, prénom, adresse e-mail, numéro de téléphone, niveau de français). Aucune donnée bancaire n'est collectée sur le site."],
      },
      {
        title: "2. Finalité du traitement",
        paragraphs: ["Vos données sont utilisées exclusivement pour répondre à vos demandes d'information, organiser vos cours de français et assurer le suivi pédagogique. Elles ne sont jamais vendues ni cédées à des tiers."],
      },
      {
        title: "3. Vos droits (Digital Personal Data Protection Act, 2023 & RGPD)",
        paragraphs: ["En soumettant vos informations, vous consentez à leur traitement pour les finalités décrites ci-dessus. Vous pouvez à tout moment retirer votre consentement, accéder à vos données ou demander leur suppression en écrivant à : info@rendez-vous-francais.com."],
      },
    ],
  },
  {
    id: "cgu",
    title: "Conditions Générales d'Utilisation (CGU)",
    updated: "Dernière mise à jour : Novembre 2026",
    sections: [
      {
        title: "1. Objet du site",
        paragraphs: ["Le site rendez-vous-francais.com a pour objet de présenter les activités et les cours de français proposés par Tchicha Linguistics LLP et de permettre aux visiteurs de prendre contact ou de demander des renseignements."],
      },
      {
        title: "2. Modalités d'inscription et tarifs",
        items: [
          "Le site ne propose pas de paiement automatisé en ligne. Toute inscription à un cours s'effectue après prise de contact directe (via info@rendez-vous-francais.com ou le formulaire de contact) et validation mutuelle des modalités (planning, tarifs, format).",
          "Les tarifs communiqués sont nets de taxes locales (Tchicha Linguistics LLP n'étant pas assujettie à la GST en Inde).",
        ],
      },
      {
        title: "3. Responsabilité",
        paragraphs: ["Tchicha Linguistics LLP s'efforce d'assurer l'exactitude des informations diffusées sur le site, mais ne saurait être tenue responsable d'éventuelles erreurs temporaires ou interruptions techniques d'accès au site."],
      },
      {
        title: "4. Droit applicable et juridiction",
        paragraphs: ["Les présentes conditions sont régies par les lois de l'Inde. En cas de litige, les tribunaux de Puducherry (Pondichéry), Inde seront seuls compétents."],
      },
    ],
  },
  {
    id: "cookies",
    title: "Politique de Gestion des Cookies",
    sections: [
      {
        paragraphs: [
          "Le site rendez-vous-francais.com utilise uniquement des cookies techniques strictement nécessaires à son bon fonctionnement et à sa sécurité (ainsi que des cookies anonymes de mesure d'audience, le cas échéant).",
          "Vous pouvez à tout moment désactiver ou supprimer les cookies via les paramètres de votre navigateur internet.",
        ],
      },
    ],
  },
];

export default function InformationPage() {
  return (
    <main className="site-shell min-h-screen px-6 py-8 text-slate-800 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <SiteHeader
          homepage
          homepageText={{
            topline: "En ligne, ou en personne sur demande · groupes de 8 personnes maximum ou en individuel · séances de 1 h 15 ou 1 h",
            courses: "Les cours",
            approach: "L’approche",
            team: "L’équipe",
          }}
          homepageLinks={{ courses: "/offres", approach: "/approche", team: "/equipe" }}
        />
        <article className="mx-auto max-w-3xl break-words pb-20 pt-10 sm:pt-14">
          <h1 className="text-3xl font-black text-slate-900 sm:text-4xl">Informations légales</h1>
          <div className="mt-10 space-y-14">
            {documents.map((document) => (
              <section key={document.id} id={document.id} className="scroll-mt-6 space-y-8">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">{document.title}</h2>
                  {document.updated && <p className="mt-3 text-sm text-slate-600">{document.updated}</p>}
                </div>
                {document.sections.map((section, index) => (
                  <section key={section.title ?? index} className="space-y-3">
                    {section.title && <h3 className="text-xl font-bold text-slate-900">{section.title}</h3>}
                    {section.paragraphs?.map((paragraph) => <p key={paragraph} className="leading-7 text-slate-700">{paragraph}</p>)}
                    {section.items && <ul className="list-disc space-y-2 pl-6 leading-7 text-slate-700">{section.items.map((item) => <li key={item}>{item}</li>)}</ul>}
                  </section>
                ))}
              </section>
            ))}
          </div>
        </article>
      </div>
    </main>
  );
}