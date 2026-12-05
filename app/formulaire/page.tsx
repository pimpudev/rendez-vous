import { headers } from "next/headers";
import SiteHeader from "../site-header";
import ReservationForm from "./reservation-flow";
import { auth } from "../../lib/auth";

export default async function ReservationPage({
  searchParams,
}: {
  searchParams: Promise<{ offre?: string | string[]; type?: string | string[] }>;
}) {
  const { offre, type } = await searchParams;
  const selectedOffer = Array.isArray(offre) ? (offre[0] ?? "") : (offre ?? "");
  const offerTypeValue = Array.isArray(type) ? type[0] : type;
  const offerType = offerTypeValue === "group" ? "group" : "individual";

  let userName = "";
  let userEmail = "";
  let firstName = "";
  let lastName = "";
  if (process.env.BETTER_AUTH_SECRET && process.env.DATABASE_URL) {
    try {
      const headersList = await headers();
      const session = await Promise.resolve().then(() =>
        auth.api.getSession({ headers: headersList })
      ).catch(() => null);
      
      if (session?.user) {
        const nameParts = session.user.name?.trim().split(/\s+/).filter(Boolean) ?? [];
        firstName = nameParts[0] ?? "";
        lastName = nameParts.slice(1).join(" ");
        userName = [firstName, lastName].filter(Boolean).join(" ");
        userEmail = session.user.email.trim().toLowerCase();
      }
    } catch (error) {
      // Session retrieval failed, userName stays empty
    }
  }

  const greeting = userName 
    ? `${userName}, vous êtes juste à quelques clics de prendre Rendez-Vous.`
    : "Vous êtes juste à quelques clics de prendre Rendez-Vous.";

  return (
    <main className="site-shell min-h-screen bg-[linear-gradient(180deg,_#EAF3F8_0%,_#DDECF5_45%,_#C9DDEA_100%)] px-6 py-8 text-slate-800 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <SiteHeader />

        <section className="mx-auto max-w-4xl px-2 pb-10 pt-14 text-center sm:pt-16">
          <h1 className="text-4xl font-black tracking-tight text-slate-900 sm:text-5xl">
            {selectedOffer || (offerType === "individual" ? "Cours individuel" : "Cours groupe")}
          </h1>
          <p className="mx-auto mt-5 max-w-3xl text-lg leading-8 text-slate-600">
            {greeting}
          </p>
        </section>

        <ReservationForm
          selectedOffer={selectedOffer}
          offerType={offerType}
          initialFirstName={firstName}
          initialLastName={lastName}
          initialEmail={userEmail}
        />
      </div>
    </main>
  );
}