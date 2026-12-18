import AdminHeader from "../admin-header";
import AdminLoginForm from "./login-form";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  const returnTo = Array.isArray(next) ? (next[0] ?? "/admin") : (next ?? "/admin");

  return (
    <main className="admin-shell site-shell min-h-screen bg-[#FAF8F4] px-4 py-6 text-[#16203F] sm:px-8 sm:py-8">
      <div className="mx-auto max-w-[1440px]">
        <AdminHeader showSignOut={false} />
        <section className="mx-auto max-w-md pb-20 pt-12 sm:pt-16">
          <h1 className="text-center text-3xl font-light tracking-tight text-[#16203F] sm:text-4xl">Administration</h1>
          <h2 className="mt-3 text-center text-xl font-medium text-[#555A6B]">Connexion</h2>
          <div className="mt-8 border border-[#E4E0D8] bg-white p-6 sm:p-8">
            <AdminLoginForm
              returnTo={returnTo}
              adminUsername={process.env.ADMIN_USERNAME?.trim() || "admin"}
              adminEmail={process.env.ADMIN_LOGIN_EMAIL?.trim().toLowerCase() || ""}
            />
          </div>
        </section>
      </div>
    </main>
  );
}
