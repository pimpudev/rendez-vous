import Link from "next/link";
import AdminHeader from "./admin-header";
import HomeHeroImageEditor from "./home-hero-image-editor";

const adminSections = [
  { name: "Étudiants", href: "/admin/etudiants", detail: "Inscriptions, cours et statuts" },
  { name: "Cours", href: "/admin/offres", detail: "Créer, modifier et publier les cours" },
  { name: "Séances", href: "/admin/seances", detail: "Demandes, groupes et paiements" },
  { name: "Planning", href: "/admin/planning", detail: "Créneaux et disponibilités" },
];

export default function AdminPage() {
  return (
    <main className="admin-shell site-shell min-h-screen bg-[#FAF8F4] px-4 py-6 text-[#16203F] sm:px-8 sm:py-8">
      <div className="mx-auto max-w-[1440px]">
        <AdminHeader />
        <section className="mx-auto max-w-5xl pb-20 pt-16 sm:pt-20">
          <h1 className="text-center text-3xl font-light tracking-tight text-[#16203F] sm:text-4xl">Administration</h1>
          <nav aria-label="Sections admin" className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {adminSections.map((section) => (
              <Link key={section.href} href={section.href} className="border border-[#E4E0D8] bg-white p-6 transition-colors hover:border-[#B8892A] hover:bg-[#FAF8F4]">
                <span className="text-lg font-semibold text-[#16203F]">{section.name}</span>
                <span className="mt-2 block text-sm leading-6 text-[#6A6F80]">{section.detail}</span>
              </Link>
            ))}
          </nav>
          <HomeHeroImageEditor />
        </section>
      </div>
    </main>
  );
}