import SiteHeader from "../site-header";
import StudentDashboard from "./student-dashboard";

export default function StudentAccountPage() {
  return (
    <main className="site-shell min-h-screen px-6 py-8">
      <div className="mx-auto max-w-5xl">
        <SiteHeader showLanguageSelector={false} />
        <section className="py-10"><StudentDashboard /></section>
      </div>
    </main>
  );
}
