"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getWeeklyCoursesRemaining } from "../../lib/weekly-course-count";

type CourseType = "individual" | "group" | "individual_group";
type AssignmentStatus = "unassigned" | "individual_assigned" | "group_assigned";
type StudentStatus = "waitlist" | "to_validate" | "payment_pending" | "enrolled" | "paused" | "finished";
type AccessStatus = "checking" | "signed-out" | "denied" | "ready" | "error";

type Reservation = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  french_level: string | null;
  french_levels: string[];
  registration_type: 1 | 2 | 3;
  course_type: CourseType;
  assignment_status: AssignmentStatus;
  student_status: StudentStatus;
  offer: string;
  offer_details: string;
  availability_slots: string[];
  selected_group_id: string | null;
  comment: string;
  is_demo: boolean;
  created_at: string;
};

type FollowedCourse = {
  id: string;
  student_email: string;
  first_name: string;
  last_name: string;
  course_type: "individual" | "group";
  offer: string;
  offer_details: string;
  schedule_description?: string | null;
  availability_slots: string[];
  scheduled_slot: string | null;
  scheduled_start_date: string | null;
  scheduled_end_date: string | null;
  selected_group_id: string | null;
  comment: string;
  created_at: string;
};

type StudentRow = {
  key: string;
  first_name: string;
  last_name: string;
  email: string;
  is_demo: boolean;
  registrations: Reservation[];
  followed_courses: FollowedCourse[];
};

type AdminLoadResult =
  | { status: "ready"; reservations: Reservation[]; followedCourses: FollowedCourse[]; notes: Record<string, string> }
  | { status: "denied" }
  | { status: "error"; message: string };

async function postAdminAction(payload: Record<string, unknown>) {
  const response = await fetch("/api/admin/reservations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({})) as { error?: string; reservation?: Reservation };
  return { ok: response.ok, ...result };
}

async function loadAdminReservations(): Promise<AdminLoadResult> {
  const response = await fetch("/api/admin/reservations", { cache: "no-store" });
  if (response.status === 401) return { status: "denied" };
  if (!response.ok) return { status: "error", message: "Impossible de charger les données administrateur." };
  const data = await response.json() as { reservations: Reservation[]; followedCourses: FollowedCourse[]; notes: Record<string, string> };
  return { status: "ready", ...data };
}

const selectClassName =
  "min-h-10 w-full rounded-md border border-[#D6CFC2] bg-white px-3 py-2 text-sm text-[#16203F] focus:border-[#1C2C6B] focus:outline-none focus:ring-2 focus:ring-[#D9B45A]/30";
function getRequestLabel(registration: Reservation) {
  if (registration.registration_type === 1) return "Réservation de créneaux individuels";
  if (registration.registration_type === 2) return "Demande pour rejoindre un groupe existant";
  return "Demande de création d’un groupe";
}

function getGroupRequestStatusLabel(registration: Reservation) {
  if (registration.student_status === "enrolled") return "Paiement effectué";
  if (registration.student_status === "payment_pending") return "En attente de paiement";
  return "En attente de groupe";
}

function getFrenchLevelLabel(registration: Reservation) {
  const levels = registration.french_level
    ? [registration.french_level]
    : registration.french_levels;

  if (levels.length === 0) return "Non renseigné";
  return levels.map((level) => level === "COMPLETE BEGINNER" ? "Débutant complet" : level).join(", ");
}

function getRequestSchedule(registration: Reservation) {
  if (registration.availability_slots.length > 0) return registration.availability_slots.join(" · ");
  return registration.offer_details.replace(/^Disponibilités\s*:\s*/i, "").trim();
}

function getRequestStatusOptions(registration: Reservation) {
  const options: { value: StudentStatus; label: string; disabled?: boolean }[] = [
    { value: "to_validate", label: "En attente de validation" },
    { value: "payment_pending", label: "En attente de règlement" },
    { value: "paused", label: "En pause" },
  ];

  if (registration.registration_type === 3) {
    options.splice(1, 0, { value: "waitlist", label: "En attente de création de groupe" });
  }

  if (!options.some((option) => option.value === registration.student_status)) {
    const legacyStatusLabels: Record<StudentStatus, string> = {
      waitlist: "En attente de création de groupe (ancien statut)",
      to_validate: "En attente de validation",
      payment_pending: "En attente de règlement",
      enrolled: "Inscrit (ancien statut)",
      paused: "En pause",
      finished: "Terminé (ancien statut)",
    };
    options.unshift({ value: registration.student_status, label: legacyStatusLabels[registration.student_status], disabled: true });
  }

  return options;
}

function groupStudentReservations(reservations: Reservation[], followedCourses: FollowedCourse[]): StudentRow[] {
  const grouped = new Map<string, StudentRow>();
  const getStudent = (email: string, firstName: string, lastName: string, isDemo: boolean) => {
    const key = email.trim().toLocaleLowerCase();
    let student = grouped.get(key);
    if (!student) {
      student = {
        key,
        first_name: firstName,
        last_name: lastName,
        email,
        is_demo: isDemo,
        registrations: [],
        followed_courses: [],
      };
      grouped.set(key, student);
    }
    return student;
  };

  for (const reservation of reservations) {
    getStudent(reservation.email, reservation.first_name, reservation.last_name, reservation.is_demo)
      .registrations.push(reservation);
  }

  for (const course of followedCourses) {
    getStudent(course.student_email, course.first_name, course.last_name, false)
      .followed_courses.push(course);
  }

  return [...grouped.values()];
}

export default function AdminDashboard() {
  const router = useRouter();
  const [accessStatus, setAccessStatus] = useState<AccessStatus>("checking");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [followedCourses, setFollowedCourses] = useState<FollowedCourse[]>([]);
  const [selectedFinalSlots, setSelectedFinalSlots] = useState<Record<string, string>>({});
  const [selectedFinalPeriods, setSelectedFinalPeriods] = useState<Record<string, { startsOn: string; endsOn: string }>>({});
  const [coursePeriodDrafts, setCoursePeriodDrafts] = useState<Record<string, { startsOn: string; endsOn: string; scheduledSlot: string }>>({});
  const [savingCoursePeriodId, setSavingCoursePeriodId] = useState<string | null>(null);
  const [studentNotes, setStudentNotes] = useState<Record<string, string>>({});
  const [savedStudentNotes, setSavedStudentNotes] = useState<Record<string, string>>({});
  const [loginError, setLoginError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingNoteEmail, setSavingNoteEmail] = useState<string | null>(null);

  useEffect(() => {
    void refreshAdminData();
  }, []);

  async function refreshAdminData() {
    const result = await loadAdminReservations();

    if (result.status === "denied") {
      setAccessStatus("denied");
      return;
    }

    if (result.status === "error") {
      setLoginError(result.message);
      setAccessStatus("error");
      return;
    }

    setReservations(result.reservations);
    setFollowedCourses(result.followedCourses);
    setStudentNotes(result.notes);
    setSavedStudentNotes(result.notes);
    setSaveError("");

    setAccessStatus("ready");
  }

  async function updateReservation(
    reservationId: string,
    updates: Partial<Pick<Reservation, "student_status">>,
  ) {
    setSavingId(reservationId);
    setSaveError("");
    const result = await postAdminAction({ action: "update-status", id: reservationId, studentStatus: updates.student_status });
    setSavingId(null);
    if (!result.ok || !result.reservation) {
      setSaveError(result.error ?? "Modification non enregistrée. Vérifiez votre connexion puis réessayez.");
      return;
    }

    setReservations((current) => current.map((reservation) =>
      reservation.id === reservationId ? result.reservation as Reservation : reservation,
    ));
  }

  async function saveStudentNote(email: string, note: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedNote = note.trim();
    if (savedStudentNotes[normalizedEmail] === normalizedNote) return;

    setSavingNoteEmail(normalizedEmail);
    setSaveError("");
    const result = await postAdminAction({ action: "save-note", email: normalizedEmail, note: normalizedNote });
    setSavingNoteEmail(null);
    if (!result.ok) {
      setSaveError(result.error ?? "Note non enregistrée.");
      return;
    }

    setStudentNotes((current) => ({ ...current, [normalizedEmail]: normalizedNote }));
    setSavedStudentNotes((current) => ({ ...current, [normalizedEmail]: normalizedNote }));
  }

  async function finalizeRegistration(student: StudentRow, registration: Reservation) {
    const scheduledSlot = registration.registration_type === 1
      ? selectedFinalSlots[registration.id] ?? (registration.availability_slots.length === 1 ? registration.availability_slots[0] : "")
      : "";
    const period = selectedFinalPeriods[registration.id];

    if (registration.registration_type === 1 && (!scheduledSlot || !period?.startsOn || !period.endsOn || period.endsOn < period.startsOn)) {
      setSaveError("Choisissez un créneau et une période de début et de fin avant de finaliser l’inscription.");
      return;
    }

    const confirmed = window.confirm(
      `Finaliser l’inscription de ${student.first_name} ${student.last_name} à « ${registration.offer} »${scheduledSlot ? ` pour le créneau ${scheduledSlot}, du ${period.startsOn} au ${period.endsOn}` : ""} ? La demande sera retirée et le cours ajouté aux cours suivis.`,
    );
    if (!confirmed) return;

    setSavingId(registration.id);
    setSaveError("");
    const result = await postAdminAction({
      action: "finalize",
      id: registration.id,
      scheduledSlot,
      startsOn: period?.startsOn ?? null,
      endsOn: period?.endsOn ?? null,
    });
    setSavingId(null);
    if (!result.ok) {
      setSaveError(result.error ?? "Finalisation impossible.");
      return;
    }
    await refreshAdminData();
  }

  async function saveFollowedCoursePeriod(course: FollowedCourse) {
    const period = coursePeriodDrafts[course.id];
    if (!period?.startsOn || !period.endsOn || period.endsOn < period.startsOn) {
      setSaveError("Choisissez une période de début et de fin valide.");
      return;
    }
    if (savingCoursePeriodId) return;

    setSavingCoursePeriodId(course.id);
    setSaveError("");
    const result = await postAdminAction({
      action: "update-course-period",
      id: course.id,
      slot: period.scheduledSlot,
      startsOn: period.startsOn,
      endsOn: period.endsOn,
    });
    setSavingCoursePeriodId(null);
    if (!result.ok) {
      setSaveError(`Impossible d’enregistrer la période : ${result.error ?? "erreur inconnue"}`);
      return;
    }

    setFollowedCourses((current) => current.map((item) => item.id === course.id
      ? { ...item, scheduled_slot: period.scheduledSlot, scheduled_start_date: period.startsOn, scheduled_end_date: period.endsOn }
      : item));
    setCoursePeriodDrafts((current) => {
      const next = { ...current };
      delete next[course.id];
      return next;
    });
  }

  async function deleteStudent(student: StudentRow) {
    const recordCount = student.registrations.length + student.followed_courses.length;
    const recordLabel = recordCount > 1 ? "cours et demandes" : "cours ou demande";
    const confirmed = window.confirm(
      `Supprimer ${student.first_name} ${student.last_name}, sa note et ses ${recordCount} ${recordLabel} ? Cette action est définitive.`,
    );

    if (!confirmed) return;

    const savingKey = `student:${student.key}`;
    setSavingId(savingKey);
    setSaveError("");
    const result = await postAdminAction({ action: "delete-student", email: student.key });
    setSavingId(null);
    if (!result.ok) {
      setSaveError(result.error ?? "Suppression non effectuée.");
      return;
    }

    setReservations((current) => current.filter((reservation) => reservation.email.trim().toLowerCase() !== student.key));
    setFollowedCourses((current) => current.filter((course) => course.student_email !== student.key));
    setStudentNotes((current) => Object.fromEntries(Object.entries(current).filter(([email]) => email !== student.key)));
    setSavedStudentNotes((current) => Object.fromEntries(Object.entries(current).filter(([email]) => email !== student.key)));
  }

  async function deleteRegistration(student: StudentRow, registration: Reservation) {
    const confirmed = window.confirm(
      `Supprimer le cours « ${registration.offer} » de ${student.first_name} ${student.last_name} ? Ses autres inscriptions seront conservées.`,
    );

    if (!confirmed) return;

    const savingKey = `student:${student.key}`;
    setSavingId(savingKey);
    setSaveError("");
    const result = await postAdminAction({ action: "delete-reservation", id: registration.id });
    setSavingId(null);
    if (!result.ok) {
      setSaveError(result.error ?? "Suppression du cours impossible.");
      return;
    }

    setReservations((current) => current.filter((reservation) => reservation.id !== registration.id));
  }

  async function handleLogout() {
    await fetch("/api/auth/sign-out", { method: "POST" });
    setReservations([]);
    setAccessStatus("signed-out");
    router.push("/admin/login");
  }

  if (accessStatus === "checking") {
    return <p role="status" className="py-12 text-center text-slate-600">Vérification de l’accès…</p>;
  }

  if (accessStatus === "signed-out" || accessStatus === "denied" || accessStatus === "error") {
    return (
      <section className="mx-auto mb-16 max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <h1 className="text-2xl font-bold text-slate-900">Session administrateur</h1>
        {accessStatus === "denied" && (
          <p role="alert" className="mt-4 text-sm font-semibold text-red-700">Ce compte n’a pas les droits administrateur.</p>
        )}
        {loginError && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{loginError}</p>}
        <Link href="/admin/login" className="mt-6 inline-flex font-semibold text-red-700 underline decoration-red-300 underline-offset-4">Se connecter</Link>
      </section>
    );
  }

  const students = groupStudentReservations(reservations, followedCourses);
  const requestsInProgress = reservations.filter((registration) => registration.student_status !== "enrolled" && registration.student_status !== "finished").length;

  return (
    <section className="mx-auto mb-16 max-w-6xl">
      <div className="mb-8 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4">
        <div aria-hidden="true" />
        <div className="text-center">
          <h1 className="text-3xl font-light tracking-tight text-[#16203F] sm:text-4xl">Étudiants · Administration</h1>
        </div>
        {accessStatus === "ready" && (
          <button type="button" onClick={handleLogout} className="justify-self-end text-sm font-semibold text-[#16203F] underline decoration-[#D6CFC2] underline-offset-4 hover:text-[#2C3E86]">
            Se déconnecter
          </button>
        )}
      </div>


      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-600">Étudiants</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{students.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-600">Demandes en cours</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{requestsInProgress}</p>
        </div>
      </div>

      {saveError && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">{saveError}</p>}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[1320px] border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="px-4 py-3">Nom</th>
              <th scope="col" className="px-4 py-3">Prénom</th>
              <th scope="col" className="px-4 py-3">Demandes de réservation</th>
              <th scope="col" className="px-4 py-3">Cours suivis</th>
              <th scope="col" className="px-4 py-3">Note étudiant</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {students.map((student) => {
              const isSaving = savingId === `student:${student.key}` || student.registrations.some((registration) => savingId === registration.id);
              const isSavingNote = savingNoteEmail === student.key;
              const pendingRequests = student.registrations.filter((registration) => registration.student_status !== "enrolled" && registration.student_status !== "finished");
              const followedOffers = student.followed_courses;

              return (
                <tr key={student.key} className="align-top">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-slate-900">{student.last_name}</p>
                    {student.is_demo && <span className="mt-1 inline-flex rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">Démo</span>}
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void deleteStudent(student)}
                      className="mt-2 block text-xs font-semibold text-red-700 underline decoration-red-300 underline-offset-2 disabled:cursor-wait disabled:opacity-50"
                    >
                      Supprimer
                    </button>
                  </td>
                  <td className="px-4 py-4 text-slate-700">
                    <p className="font-semibold text-slate-900">{student.first_name}</p>
                    <a href={`mailto:${student.email}`} className="mt-1 inline-block text-xs text-slate-500 underline decoration-[#D6CFC2] underline-offset-2 hover:text-[#2C3E86]">{student.email}</a>
                  </td>
                  <td className="min-w-64 px-4 py-4">
                    <div className="space-y-4">
                      {pendingRequests.length === 0 && <p className="text-sm text-slate-500">Aucune demande en attente.</p>}
                      {pendingRequests.map((registration) => (
                        <div key={registration.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                          <span className={`inline-flex rounded-full px-2 py-1 text-[11px] font-bold ${registration.registration_type === 1 ? "bg-blue-100 text-blue-800" : "bg-red-100 text-red-800"}`}>
                            {registration.registration_type === 1 ? "INDIVIDUEL" : "GROUPE"}
                          </span>
                          <h4 className="mt-2 text-base font-bold text-slate-900">{registration.offer}</h4>
                          {registration.registration_type !== 1 && <p className="mt-1 text-sm font-semibold text-slate-700">{getRequestLabel(registration)}</p>}
                          <div className="mb-3 rounded-md bg-white px-3 py-2">
                            <p className="text-xs font-semibold text-slate-500">Créneau horaire</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-slate-800">{getRequestSchedule(registration) || "À préciser"}</p>
                          </div>
                          <div className="mb-3 rounded-md bg-white px-3 py-2">
                            <p className="text-xs font-semibold text-slate-500">Niveau de français sélectionné</p>
                            <p className="mt-1 text-sm font-medium text-slate-800">{getFrenchLevelLabel(registration)}</p>
                          </div>
                          {registration.comment.trim() && (
                            <div className="mb-3 rounded-md bg-white px-3 py-2">
                              <p className="text-xs font-semibold text-slate-500">Commentaire de l’étudiant</p>
                              <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-slate-800">{registration.comment}</p>
                            </div>
                          )}
                          {registration.registration_type === 1 && (
                            <label className="mb-3 block text-xs font-semibold text-slate-600">
                              Créneau individuel à réserver
                              <select
                                aria-label={`Créneau individuel à réserver pour ${registration.offer} de ${student.first_name} ${student.last_name}`}
                                value={selectedFinalSlots[registration.id] ?? (registration.availability_slots.length === 1 ? registration.availability_slots[0] : "")}
                                disabled={isSaving}
                                onChange={(event) => setSelectedFinalSlots((current) => ({ ...current, [registration.id]: event.target.value }))}
                                className={`${selectClassName} mt-1`}
                              >
                                <option value="">Choisir un créneau</option>
                                {registration.availability_slots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                              </select>
                            </label>
                          )}
                          {registration.registration_type === 1 && (
                            <div className="mb-3 grid grid-cols-2 gap-3">
                              <label className="text-xs font-semibold text-slate-600">
                                Début du cours
                                <input
                                  type="date"
                                  required
                                  aria-label={`Début du cours individuel de ${student.first_name} ${student.last_name}`}
                                  value={selectedFinalPeriods[registration.id]?.startsOn ?? ""}
                                  disabled={isSaving}
                                  onChange={(event) => setSelectedFinalPeriods((current) => ({ ...current, [registration.id]: { startsOn: event.target.value, endsOn: current[registration.id]?.endsOn ?? "" } }))}
                                  className={`${selectClassName} mt-1`}
                                />
                              </label>
                              <label className="text-xs font-semibold text-slate-600">
                                Fin du cours
                                <input
                                  type="date"
                                  required
                                  min={selectedFinalPeriods[registration.id]?.startsOn}
                                  aria-label={`Fin du cours individuel de ${student.first_name} ${student.last_name}`}
                                  value={selectedFinalPeriods[registration.id]?.endsOn ?? ""}
                                  disabled={isSaving}
                                  onChange={(event) => setSelectedFinalPeriods((current) => ({ ...current, [registration.id]: { startsOn: current[registration.id]?.startsOn ?? "", endsOn: event.target.value } }))}
                                  className={`${selectClassName} mt-1`}
                                />
                              </label>
                            </div>
                          )}
                          {registration.registration_type === 1 ? (
                            <label className="block text-xs font-semibold text-slate-600">
                              Statut de la demande
                              <select
                                aria-label={`Statut de la demande ${registration.offer} de ${student.first_name} ${student.last_name}`}
                                value={registration.student_status}
                                disabled={isSaving}
                                onChange={(event) => void updateReservation(registration.id, { student_status: event.target.value as StudentStatus })}
                                className={`${selectClassName} mt-1`}
                              >
                                {getRequestStatusOptions(registration).map((option) => (
                                  <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
                                ))}
                              </select>
                            </label>
                          ) : (
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#F1EEE7] px-3 py-2">
                              <span className="text-xs font-semibold text-[#72520F]">Statut : {getGroupRequestStatusLabel(registration)}</span>
                              <Link href="/admin/groupes" className="text-xs font-semibold text-[#16203F] underline underline-offset-2 hover:text-[#2C3E86]">Gérer dans Groupes</Link>
                            </div>
                          )}
                          <div className="mt-3 grid gap-2">
                            {registration.registration_type === 1 && (
                              <button
                                type="button"
                                disabled={isSaving || (!(selectedFinalSlots[registration.id] ?? (registration.availability_slots.length === 1 ? registration.availability_slots[0] : "")) || !selectedFinalPeriods[registration.id]?.startsOn || !selectedFinalPeriods[registration.id]?.endsOn || selectedFinalPeriods[registration.id].endsOn < selectedFinalPeriods[registration.id].startsOn)}
                                onClick={() => void finalizeRegistration(student, registration)}
                                className="min-h-10 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-50"
                              >
                                Finaliser l’inscription
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => void deleteRegistration(student, registration)}
                              className="min-h-10 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-50"
                            >
                              Supprimer la demande
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="min-w-72 px-4 py-4">
                    <div className="space-y-4">
                      {followedOffers.length === 0 && <p className="text-sm text-slate-500">Aucun cours finalisé.</p>}
                      {followedOffers.map((course) => (
                        <div key={course.id} className="border-b border-slate-200 pb-3 last:border-0 last:pb-0">
                          <p className="font-semibold text-slate-900">{course.offer} · {course.course_type === "individual" ? "Individuel" : "Groupe"}</p>
                          {(() => {
                            const remaining = getWeeklyCoursesRemaining(course.scheduled_slot ?? course.schedule_description ?? "", course.scheduled_start_date, course.scheduled_end_date);
                            return <p className="mt-1 text-sm font-semibold text-emerald-800">{remaining === null ? "Période à définir" : `${remaining} cours restants`}</p>;
                          })()}
                          {course.course_type === "individual" && (!course.scheduled_slot || !course.scheduled_start_date || !course.scheduled_end_date) && (
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                              {!course.scheduled_slot && (
                                <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Créneau confirmé
                                  <select
                                    value={coursePeriodDrafts[course.id]?.scheduledSlot ?? course.availability_slots[0] ?? ""}
                                    onChange={(event) => setCoursePeriodDrafts((current) => ({ ...current, [course.id]: { startsOn: current[course.id]?.startsOn ?? "", endsOn: current[course.id]?.endsOn ?? "", scheduledSlot: event.target.value } }))}
                                    className={`${selectClassName} mt-1`}
                                  >
                                    <option value="">Choisir un créneau proposé</option>
                                    {course.availability_slots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                                  </select>
                                </label>
                              )}
                              <label className="text-xs font-semibold text-slate-600">Début
                                <input
                                  type="date"
                                  value={coursePeriodDrafts[course.id]?.startsOn ?? ""}
                                  onChange={(event) => setCoursePeriodDrafts((current) => ({ ...current, [course.id]: { startsOn: event.target.value, endsOn: current[course.id]?.endsOn ?? "", scheduledSlot: current[course.id]?.scheduledSlot ?? course.scheduled_slot ?? course.availability_slots[0] ?? "" } }))}
                                  className={`${selectClassName} mt-1`}
                                />
                              </label>
                              <label className="text-xs font-semibold text-slate-600">Fin
                                <input
                                  type="date"
                                  min={coursePeriodDrafts[course.id]?.startsOn}
                                  value={coursePeriodDrafts[course.id]?.endsOn ?? ""}
                                  onChange={(event) => setCoursePeriodDrafts((current) => ({ ...current, [course.id]: { startsOn: current[course.id]?.startsOn ?? "", endsOn: event.target.value, scheduledSlot: current[course.id]?.scheduledSlot ?? course.scheduled_slot ?? course.availability_slots[0] ?? "" } }))}
                                  className={`${selectClassName} mt-1`}
                                />
                              </label>
                              <button
                                type="button"
                                disabled={savingCoursePeriodId === course.id || !(coursePeriodDrafts[course.id]?.scheduledSlot ?? course.scheduled_slot ?? course.availability_slots[0]) || !coursePeriodDrafts[course.id]?.startsOn || !coursePeriodDrafts[course.id]?.endsOn || coursePeriodDrafts[course.id].endsOn < coursePeriodDrafts[course.id].startsOn}
                                onClick={() => void saveFollowedCoursePeriod(course)}
                                className="min-h-9 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:col-span-2"
                              >
                                {savingCoursePeriodId === course.id ? "Enregistrement…" : "Enregistrer la période"}
                              </button>
                            </div>
                          )}
                          <p className="mt-1 text-sm leading-6 text-slate-600">
                            {course.scheduled_slot
                              ? course.scheduled_slot
                              : course.availability_slots.length > 0
                              ? course.availability_slots.join(" · ")
                              : course.offer_details || "Créneau à préciser"}
                          </p>
                          {course.scheduled_start_date && course.scheduled_end_date && (
                            <p className="mt-1 text-xs font-medium text-slate-500">Du {course.scheduled_start_date} au {course.scheduled_end_date}</p>
                          )}
                          {course.comment.trim() && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{course.comment}</p>}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="min-w-56 px-4 py-4">
                    <label className="block text-xs font-semibold text-slate-600">
                      Note interne sur l’étudiant
                      <textarea
                        aria-label={`Note étudiant ${student.first_name} ${student.last_name}`}
                        value={studentNotes[student.key] ?? ""}
                        rows={4}
                        disabled={isSavingNote}
                        onChange={(event) => setStudentNotes((current) => ({ ...current, [student.key]: event.target.value }))}
                        onBlur={(event) => void saveStudentNote(student.email, event.currentTarget.value)}
                        className={`${selectClassName} mt-2`}
                      />
                    </label>
                    {isSavingNote && <p role="status" className="mt-1 text-xs text-slate-500">Enregistrement…</p>}
                  </td>
                </tr>
              );
            })}
            {students.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-slate-600">Aucun étudiant pour le moment.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Link href="/admin" className="mt-8 inline-flex font-semibold text-red-700 underline decoration-red-300 underline-offset-4">
        Retour aux sections
      </Link>
    </section>
  );
}