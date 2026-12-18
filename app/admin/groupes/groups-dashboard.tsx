"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getWeeklyCoursesRemaining } from "../../../lib/weekly-course-count";

const levels = [
  { value: "COMPLETE BEGINNER", label: "Débutant complet" },
  { value: "A1", label: "A1" },
  { value: "A2", label: "A2" },
  { value: "B1", label: "B1" },
  { value: "B2", label: "B2" },
  { value: "C1", label: "C1" },
  { value: "C2", label: "C2" },
];
const weekdays = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];
const schedules = weekdays.flatMap((day) =>
  Array.from({ length: 10 }, (_, index) => {
    const start = index + 10;
    const end = start + 1;
    return `${day} ${String(start).padStart(2, "0")}:00–${String(end).padStart(2, "0")}:00`;
  }),
);
const inputClassName = "mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200";

type PageStatus = "checking" | "ready" | "signed-out" | "denied" | "error";
type GroupOffer = { id: string; slug: string; name_fr: string; min_people: number };
type GroupMember = { group_id: string; student_email: string; first_name: string; last_name: string };
type CourseGroup = {
  id: string;
  offer: string;
  group_name: string;
  schedule_description: string;
  scheduled_slot: string | null;
  starts_on: string | null;
  ends_on: string | null;
  level_min: string | null;
  level_max: string | null;
  is_open: boolean;
  created_at: string;
  members: GroupMember[];
};
type StudentCandidate = { email: string; first_name: string; last_name: string };
type GroupRequest = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  registration_type: number;
  offer: string;
  french_level: string | null;
  offer_details: string;
  availability_slots: string[];
  student_status: string;
  created_at: string;
};
type GroupLoadResult =
  | { error: string; groups?: never }
  | { error: null; groups: CourseGroup[]; offers: GroupOffer[]; students: StudentCandidate[]; requests: GroupRequest[] };

export default function GroupsDashboard() {
  const [status, setStatus] = useState<PageStatus>("checking");
  const [groups, setGroups] = useState<CourseGroup[]>([]);
  const [offers, setOffers] = useState<GroupOffer[]>([]);
  const [students, setStudents] = useState<StudentCandidate[]>([]);
  const [requests, setRequests] = useState<GroupRequest[]>([]);
  const [selectedOffer, setSelectedOffer] = useState("");
  const [levelMin, setLevelMin] = useState("A1");
  const [levelMax, setLevelMax] = useState("A2");
  const [scheduledSlot, setScheduledSlot] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [groupName, setGroupName] = useState("");
  const [selectedStudents, setSelectedStudents] = useState<Record<string, string>>({});
  const [groupPeriods, setGroupPeriods] = useState<Record<string, { startsOn: string; endsOn: string }>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const selectedOfferDetails = offers.find((offer) => offer.name_fr === selectedOffer);
  const minLevelIndex = levels.findIndex((level) => level.value === levelMin);
  const maxLevelIndex = levels.findIndex((level) => level.value === levelMax);
  const selectedLevelRange = levels.slice(Math.min(minLevelIndex, maxLevelIndex), Math.max(minLevelIndex, maxLevelIndex) + 1).map((level) => level.value);
  const requestCount = new Set(requests
    .filter((request) => request.offer === selectedOffer && request.registration_type === 3 && request.french_level && selectedLevelRange.includes(request.french_level))
    .map((request) => request.email.toLowerCase())).size;
  const groupMinimumReached = Boolean(selectedOfferDetails && requestCount >= selectedOfferDetails.min_people);

  async function refreshData() {
    const response = await fetch("/api/admin/groups", { cache: "no-store" });
    if (response.status === 401) {
      setStatus("signed-out");
      return;
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({})) as { error?: string };
      setErrorMessage(error.error ?? "Impossible de charger les groupes.");
      setStatus("error");
      return;
    }
    const result = await response.json() as Exclude<GroupLoadResult, { error: string }>;
    setGroups(result.groups);
    setOffers(result.offers);
    setStudents(result.students);
    setRequests(result.requests);
    setSelectedOffer((current) => current || result.offers[0]?.name_fr || "");
    setStatus("ready");
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      const response = await fetch("/api/admin/groups", { cache: "no-store" });
      if (!active) return;
      if (response.status === 401) {
        setStatus("signed-out");
        return;
      }
      if (!response.ok) {
        const error = await response.json().catch(() => ({})) as { error?: string };
        setErrorMessage(error.error ?? "Impossible de charger les groupes.");
        setStatus("error");
        return;
      }
      const result = await response.json() as Exclude<GroupLoadResult, { error: string }>;
      if (!active) return;
      setGroups(result.groups);
      setOffers(result.offers);
      setStudents(result.students);
      setRequests(result.requests);
      setSelectedOffer((current) => current || result.offers[0]?.name_fr || "");
      setStatus("ready");
    }
    void initialize();
    return () => { active = false; };
  }, []);

  async function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    if (!selectedOffer || !scheduledSlot || !startsOn || !endsOn || endsOn < startsOn) {
          setErrorMessage("Choisissez un cours, un horaire et une période valide.");
      return;
    }
    if (levels.findIndex((level) => level.value === levelMin) > levels.findIndex((level) => level.value === levelMax)) {
      setErrorMessage("Le niveau de début doit précéder ou égaler le niveau de fin.");
      return;
    }
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const selectedLevelMin = levels.find((level) => level.value === levelMin)?.label ?? levelMin;
    const selectedLevelMax = levels.find((level) => level.value === levelMax)?.label ?? levelMax;
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "create", offer: selectedOffer, groupName: groupName.trim() || `${selectedOffer} · ${selectedLevelMin}-${selectedLevelMax}`, levelMin, levelMax, slot: scheduledSlot, startsOn, endsOn }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(result.error?.toLowerCase().includes("schedule") || result.error?.toLowerCase().includes("overlap")
        ? "Cet horaire est déjà réservé pour un autre cours. Choisissez-en un autre."
        : `Impossible de créer le groupe : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage("Le groupe a été créé.");
      setGroupName("");
      setScheduledSlot("");
      setStartsOn("");
      setEndsOn("");
      await refreshData();
    }
    setIsSaving(false);
  }

  async function changeMember(group: CourseGroup, student: StudentCandidate, action: "add" | "remove") {
    if (isSaving) return;
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "member", operation: action, groupId: group.id, email: student.email, firstName: student.first_name, lastName: student.last_name }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(`Impossible de modifier les membres du groupe : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage(action === "add" ? `${student.first_name} a été ajouté(e) au groupe.` : `${student.first_name} a été retiré(e) du groupe.`);
      await refreshData();
    }
    setIsSaving(false);
  }

  async function saveGroupPeriod(group: CourseGroup) {
    if (isSaving) return;
    const period = groupPeriods[group.id] ?? { startsOn: group.starts_on ?? "", endsOn: group.ends_on ?? "" };
    if (!period.startsOn || !period.endsOn || period.endsOn < period.startsOn) {
      setErrorMessage("Choisissez une période valide pour le groupe.");
      return;
    }
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "period", groupId: group.id, startsOn: period.startsOn, endsOn: period.endsOn }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(result.error?.toLowerCase().includes("overlap")
        ? "Cette période chevauche un autre cours sur le même horaire."
        : `Impossible d’enregistrer la période : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage(`La période du groupe ${group.group_name} a été enregistrée.`);
      await refreshData();
    }
    setIsSaving(false);
  }

  if (status !== "ready") {
    return (
      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        {status === "checking" && <p role="status" className="text-sm text-slate-600">Vérification de l’accès administrateur…</p>}
        {status === "signed-out" && <Link href="/admin/login" className="font-semibold text-red-700 underline">Se connecter</Link>}
        {status === "denied" && <p role="alert" className="text-sm text-red-700">Ce compte ne dispose pas des droits administrateur.</p>}
        {status === "error" && <p role="alert" className="text-sm text-red-700">{errorMessage}</p>}
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 border-b border-slate-200 pb-4">
          <h2 className="text-xl font-bold text-slate-900">Créer un groupe</h2>
          <p className="mt-1 text-sm text-slate-600">L’horaire choisi doit être libre. Le groupe ne peut être créé qu’une fois le minimum de demandes atteint.</p>
        </div>
        <form onSubmit={(event) => void createGroup(event)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-semibold text-slate-700">Cours de groupe
            <select required value={selectedOffer} onChange={(event) => setSelectedOffer(event.target.value)} className={inputClassName}>
              <option value="">Choisir un cours</option>
              {offers.map((offer) => <option key={offer.id} value={offer.name_fr}>{offer.name_fr}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">Niveau de début
            <select value={levelMin} onChange={(event) => setLevelMin(event.target.value)} className={inputClassName}>
              {levels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">Niveau de fin
            <select value={levelMax} onChange={(event) => setLevelMax(event.target.value)} className={inputClassName}>
              {levels.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">Horaire
            <select required value={scheduledSlot} onChange={(event) => setScheduledSlot(event.target.value)} className={inputClassName}>
              <option value="">Choisir un horaire</option>
              {schedules.map((schedule) => <option key={schedule} value={schedule}>{schedule}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold text-slate-700">Début du groupe
            <input type="date" required value={startsOn} onChange={(event) => setStartsOn(event.target.value)} className={inputClassName} />
          </label>
          <label className="text-sm font-semibold text-slate-700">Fin du groupe
            <input type="date" required min={startsOn} value={endsOn} onChange={(event) => setEndsOn(event.target.value)} className={inputClassName} />
          </label>
          <label className="text-sm font-semibold text-slate-700">Nom du groupe (facultatif)
            <input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="Généré à partir du cours et du niveau" className={inputClassName} />
          </label>
          {selectedOfferDetails && (
            <p className="self-center text-sm text-slate-700" role="status">
              Demandes de création pour ces niveaux : <strong>{requestCount} / {selectedOfferDetails.min_people}</strong>
              {!groupMinimumReached && <span className="block text-xs text-slate-500">Le minimum de personnes n’est pas encore atteint.</span>}
            </p>
          )}
          <div className="flex items-end">
            <button type="submit" disabled={isSaving || offers.length === 0 || !groupMinimumReached} className="min-h-11 w-full rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-wait disabled:opacity-50">
              {isSaving ? "Enregistrement…" : "Créer le groupe"}
            </button>
          </div>
        </form>
        {offers.length === 0 && <p className="mt-3 text-sm text-slate-500">Aucun cours de groupe actif n’est disponible.</p>}
        {errorMessage && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{errorMessage}</p>}
        {successMessage && <p role="status" className="mt-4 text-sm font-medium text-emerald-700">{successMessage}</p>}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Groupes créés</h2>
            <p className="mt-1 text-sm text-slate-600">{groups.length} groupe{groups.length === 1 ? "" : "s"}</p>
          </div>
          <button type="button" onClick={() => void refreshData()} disabled={isSaving} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Actualiser</button>
        </div>
        {groups.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">Aucun groupe créé.</p>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => {
              const availableStudents = students.filter((student) => !group.members.some((member) => member.student_email.toLowerCase() === student.email.toLowerCase()));
              const selectedStudent = selectedStudents[group.id] ?? "";
              const studentToAdd = availableStudents.find((student) => student.email === selectedStudent);
              const minLabel = levels.find((level) => level.value === group.level_min)?.label ?? group.level_min;
              const maxLabel = levels.find((level) => level.value === group.level_max)?.label ?? group.level_max;
              const remainingCourses = getWeeklyCoursesRemaining(group.scheduled_slot ?? group.schedule_description, group.starts_on, group.ends_on);
              return (
                <article key={group.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{group.group_name}</h3>
                      <p className="mt-1 text-sm text-slate-600">{group.offer}</p>
                    </div>
                    <span className="rounded-md bg-sky-100 px-3 py-1 text-sm font-semibold text-sky-900">{minLabel && maxLabel ? `${minLabel} – ${maxLabel}` : "Niveau non renseigné"}</span>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-emerald-800">{remainingCourses === null ? "Période à définir" : `${remainingCourses} cours restants`}</p>
                  <p className="mt-4 text-sm font-semibold text-slate-800">{group.scheduled_slot ?? group.schedule_description}</p>
                  <p className="mt-1 text-sm text-slate-600">{group.starts_on && group.ends_on ? `Du ${group.starts_on} au ${group.ends_on}` : "Période à définir"}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <label className="text-xs font-semibold text-slate-600">Début
                      <input type="date" value={groupPeriods[group.id]?.startsOn ?? group.starts_on ?? ""} onChange={(event) => setGroupPeriods((current) => ({ ...current, [group.id]: { startsOn: event.target.value, endsOn: current[group.id]?.endsOn ?? group.ends_on ?? "" } }))} className={inputClassName} />
                    </label>
                    <label className="text-xs font-semibold text-slate-600">Fin
                      <input type="date" min={groupPeriods[group.id]?.startsOn ?? group.starts_on ?? undefined} value={groupPeriods[group.id]?.endsOn ?? group.ends_on ?? ""} onChange={(event) => setGroupPeriods((current) => ({ ...current, [group.id]: { startsOn: current[group.id]?.startsOn ?? group.starts_on ?? "", endsOn: event.target.value } }))} className={inputClassName} />
                    </label>
                    <button type="button" disabled={isSaving} onClick={() => void saveGroupPeriod(group)} className="min-h-11 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Enregistrer les dates</button>
                  </div>
                  <div className="mt-5">
                    <h4 className="text-sm font-bold text-slate-900">Étudiants ({group.members.length})</h4>
                    {group.members.length === 0 ? (
                      <p className="mt-2 text-sm text-slate-500">Aucun étudiant dans ce groupe.</p>
                    ) : (
                      <ul className="mt-2 divide-y divide-slate-100">
                        {group.members.map((member) => (
                          <li key={member.student_email} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                            <span className="text-slate-800">{member.first_name} {member.last_name} <span className="text-slate-500">· {member.student_email}</span></span>
                            <button type="button" disabled={isSaving} onClick={() => void changeMember(group, { email: member.student_email, first_name: member.first_name, last_name: member.last_name }, "remove")} className="font-semibold text-red-700 underline decoration-red-200 underline-offset-2 disabled:opacity-50">Retirer</button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <select aria-label={`Ajouter un étudiant à ${group.group_name}`} value={selectedStudent} onChange={(event) => setSelectedStudents((current) => ({ ...current, [group.id]: event.target.value }))} className={`${inputClassName} mt-0`}>
                        <option value="">Choisir un étudiant de la base</option>
                        {availableStudents.map((student) => <option key={student.email} value={student.email}>{student.first_name} {student.last_name} · {student.email}</option>)}
                      </select>
                      <button type="button" disabled={isSaving || !studentToAdd} onClick={() => studentToAdd && void changeMember(group, studentToAdd, "add")} className="min-h-11 shrink-0 rounded-lg border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Ajouter</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 border-b border-slate-200 pb-4">
          <h2 className="text-xl font-bold text-slate-900">Demandes de groupes</h2>
          <p className="mt-1 text-sm text-slate-600">Demandes reçues via le formulaire, y compris les demandes pour rejoindre un groupe existant.</p>
        </div>
        {requests.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune demande de groupe en attente.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {requests.map((request) => (
              <li key={request.id} className="py-4 sm:flex sm:items-start sm:justify-between sm:gap-6">
                <div>
                  <p className="font-semibold text-slate-900">{request.first_name} {request.last_name} <span className="font-normal text-slate-500">· {request.email}</span></p>
                  <p className="mt-1 text-sm text-slate-700">{request.offer} · {request.registration_type === 3 ? "Demande de création" : "Demande pour rejoindre un groupe"}</p>
                  <p className="mt-1 text-sm text-slate-600">Niveau : {request.french_level || "Non précisé"}</p>
                  <p className="mt-1 text-sm text-slate-600">{request.availability_slots.length > 0 ? request.availability_slots.join(" · ") : request.offer_details || "Aucune disponibilité précisée"}</p>
                </div>
                <span className="mt-2 inline-flex shrink-0 rounded-md bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900 sm:mt-0">{request.student_status === "waitlist" ? "En attente" : "À traiter"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p role="status" className="sr-only">{successMessage}</p>
    </div>
  );
}