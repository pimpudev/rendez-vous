"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "../../lib/auth-client";
import { useSiteLanguage } from "../site-language";

const dashboardText = {
  fr: {
    loading: "Chargement de votre compte…", hello: "Bonjour", student: "étudiant", signOut: "Se déconnecter", viewOffers: "Consulter les offres",
    courses: "Mes cours", noCourses: "Aucun cours confirmé pour le moment.", schedule: "Horaire",
    requests: "Mes demandes", noRequests: "Aucune demande pour le moment.", status: "Statut",
    statuses: { waitlist: "Liste d’attente", to_validate: "À valider", payment_pending: "Paiement en attente", paused: "En pause", finished: "Terminé", enrolled: "Inscrit" },
  },
  en: {
    loading: "Loading your account…", hello: "Hello", student: "student", signOut: "Sign out", viewOffers: "Browse offers",
    courses: "My courses", noCourses: "No confirmed courses yet.", schedule: "Schedule",
    requests: "My requests", noRequests: "No requests yet.", status: "Status",
    statuses: { waitlist: "Waitlist", to_validate: "Awaiting review", payment_pending: "Payment pending", paused: "Paused", finished: "Finished", enrolled: "Enrolled" },
  },
  es: {
    loading: "Cargando tu cuenta…", hello: "Hola", student: "estudiante", signOut: "Cerrar sesión", viewOffers: "Consultar ofertas",
    courses: "Mis cursos", noCourses: "Todavía no hay cursos confirmados.", schedule: "Horario",
    requests: "Mis solicitudes", noRequests: "Todavía no hay solicitudes.", status: "Estado",
    statuses: { waitlist: "Lista de espera", to_validate: "Pendiente de revisión", payment_pending: "Pago pendiente", paused: "En pausa", finished: "Finalizado", enrolled: "Inscrito" },
  },
} as const;

type Reservation = {
  id: string;
  offer: string;
  offer_details: string;
  registration_type: number;
  student_status: string;
  created_at: string;
};

type Course = {
  id: string;
  course_type: "individual" | "group";
  offer: string;
  offer_details: string;
  scheduled_slot: string | null;
  scheduled_start_date: string | null;
  scheduled_end_date: string | null;
};

export default function StudentDashboard() {
  const router = useRouter();
  const text = dashboardText[useSiteLanguage()];
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetch("/api/student/profile", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) {
          router.replace("/compte/connexion");
          return null;
        }
        if (!response.ok) return null;
        return await response.json() as { user: { name: string; email: string }; reservations: Reservation[]; courses: Course[] };
      })
      .then((data) => {
        if (!data) return;
        setName(data.user.name);
        setEmail(data.user.email);
        setReservations(data.reservations);
        setCourses(data.courses);
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function signOut() {
    await authClient.signOut();
    router.replace("/");
    router.refresh();
  }

  if (loading) return <p role="status">{text.loading}</p>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900">{text.hello}, {name || text.student}</h1>
          <p className="mt-1 text-sm text-slate-600">{email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/offres" className="inline-flex min-h-11 items-center justify-center rounded-full bg-red-600 px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-red-500">
            {text.viewOffers}
          </Link>
          <button type="button" onClick={signOut} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800">
            {text.signOut}
          </button>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-black text-slate-900">{text.courses}</h2>
        {courses.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">{text.noCourses}</p>
        ) : courses.map((course) => (
          <article key={course.id} className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900">{course.offer}</h3>
            <p className="mt-1 text-sm text-slate-600">{course.offer_details}</p>
            {course.scheduled_slot && <p className="mt-2 text-sm">{text.schedule} : {course.scheduled_slot}</p>}
          </article>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-black text-slate-900">{text.requests}</h2>
        {reservations.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">{text.noRequests}</p>
        ) : reservations.map((reservation) => (
          <article key={reservation.id} className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900">{reservation.offer}</h3>
            <p className="mt-1 text-sm text-slate-600">{reservation.offer_details}</p>
            <p className="mt-2 text-sm">{text.status} : {text.statuses[reservation.student_status as keyof typeof text.statuses] ?? reservation.student_status}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
