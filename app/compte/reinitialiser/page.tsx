import AccountPanel from "../account-panel";
import SiteHeader from "../../site-header";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const params = await searchParams;
  const resetToken = Array.isArray(params.token) ? params.token[0] ?? "" : params.token ?? "";
  return (
    <main className="site-shell min-h-screen px-6 py-8">
      <div className="mx-auto max-w-5xl">
        <SiteHeader showLanguageSelector={false} />
        <section className="mx-auto max-w-md py-12">
          <AccountPanel mode="reset" resetToken={resetToken} />
        </section>
      </div>
    </main>
  );
}
