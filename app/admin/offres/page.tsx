import Link from "next/link";
import AdminHeader from "../admin-header";
import OfferDashboard from "./offer-dashboard";

export default function OffersAdminPage() {
  return (
    <main className="admin-shell site-shell min-h-screen bg-[#FAF8F4] px-4 py-6 text-[#16203F] sm:px-8 sm:py-8">
      <div className="mx-auto max-w-[1440px]">
        <AdminHeader />
        <section className="pb-20 pt-12 sm:pt-16">
          <h1 className="text-center text-3xl font-light tracking-tight text-[#16203F] sm:text-4xl">Cours · Administration</h1>
          <div className="mt-8">
            <OfferDashboard />
          </div>
          <Link href="/admin" className="mt-8 inline-flex font-medium text-[#16203F] underline underline-offset-4 hover:text-[#2C3E86]">Retour aux sections</Link>
        </section>
      </div>
    </main>
  );
}
