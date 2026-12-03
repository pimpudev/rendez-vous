"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../../lib/auth-client";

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

  if (loading) return <p role="status">Chargement de votre compte…</p>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900">Bonjour, {name || "étudiant"}</h1>
          <p className="mt-1 text-sm text-slate-600">{email}</p>
        </div>
        <button type="button" onClick={signOut} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800">
          Se déconnecter
        </button>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-black text-slate-900">Mes cours</h2>
        {courses.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">Aucun cours confirmé pour le moment.</p>
        ) : courses.map((course) => (
          <article key={course.id} className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900">{course.offer}</h3>
            <p className="mt-1 text-sm text-slate-600">{course.offer_details}</p>
            {course.scheduled_slot && <p className="mt-2 text-sm">Horaire : {course.scheduled_slot}</p>}
          </article>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-black text-slate-900">Mes demandes</h2>
        {reservations.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">Aucune demande pour le moment.</p>
        ) : reservations.map((reservation) => (
          <article key={reservation.id} className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900">{reservation.offer}</h3>
            <p className="mt-1 text-sm text-slate-600">{reservation.offer_details}</p>
            <p className="mt-2 text-sm">Statut : {reservation.student_status}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
