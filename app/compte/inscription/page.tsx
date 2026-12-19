import AccountPanel from "../account-panel";
import SiteHeader from "../../site-header";

export default async function AccountSignupPage({ searchParams }: { searchParams: Promise<{ callbackURL?: string | string[]; notice?: string | string[] }> }) {
  const params = await searchParams;
  const returnTo = Array.isArray(params.callbackURL) ? params.callbackURL[0] ?? "" : params.callbackURL ?? "";
  const reservationNotice = (Array.isArray(params.notice) ? params.notice[0] : params.notice) === "reservation";

  return (
    <main className="site-shell min-h-screen px-6 py-8">
      <div className="mx-auto max-w-5xl">
        <SiteHeader />
        <section className="mx-auto max-w-md py-12"><AccountPanel mode="signup" returnTo={returnTo} reservationNotice={reservationNotice} /></section>
      </div>
    </main>
  );
}
