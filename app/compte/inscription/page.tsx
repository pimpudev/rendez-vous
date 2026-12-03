import AccountPanel from "../account-panel";
import SiteHeader from "../../site-header";

export default function AccountSignupPage() {
  return (
    <main className="site-shell min-h-screen px-6 py-8">
      <div className="mx-auto max-w-5xl">
        <SiteHeader showLanguageSelector={false} />
        <section className="mx-auto max-w-md py-12"><AccountPanel mode="signup" /></section>
      </div>
    </main>
  );
}
