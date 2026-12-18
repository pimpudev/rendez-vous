import AdminDashboard from "../admin-dashboard";
import AdminHeader from "../admin-header";

export default function StudentsAdminPage() {
  return (
    <main className="admin-shell site-shell min-h-screen bg-[#FAF8F4] px-4 py-6 text-[#16203F] sm:px-8 sm:py-8">
      <div className="mx-auto max-w-[1440px]">
        <AdminHeader showSignOut={false} />
        <AdminDashboard />
      </div>
    </main>
  );
}