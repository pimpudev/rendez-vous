import { getSessionCookie } from "better-auth/cookies";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminSession } from "../../lib/auth-guard";
import SiteHeader from "../site-header";
import StudentDashboard from "./student-dashboard";

export default async function StudentAccountPage() {
  if (getSessionCookie(await headers()) && await getAdminSession()) {
    redirect("/admin");
  }

  return (
    <main className="site-shell min-h-screen px-6 py-8">
      <div className="mx-auto max-w-5xl">
        <SiteHeader showLanguageSelector={false} />
        <section className="py-10"><StudentDashboard /></section>
      </div>
    </main>
  );
}
