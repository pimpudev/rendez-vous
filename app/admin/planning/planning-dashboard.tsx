"use client";

import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { addYears, format } from "date-fns";
import { getSupabaseClient } from "../../../lib/supabase";
import AnnualCalendar, { type AvailabilityClosure, type AvailabilityPeriod, type PendingAvailabilityChange } from "./annual-calendar";

const weekdays = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];

type AccessStatus = "checking" | "signed-out" | "ready" | "denied" | "error" | "unconfigured";
type ReservedIndividualCourse = {
  id: string;
  student_email: string;
  first_name: string;
  last_name: string;
  offer: string;
  scheduled_slot: string;
  scheduled_start_date: string | null;
  scheduled_end_date: string | null;
};
type IndividualCourseRecord = Omit<ReservedIndividualCourse, "scheduled_slot"> & {
  scheduled_slot: string | null;
  scheduled_start_date: string | null;
  scheduled_end_date: string | null;
  availability_slots: string[];
};
type ReservedGroupCourse = {
  id: string;
  student_email: string;
  first_name: string;
  last_name: string;
  offer: string;
  offer_details: string;
  scheduled_start_date: string | null;
  scheduled_end_date: string | null;
};
type ScheduledGroup = {
  id: string;
  offer: string;
  group_name: string;
  schedule_description: string;
  scheduled_slot: string | null;
  starts_on: string | null;
  ends_on: string | null;
};

type PlanningDataResult =
  | { error: string }
  | { error: null; availableSlots: AvailabilityPeriod[]; closures: AvailabilityClosure[]; reservedIndividualCourses: ReservedIndividualCourse[]; reservedGroupCourses: ReservedGroupCourse[]; scheduledGroups: ScheduledGroup[] };

async function loadPlanningData(supabase: SupabaseClient): Promise<PlanningDataResult> {
  const [
    { data: slotData, error: slotsError },
    { data: closureData, error: closuresError },
    { data: individualCourses, error: individualCoursesError },
    { data: groupCourses, error: groupCoursesError },
    { data: scheduledGroups, error: scheduledGroupsError },
  ] = await Promise.all([
    supabase.from("teacher_availability_slots").select("slot, starts_on, ends_on").order("slot"),
    supabase.from("teacher_availability_closures").select("id, slot, starts_on, ends_on").order("starts_on"),
    supabase
      .from("student_courses")
      .select("id, student_email, first_name, last_name, offer, scheduled_slot, scheduled_start_date, scheduled_end_date, availability_slots")
      .eq("course_type", "individual")
      .order("created_at", { ascending: false }),
    supabase
      .from("student_courses")
      .select("id, student_email, first_name, last_name, offer, offer_details, scheduled_start_date, scheduled_end_date")
      .eq("course_type", "group")
      .not("selected_group_id", "is", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("course_groups")
      .select("id, offer, group_name, schedule_description, scheduled_slot, starts_on, ends_on")
      .order("created_at", { ascending: false }),
  ]);

  if (slotsError || closuresError || individualCoursesError || groupCoursesError || scheduledGroupsError) {
    return { error: "Impossible de charger le planning. Vérifiez que les migrations Supabase du planning annuel et des fermetures sont appliquées." };
  }

  const reservedIndividualCourses = ((individualCourses ?? []) as IndividualCourseRecord[]).flatMap((course) => {
    const slots = course.scheduled_slot ? [course.scheduled_slot] : course.availability_slots;
    return slots.map((scheduled_slot) => ({ ...course, id: `${course.id}:${scheduled_slot}`, scheduled_slot }));
  });

  return {
    error: null,
    availableSlots: (slotData ?? []).map((row) => ({ slot: row.slot as string, starts_on: row.starts_on as string | null, ends_on: row.ends_on as string | null })),
    closures: (closureData ?? []) as AvailabilityClosure[],
    reservedIndividualCourses,
    reservedGroupCourses: (groupCourses ?? []) as ReservedGroupCourse[],
    scheduledGroups: (scheduledGroups ?? []) as ScheduledGroup[],
  };
}

export default function PlanningDashboard() {
  const [accessStatus, setAccessStatus] = useState<AccessStatus>(() =>
    getSupabaseClient() ? "checking" : "unconfigured",
  );
  const [availableSlots, setAvailableSlots] = useState<AvailabilityPeriod[]>([]);
  const [closures, setClosures] = useState<AvailabilityClosure[]>([]);
  const [reservedIndividualCourses, setReservedIndividualCourses] = useState<ReservedIndividualCourse[]>([]);
  const [reservedGroupCourses, setReservedGroupCourses] = useState<ReservedGroupCourse[]>([]);
  const [scheduledGroups, setScheduledGroups] = useState<ScheduledGroup[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [pendingChanges, setPendingChanges] = useState<Record<string, PendingAvailabilityChange>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [calendarView, setCalendarView] = useState<"week" | "month" | "year">("week");
  const [editingSlot, setEditingSlot] = useState<string | null>(null);
  const [editingAction, setEditingAction] = useState<"open" | "close" | null>(null);
  const [draftPeriod, setDraftPeriod] = useState({ startsOn: "", endsOn: "" });

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let isActive = true;
    const loadAdminSlots = async (client: SupabaseClient, userId: string) => {
      const { data: membership, error: membershipError } = await client
        .from("admin_users")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (!isActive) return;
      if (membershipError) {
        setErrorMessage("Impossible de vérifier les droits administrateur.");
        setAccessStatus("error");
        return;
      }
      if (!membership) {
        await client.auth.signOut();
        setAccessStatus("denied");
        return;
      }

      const planningData = await loadPlanningData(client);
      if (!isActive) return;
      if (planningData.error !== null) {
        setErrorMessage(planningData.error);
        setAccessStatus("error");
        return;
      }

      setAvailableSlots(planningData.availableSlots);
      setClosures(planningData.closures);
      setReservedIndividualCourses(planningData.reservedIndividualCourses);
      setReservedGroupCourses(planningData.reservedGroupCourses);
      setScheduledGroups(planningData.scheduledGroups);
      setAccessStatus("ready");
    };

    const initialize = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!isActive) return;
      if (error) {
        setErrorMessage("Impossible de vérifier la session administrateur.");
        setAccessStatus("error");
      } else if (!data.session) {
        setAccessStatus("signed-out");
      } else {
        await loadAdminSlots(supabase, data.session.user.id);
      }
    };

    void initialize();
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (accessStatus !== "ready") return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const reloadPlanning = async () => {
      const planningData = await loadPlanningData(supabase);
      if (planningData.error !== null) return;
      setAvailableSlots(planningData.availableSlots);
      setClosures(planningData.closures);
      setReservedIndividualCourses(planningData.reservedIndividualCourses);
      setReservedGroupCourses(planningData.reservedGroupCourses);
      setScheduledGroups(planningData.scheduledGroups);
    };

    const channel = supabase
      .channel("admin-teacher-availability")
      .on("postgres_changes", { event: "*", schema: "public", table: "teacher_availability_slots" }, () => void reloadPlanning())
      .on("postgres_changes", { event: "*", schema: "public", table: "student_courses" }, () => void reloadPlanning())
      .on("postgres_changes", { event: "*", schema: "public", table: "course_groups" }, () => void reloadPlanning())
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [accessStatus]);

  const pendingCount = Object.keys(pendingChanges).length;

  function toggleSlot(slot: string, currentlyOpen: boolean, date: Date) {
    if (isSaving) return;
    setSuccessMessage("");
    setEditingAction(currentlyOpen ? "close" : "open");
    setEditingSlot(slot);
    const dateValue = format(date, "yyyy-MM-dd");
    const existingPeriod = availableSlots.find((availability) => availability.slot === slot);
    const activeClosure = closures.find((closure) => closure.slot === slot && closure.starts_on <= dateValue && closure.ends_on >= dateValue);
    const today = format(new Date(), "yyyy-MM-dd");
    setDraftPeriod({
      startsOn: currentlyOpen ? dateValue : activeClosure?.starts_on ?? existingPeriod?.starts_on ?? today,
      endsOn: currentlyOpen ? dateValue : activeClosure?.ends_on ?? existingPeriod?.ends_on ?? format(addYears(new Date(), 1), "yyyy-MM-dd"),
    });
  }

  function confirmSlotChange() {
    if (!editingSlot) return;
    if (!draftPeriod.startsOn || !draftPeriod.endsOn || draftPeriod.endsOn < draftPeriod.startsOn) {
      setErrorMessage("Choisissez une période de dates valide pour ce créneau.");
      return;
    }
    setPendingChanges((current) => ({
      ...current,
      [editingSlot]: { action: editingAction ?? "open", ...draftPeriod },
    }));
    setEditingSlot(null);
    setEditingAction(null);
    setErrorMessage("");
  }

  async function savePendingChanges() {
    const supabase = getSupabaseClient();
    if (!supabase || isSaving || pendingCount === 0) return;

    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const results = await Promise.all(Object.entries(pendingChanges).map(([slot, change]) =>
      supabase.rpc(change.action === "close" ? "admin_close_teacher_availability" : "admin_open_teacher_availability", {
        p_slot: slot,
        p_starts_on: change.startsOn,
        p_ends_on: change.endsOn,
      }),
    ));

    if (results.some((result) => Boolean(result.error))) {
      const error = results.find((result) => result.error)?.error;
      setErrorMessage(error?.message.includes("overlap")
        ? "Cette période chevauche un cours déjà réservé. Choisissez d’autres dates."
        : `Impossible d’enregistrer les modifications : ${error?.message ?? "erreur inconnue"}`);
      const planningData = await loadPlanningData(supabase);
      if (planningData.error === null) {
        setAvailableSlots(planningData.availableSlots);
        setClosures(planningData.closures);
      }
    } else {
      const planningData = await loadPlanningData(supabase);
      if (planningData.error === null) {
        setAvailableSlots(planningData.availableSlots);
        setClosures(planningData.closures);
      }
      setPendingChanges({});
      setSuccessMessage("Les modifications ont été enregistrées.");
    }
    setIsSaving(false);
  }

  if (accessStatus !== "ready") {
    return (
      <section className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {accessStatus === "checking" && <p role="status" className="text-sm text-slate-600">Vérification de l’accès administrateur…</p>}
        {accessStatus === "signed-out" && <Link href="/admin/login" className="font-semibold text-red-700 underline decoration-red-300 underline-offset-4">Se connecter</Link>}
        {accessStatus === "unconfigured" && <p role="alert" className="text-sm text-red-700">Supabase n’est pas configuré pour gérer le planning.</p>}
        {accessStatus === "denied" && <p role="alert" className="text-sm text-red-700">Ce compte ne dispose pas des droits administrateur.</p>}
        {accessStatus === "error" && <p role="alert" className="text-sm text-red-700">{errorMessage}</p>}
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Planning annuel</h2>
          <p className="mt-2 text-sm text-slate-600">Les cours et ouvertures récurrents sont affichés entre leurs dates de début et de fin.</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-slate-600" aria-label="Légende du planning">
        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-emerald-600" />Créneau ouvert pour tous les cours</span>
        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-amber-300" />Cours individuel réservé</span>
        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-sky-500" />Cours en groupe réservé</span>
      </div>
      {errorMessage && <p role="alert" className="mt-4 text-sm text-red-700">{errorMessage}</p>}
      {successMessage && <p role="status" className="mt-4 text-sm font-medium text-emerald-700">{successMessage}</p>}
      <p className="mt-4 text-sm text-slate-600">Clique sur un créneau fermé pour choisir sa période de récurrence hebdomadaire.</p>
      <div className="mt-4 overflow-x-auto">
        <AnnualCalendar
          date={calendarDate}
          view={calendarView}
          onDateChange={setCalendarDate}
          onViewChange={setCalendarView}
          availabilityPeriods={availableSlots}
          closures={closures}
          pendingChanges={pendingChanges}
          individualCourses={reservedIndividualCourses}
          groups={scheduledGroups}
          isSaving={isSaving}
          onToggle={toggleSlot}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
        {pendingCount > 0 && <p className="mr-auto text-sm text-slate-600">{pendingCount} modification{pendingCount === 1 ? "" : "s"} non enregistrée{pendingCount === 1 ? "" : "s"}</p>}
        <button
          type="button"
          disabled={isSaving || pendingCount === 0}
          onClick={() => { setPendingChanges({}); setSuccessMessage(""); }}
          className="min-h-11 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Annuler
        </button>
        <button
          type="button"
          disabled={isSaving || pendingCount === 0}
          onClick={() => void savePendingChanges()}
          className="min-h-11 rounded-lg bg-red-600 px-5 py-2 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? "Enregistrement…" : "Enregistrer les modifications"}
        </button>
      </div>
      {editingSlot && editingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="availability-dialog-title" className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <h3 id="availability-dialog-title" className="text-lg font-bold text-slate-900">{editingAction === "open" ? "Ouvrir" : "Fermer temporairement"} {editingSlot}</h3>
            <p className="mt-1 text-sm text-slate-600">{editingAction === "open" ? "Ce créneau se répétera chaque semaine pendant la période choisie." : "Le créneau sera fermé pendant cette période, puis rouvert automatiquement."}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">{editingAction === "open" ? "Date de début" : "Début de fermeture"}
                <input type="date" required value={draftPeriod.startsOn} onChange={(event) => setDraftPeriod((current) => ({ ...current, startsOn: event.target.value }))} className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
              </label>
              <label className="text-sm font-semibold text-slate-700">{editingAction === "open" ? "Date de fin" : "Fin de fermeture"}
                <input type="date" required min={draftPeriod.startsOn} value={draftPeriod.endsOn} onChange={(event) => setDraftPeriod((current) => ({ ...current, endsOn: event.target.value }))} className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => { setEditingSlot(null); setEditingAction(null); }} className="min-h-10 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Annuler</button>
              <button type="button" onClick={confirmSlotChange} className="min-h-10 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800">{editingAction === "open" ? "Ajouter au planning" : "Planifier la fermeture"}</button>
            </div>
          </section>
        </div>
      )}
      <div className="mt-6 border-t border-slate-200 pt-5">
        <h3 className="text-base font-bold text-slate-900">Cours individuels réservés</h3>
        {reservedIndividualCourses.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Aucun créneau individuel réservé.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200">
            {reservedIndividualCourses.map((course) => {
              const day = weekdays.find((weekday) => course.scheduled_slot.startsWith(`${weekday} `));
              const time = day ? course.scheduled_slot.slice(day.length).trim() : course.scheduled_slot;
              return (
                <li key={course.id} className="py-3 sm:flex sm:items-center sm:justify-between sm:gap-4">
                  <p className="font-semibold text-slate-900">{course.first_name} {course.last_name} · {course.offer}</p>
                  <div className="mt-1 inline-flex items-center gap-2 rounded-md bg-amber-100 px-2 py-1 text-sm font-semibold text-amber-900 sm:mt-0">
                    <span>{time}</span>
                    {day && <span className="rounded bg-white/70 px-2 py-0.5">{day}</span>}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 sm:mt-0">{course.scheduled_start_date && course.scheduled_end_date ? `Du ${course.scheduled_start_date} au ${course.scheduled_end_date}` : "Période à définir"}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="mt-6 border-t border-slate-200 pt-5">
        <h3 className="text-base font-bold text-slate-900">Cours en groupe réservés</h3>
        {reservedGroupCourses.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Aucun cours de groupe confirmé.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200">
            {reservedGroupCourses.map((course) => (
              <li key={course.id} className="py-3 sm:flex sm:items-center sm:justify-between sm:gap-4">
                <p className="font-semibold text-slate-900">{course.first_name} {course.last_name} · {course.offer}</p>
                <p className="mt-1 inline-flex rounded-md bg-sky-100 px-2 py-1 text-sm font-semibold text-sky-900 sm:mt-0">{course.offer_details}</p>
                <p className="mt-1 text-xs text-slate-500 sm:mt-0">{course.scheduled_start_date && course.scheduled_end_date ? `Du ${course.scheduled_start_date} au ${course.scheduled_end_date}` : "Période à définir"}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}