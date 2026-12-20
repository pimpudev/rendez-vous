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
const inputClassName = "mt-2 min-h-11 w-full rounded-md border border-[#D6CFC2] bg-white px-3 py-2 text-sm text-[#16203F] focus:border-[#1C2C6B] focus:outline-none focus:ring-2 focus:ring-[#D9B45A]/30";

function formatFrenchDate(value: string | null) {
  if (!value) return "";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

type PageStatus = "checking" | "ready" | "signed-out" | "denied" | "error";
type GroupOffer = {
  id: string;
  slug: string;
  name_fr: string;
  min_people: number;
  offer_level: "beginner_intermediate" | "advanced" | "multi_level" | "other";
  offer_level_custom: string;
  min_people_beginner: number;
  min_people_advanced: number;
  min_people_other: number;
};
type GroupMember = { group_id: string; student_email: string; first_name: string; last_name: string; status: "payment_pending" | "enrolled"; source_registration_id: string | null };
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
  status: "waiting_people" | "waiting_paiements" | "started" | "full";
  created_at: string;
  members: GroupMember[];
};
type StudentCandidate = { email: string; first_name: string; last_name: string };
type IndividualCourse = {
  id: string;
  student_email: string;
  first_name: string;
  last_name: string;
  offer: string;
  offer_details: string;
  availability_slots: string[];
  scheduled_slot: string | null;
  scheduled_start_date: string | null;
  scheduled_end_date: string | null;
};
type GroupRequest = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  registration_type: number;
  offer: string;
  french_level: string | null;
  offer_difficulty: "beginner" | "advanced";
  comment: string;
  offer_details: string;
  availability_slots: string[];
  student_status: "waiting_list" | "waiting_paiement" | "paied" | "finalized" | "canceled";
  payment_status: "pending" | "paid";
  selected_group_id: string | null;
  created_at: string;
};
type GroupLoadResult =
  | { error: string; groups?: never }
  | { error: null; groups: CourseGroup[]; offers: GroupOffer[]; students: StudentCandidate[]; individualCourses: IndividualCourse[]; requests: GroupRequest[] };

export default function GroupsDashboard() {
  const [status, setStatus] = useState<PageStatus>("checking");
  const [groups, setGroups] = useState<CourseGroup[]>([]);
  const [offers, setOffers] = useState<GroupOffer[]>([]);
  const [students, setStudents] = useState<StudentCandidate[]>([]);
  const [individualCourses, setIndividualCourses] = useState<IndividualCourse[]>([]);
  const [requests, setRequests] = useState<GroupRequest[]>([]);
  const [selectedOffer, setSelectedOffer] = useState("");
  const [levelMin, setLevelMin] = useState("A1");
  const [levelMax, setLevelMax] = useState("A2");
  const [scheduledSlot, setScheduledSlot] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [groupName, setGroupName] = useState("");
  const [selectedStudents, setSelectedStudents] = useState<Record<string, string>>({});
  const [selectedRequestGroups, setSelectedRequestGroups] = useState<Record<string, string>>({});
  const [groupPeriods, setGroupPeriods] = useState<Record<string, { startsOn: string; endsOn: string }>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [activeTab, setActiveTab] = useState<"demandes" | "seances" | "creation">("demandes");

  function getRequestGroups(request: GroupRequest) {
    const requestLevelIndex = levels.findIndex((level) => level.value === request.french_level);
    return groups.filter((group) => {
      if (!group.is_open || group.status !== "waiting_people" || group.members.length >= 8 || group.offer !== request.offer || requestLevelIndex < 0) return false;
      const startIndex = levels.findIndex((level) => level.value === group.level_min);
      const endIndex = levels.findIndex((level) => level.value === group.level_max);
      return startIndex >= 0 && endIndex >= 0 && requestLevelIndex >= startIndex && requestLevelIndex <= endIndex;
    });
  }

  function getRequestStatus(request: GroupRequest) {
    const labels: Record<GroupRequest["student_status"], string> = {
      waiting_list: "Liste d’attente",
      waiting_paiement: "En attente de paiement",
      paied: "Paiement effectué · groupe à finaliser",
      finalized: "Finalisé",
      canceled: "Annulé",
    };
    return labels[request.student_status];
  }

  function getIndividualRequestStatus(request: GroupRequest) {
    const labels: Record<GroupRequest["student_status"], string> = {
      waiting_list: "Liste d’attente",
      waiting_paiement: "En attente de paiement",
      paied: "Paiement effectué",
      finalized: "Finalisé",
      canceled: "Annulé",
    };
    return labels[request.student_status] ?? "Statut inconnu";
  }

  function isRequestWaitingForGroup(request: GroupRequest) {
    return request.student_status === "waiting_list";
  }

  const selectedOfferDetails = offers.find((offer) => offer.name_fr === selectedOffer);
  const minLevelIndex = levels.findIndex((level) => level.value === levelMin);
  const maxLevelIndex = levels.findIndex((level) => level.value === levelMax);
  const selectedOfferMinimum = selectedOfferDetails
    ? selectedOfferDetails.offer_level === "other"
      ? selectedOfferDetails.min_people_other
      : selectedOfferDetails.offer_level === "advanced" || (selectedOfferDetails.offer_level === "multi_level" && minLevelIndex >= levels.findIndex((level) => level.value === "B2"))
        ? selectedOfferDetails.min_people_advanced
        : selectedOfferDetails.min_people_beginner
    : 4;
  const selectedLevelRange = levels.slice(Math.min(minLevelIndex, maxLevelIndex), Math.max(minLevelIndex, maxLevelIndex) + 1).map((level) => level.value);
  const requestCount = new Set(requests
    .filter((request) => request.offer === selectedOffer && request.registration_type === 3 && request.french_level && selectedLevelRange.includes(request.french_level))
    .map((request) => request.email.toLowerCase())).size;
  type GroupSuggestion = {
    offer: string;
    difficulty: "beginner" | "advanced";
    level: string;
    slot: string;
    requests: GroupRequest[];
  };

  const groupSuggestions = (() => {
    const suggestions = new Map<string, GroupSuggestion>();
    const beginnerLevels = new Set(["COMPLETE BEGINNER", "A1", "A2", "B1"]);
    for (const request of requests) {
      if (request.registration_type !== 3 || request.student_status === "canceled" || !request.french_level) continue;
      const difficulty = request.offer_difficulty;
      const levelIsCompatible = difficulty === "beginner"
        ? beginnerLevels.has(request.french_level)
        : ["B2", "C1", "C2"].includes(request.french_level);
      if (!levelIsCompatible) continue;
      for (const slot of request.availability_slots) {
        const key = `${request.offer}|${difficulty}|${request.french_level}|${slot}`;
        const existing = suggestions.get(key);
        if (existing) existing.requests.push(request);
        else suggestions.set(key, { offer: request.offer, difficulty, level: request.french_level, slot, requests: [request] });
      }
    }

    return [...suggestions.values()]
      .filter((suggestion) => new Set(suggestion.requests.map((request) => request.email.toLowerCase())).size >= 2)
      .sort((a, b) => b.requests.length - a.requests.length || a.offer.localeCompare(b.offer, "fr") || a.slot.localeCompare(b.slot, "fr"));
  })();

  function applyGroupSuggestion(suggestion: GroupSuggestion) {
    setSelectedOffer(suggestion.offer);
    setLevelMin(suggestion.level);
    setLevelMax(suggestion.level);
    setScheduledSlot(suggestion.slot);
    setGroupName("");
    setErrorMessage("");
    setSuccessMessage("");
  }

  const requestSections = [
    { key: 1, title: "Cours individuel", requests: requests.filter((request) => request.registration_type === 1) },
    { key: 2, title: "Cours de groupe existant", requests: requests.filter((request) => request.registration_type === 2) },
    { key: 3, title: "Cours de groupe non-existant", requests: requests.filter((request) => request.registration_type === 3) },
  ];
  const groupSections = [
    { key: "waiting_people", title: "Groupes en formation", groups: groups.filter((group) => group.status === "waiting_people") },
    { key: "waiting_paiements", title: "Groupes en attente de paiement", groups: groups.filter((group) => group.status === "waiting_paiements") },
    { key: "started", title: "Groupes démarrés", groups: groups.filter((group) => group.status === "started") },
    { key: "full", title: "Groupes complets", groups: groups.filter((group) => group.status === "full") },
  ];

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
    setIndividualCourses(result.individualCourses ?? []);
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
      setIndividualCourses(result.individualCourses ?? []);
      setRequests(result.requests);
      setSelectedOffer((current) => current || result.offers[0]?.name_fr || "");
      setStatus("ready");
    }
    void initialize();
    return () => { active = false; };
  }, []);

  function confirmAdminAction(message: string) {
    return window.confirm(message);
  }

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
    if (!confirmAdminAction("Créer ce groupe ?")) return;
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

  async function deleteIndividualCourse(course: IndividualCourse) {
    if (isSaving) return;
    if (!confirmAdminAction(`Supprimer définitivement le cours individuel finalisé de ${course.first_name} ${course.last_name} ?`)) return;
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "delete-individual-course", courseId: course.id }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(`Impossible de supprimer le cours individuel : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage("Le cours individuel finalisé a été supprimé.");
      await refreshData();
    }
    setIsSaving(false);
  }

  async function deleteGroup(group: CourseGroup) {
    if (isSaving) return;
    if (!confirmAdminAction(`Supprimer définitivement le groupe ${group.group_name} et tous ses cours associés ?`)) return;
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "delete-group", groupId: group.id }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(`Impossible de supprimer le groupe : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage("Le groupe et ses cours associés ont été supprimés.");
      await refreshData();
    }
    setIsSaving(false);
  }

  async function changeMember(group: CourseGroup, student: StudentCandidate, action: "add" | "remove") {
    if (isSaving) return;
    const message = action === "remove"
      ? `Retirer ${student.first_name} ${student.last_name} de ce groupe ?`
      : `Ajouter ${student.first_name} ${student.last_name} à ce groupe ?`;
    if (!confirmAdminAction(message)) return;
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

  async function assignRequestToGroup(request: GroupRequest, groupId: string) {
    if (isSaving || !groupId) return;
    if (!confirmAdminAction(`Ajouter ${request.first_name} ${request.last_name} à ce groupe ?`)) return;
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "assign-request", reservationId: request.id, groupId }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(`Impossible d’ajouter la demande au groupe : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage(`${request.first_name} a été ajouté(e) au groupe. Le paiement sera demandé à la validation du groupe.`);
      await refreshData();
    }
    setIsSaving(false);
  }

  async function setRequestPayment(request: GroupRequest) {
    if (isSaving) return;
    if (!confirmAdminAction(`Accepter la demande de ${request.first_name} ${request.last_name} ?`)) return;
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "request-payment", reservationId: request.id }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(`Impossible de demander le paiement : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage("La demande est passée en attente de paiement.");
      await refreshData();
    }
    setIsSaving(false);
  }

  async function cancelRequest(request: GroupRequest) {
    if (isSaving) return;
    if (!confirmAdminAction(`Annuler la demande de ${request.first_name} ${request.last_name} ?`)) return;
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "cancel-request", reservationId: request.id }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(`Impossible d’annuler la demande : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage("La demande est annulée et reste visible dans la liste.");
      await refreshData();
    }
    setIsSaving(false);
  }

  async function setRequestStatus(request: GroupRequest, status: "finalized") {
    if (isSaving) return;
    const message = `Finaliser la demande de ${request.first_name} ${request.last_name} ?`;
    if (!confirmAdminAction(message)) return;
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "request-status", reservationId: request.id, status }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(`Impossible de modifier la demande : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage("La demande est finalisée.");
      setRequests((current) => current.map((item) => item.id === request.id
        ? { ...item, student_status: status, payment_status: "paid" }
        : item));
      await refreshData();
    }
    setIsSaving(false);
  }

  async function setRequestPaid(request: GroupRequest, paid: boolean) {
    if (isSaving || !request.selected_group_id) return;
    const message = paid
      ? `Valider le paiement de ${request.first_name} ${request.last_name} ?`
      : `Remettre le paiement de ${request.first_name} ${request.last_name} en attente ?`;
    if (!confirmAdminAction(message)) return;
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "member-payment", groupId: request.selected_group_id, email: request.email, paid }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(`Impossible de modifier le paiement : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage(paid ? "Paiement confirmé. L’étudiant est inscrit au groupe." : "Statut remis en attente de paiement.");
      await refreshData();
    }
    setIsSaving(false);
  }

  async function setGroupStatus(group: CourseGroup, nextStatus: "waiting_paiements" | "started") {
    if (isSaving) return;
    const message = nextStatus === "waiting_paiements"
      ? `Valider le groupe ${group.group_name} et ouvrir les paiements ?`
      : `Finaliser le groupe ${group.group_name} et confirmer son démarrage ?`;
    if (!confirmAdminAction(message)) return;
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/groups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "group-status", groupId: group.id, status: nextStatus }),
    });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) {
      setErrorMessage(`Impossible de modifier le statut du groupe : ${result.error ?? "erreur inconnue"}`);
    } else {
      setSuccessMessage(nextStatus === "waiting_paiements" ? "Le groupe est validé, les paiements sont ouverts." : "Le groupe est finalisé.");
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
    if (!confirmAdminAction(`Enregistrer les nouvelles dates du groupe ${group.group_name} ?`)) return;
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
    <div className="mt-8 space-y-6">
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1" role="tablist" aria-label="Sections de Séances">
        {([
          ["demandes", "Demandes"],
          ["seances", "Séances"],
          ["creation", "Création de groupe"],
        ] as const).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={`min-h-11 rounded-lg px-4 py-2 text-sm font-semibold ${activeTab === tab ? "bg-[#1C2C6B] text-white shadow-sm" : "text-slate-700 hover:bg-white"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "creation" && (
      <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 border-b border-slate-200 pb-4">
          <h2 className="text-xl font-bold text-slate-900">Suggestions</h2>
          <p className="mt-1 text-sm text-slate-600">Demandes avec au moins 2 étudiants proposant le même niveau, la même difficulté et le même horaire.</p>
        </div>
        {groupSuggestions.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500">Aucune suggestion de groupe disponible pour le moment.</p>
        ) : (
          <div className="space-y-3">
            {groupSuggestions.map((suggestion) => {
              const studentNames = [...new Map(suggestion.requests.map((request) => [request.email.toLowerCase(), request])).values()]
                .map((request) => `${request.first_name} ${request.last_name}`)
                .join(", ");
              return (
                <article key={`${suggestion.offer}-${suggestion.difficulty}-${suggestion.level}-${suggestion.slot}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <h3 className="font-bold text-slate-900">{suggestion.offer} · {suggestion.level}</h3>
                    <p className="mt-1 text-sm text-slate-600">{suggestion.difficulty === "beginner" ? "Beginner" : "Advanced"} · {suggestion.slot}</p>
                    <p className="mt-1 text-xs text-slate-500">{suggestion.requests.length} demande{suggestion.requests.length === 1 ? "" : "s"} · {studentNames}</p>
                  </div>
                  <button type="button" disabled={isSaving} onClick={() => applyGroupSuggestion(suggestion)} className="min-h-10 rounded-md bg-[#D9A93A] px-4 py-2 text-sm font-semibold text-[#16203F] hover:bg-[#B8892A] disabled:opacity-50">
                    Préremplir la création
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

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
              Demandes de création pour ces niveaux : <strong>{requestCount}</strong>
              <span className="block text-xs text-slate-500">Minimum indicatif pour ce niveau : {selectedOfferMinimum} · création manuelle possible à tout moment.</span>
            </p>
          )}
          <div className="flex items-end">
            <button type="submit" disabled={isSaving || offers.length === 0} className="min-h-11 w-full px-2 py-2 text-sm font-semibold text-[#16203F] underline underline-offset-4 disabled:cursor-wait disabled:opacity-50">
              {isSaving ? "Enregistrement…" : "Créer le groupe"}
            </button>
          </div>
        </form>
        {offers.length === 0 && <p className="mt-3 text-sm text-slate-500">Aucun cours de groupe actif n’est disponible.</p>}
        {errorMessage && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{errorMessage}</p>}
        {successMessage && <p role="status" className="mt-4 text-sm font-medium text-emerald-700">{successMessage}</p>}
      </section>
      </div>
      )}

      {activeTab === "seances" && (
      <div className="space-y-8">
      <section>
        <div className="mb-4">
          <h2 className="text-xl font-bold text-slate-900">Cours individuels</h2>
          <p className="mt-1 text-sm text-slate-600">{individualCourses.length} cours individuel{individualCourses.length === 1 ? "" : "s"}</p>
        </div>
        {individualCourses.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">Aucun cours individuel finalisé.</p>
        ) : (
          <div className="space-y-3">
            {individualCourses.map((course) => (
              <article key={course.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">{course.first_name} {course.last_name}</h3>
                    <p className="mt-1 text-sm text-slate-600">{course.student_email}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">{course.offer}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-md bg-[#E4EAF4] px-3 py-1 text-xs font-semibold text-[#1C2C6B]">Finalisé</span>
                    <button type="button" disabled={isSaving} onClick={() => void deleteIndividualCourse(course)} className="text-xs font-bold text-red-700 underline underline-offset-2 disabled:opacity-50">Supprimer</button>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-600">
                  {course.scheduled_slot ?? course.availability_slots.join(" · ") ?? "Horaire à définir"}
                  {course.scheduled_start_date && course.scheduled_end_date ? ` · Du ${formatFrenchDate(course.scheduled_start_date)} au ${formatFrenchDate(course.scheduled_end_date)}` : ""}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Cours en groupe</h2>
            <p className="mt-1 text-sm text-slate-600">{groups.length} groupe{groups.length === 1 ? "" : "s"}</p>
          </div>
          <button type="button" onClick={() => void refreshData()} disabled={isSaving} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Actualiser</button>
        </div>
        <div className="space-y-6">
          {groupSections.map((groupSection) => (
            <div key={groupSection.key}>
              <h3 className="mb-3 text-lg font-bold text-slate-900">{groupSection.title} <span className="font-normal text-slate-500">({groupSection.groups.length})</span></h3>
              {groupSection.groups.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">Aucun groupe dans cette catégorie.</p>
              ) : (
                <div className="space-y-4">
                  {groupSection.groups.map((group) => {
              const availableStudents = students.filter((student) => !group.members.some((member) => member.student_email.toLowerCase() === student.email.toLowerCase()));
              const selectedStudent = selectedStudents[group.id] ?? "";
              const studentToAdd = availableStudents.find((student) => student.email === selectedStudent);
              const minLabel = levels.find((level) => level.value === group.level_min)?.label ?? group.level_min;
              const maxLabel = levels.find((level) => level.value === group.level_max)?.label ?? group.level_max;
              const remainingCourses = getWeeklyCoursesRemaining(group.scheduled_slot ?? group.schedule_description, group.starts_on, group.ends_on);
              const pendingNonExistingGroupEmails = new Set(requests
                .filter((request) => request.registration_type === 3
                  && (request.student_status === "waiting_list" || request.student_status === "waiting_paiement")
                  && request.offer === group.offer)
                .map((request) => request.email.toLowerCase()));
              return (
                <article key={group.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{group.group_name}</h3>
                      <p className="mt-1 text-sm text-slate-600">{group.offer}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#E4EAF4] px-3 py-1 text-sm font-semibold text-[#1C2C6B]">{minLabel && maxLabel ? `${minLabel} – ${maxLabel}` : "Niveau non renseigné"}</span>
                      <span className={`px-3 py-1 text-xs font-semibold ${group.status === "waiting_people" || group.status === "waiting_paiements" ? "bg-[#F1EEE7] text-[#72520F]" : "bg-[#E4EAF4] text-[#1C2C6B]"}`}>
                        {{ waiting_people: "En formation", waiting_paiements: "Paiements ouverts", started: "Démarré", full: "Complet" }[group.status]}
                      </span>
                      {group.status === "waiting_people" && <button type="button" disabled={isSaving} onClick={() => void setGroupStatus(group, "waiting_paiements")} className="text-xs font-semibold text-[#16203F] underline underline-offset-2 disabled:opacity-50">Valider le groupe</button>}
                      {group.status === "waiting_paiements" && <button type="button" disabled={isSaving} onClick={() => void setGroupStatus(group, "started")} className="text-xs font-semibold text-[#16203F] underline underline-offset-2 disabled:opacity-50">Finaliser le groupe</button>}
                      <button type="button" disabled={isSaving} onClick={() => void deleteGroup(group)} className="text-xs font-bold text-red-700 underline underline-offset-2 disabled:opacity-50">Supprimer</button>
                    </div>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-emerald-800">{remainingCourses === null ? "Période à définir" : `${remainingCourses} cours restants`}</p>
                  <p className="mt-4 text-sm font-semibold text-slate-800">{group.scheduled_slot ?? group.schedule_description}</p>
                  <p className="mt-1 text-sm text-slate-600">{group.starts_on && group.ends_on ? `Du ${formatFrenchDate(group.starts_on)} au ${formatFrenchDate(group.ends_on)}` : "Période à définir"}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <label className="text-xs font-semibold text-slate-600">Début
                      <input type="date" value={groupPeriods[group.id]?.startsOn ?? group.starts_on ?? ""} onChange={(event) => setGroupPeriods((current) => ({ ...current, [group.id]: { startsOn: event.target.value, endsOn: current[group.id]?.endsOn ?? group.ends_on ?? "" } }))} className={inputClassName} />
                    </label>
                    <label className="text-xs font-semibold text-slate-600">Fin
                      <input type="date" min={groupPeriods[group.id]?.startsOn ?? group.starts_on ?? undefined} value={groupPeriods[group.id]?.endsOn ?? group.ends_on ?? ""} onChange={(event) => setGroupPeriods((current) => ({ ...current, [group.id]: { startsOn: current[group.id]?.startsOn ?? group.starts_on ?? "", endsOn: event.target.value } }))} className={inputClassName} />
                    </label>
                    <button type="button" disabled={isSaving} onClick={() => void saveGroupPeriod(group)} className="min-h-11 px-2 py-2 text-sm font-semibold text-[#16203F] underline underline-offset-4 disabled:opacity-50">Enregistrer les dates</button>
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
                            <div className="flex items-center gap-3">
                              <span className={`px-2 py-1 text-xs font-semibold ${member.status === "enrolled" ? "bg-[#E4EAF4] text-[#1C2C6B]" : "bg-[#F1EEE7] text-[#72520F]"}`}>
                                {member.status === "enrolled" ? "Inscrit" : "En attente de paiement"}
                              </span>
                              <button type="button" disabled={isSaving} onClick={() => void changeMember(group, { email: member.student_email, first_name: member.first_name, last_name: member.last_name }, "remove")} className="text-xs font-bold underline underline-offset-2 disabled:opacity-50" style={{ color: "#dc2626", textDecorationColor: "#dc2626" }}>Retirer</button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <select aria-label={`Ajouter un étudiant à ${group.group_name}`} value={selectedStudent} onChange={(event) => setSelectedStudents((current) => ({ ...current, [group.id]: event.target.value }))} className={`${inputClassName} mt-0`}>
                        <option value="">Choisir un étudiant de la base</option>
                        {availableStudents.map((student) => {
                          const hasPendingRequest = pendingNonExistingGroupEmails.has(student.email.toLowerCase());
                          return (
                            <option
                              key={student.email}
                              value={student.email}
                              style={hasPendingRequest ? { backgroundColor: "#dcfce7", color: "#166534" } : undefined}
                            >
                              {student.first_name} {student.last_name} · {student.email}{hasPendingRequest ? " · Demande en cours" : ""}
                            </option>
                          );
                        })}
                      </select>
                      <button type="button" disabled={isSaving || group.status === "full" || group.members.length >= 8 || !studentToAdd} onClick={() => studentToAdd && void changeMember(group, studentToAdd, "add")} className="min-h-11 shrink-0 px-2 py-2 text-sm font-bold text-[#16203F] underline underline-offset-4 disabled:opacity-50">Ajouter</button>
                    </div>
                  </div>
                </article>
              );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
      </div>
      )}

      {activeTab === "demandes" && (
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Demandes</h2>
        {requestSections.map((section) => (
          <section key={section.key} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 border-b border-slate-200 pb-4">
              <h3 className="text-lg font-bold text-slate-900">{section.title} <span className="font-normal text-slate-500">({section.requests.length})</span></h3>
            </div>
            {section.requests.length === 0 ? (
              <p className="py-2 text-sm text-slate-500">Aucune demande dans cette catégorie.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {section.requests.map((request) => (
              <li key={request.id} className="py-4 sm:flex sm:items-start sm:justify-between sm:gap-6">
                <div>
                  <p className="font-semibold text-slate-900">{request.first_name} {request.last_name} <span className="font-normal text-slate-500">· {request.email}</span></p>
                  <p className="mt-1 text-sm text-slate-700">{request.offer}</p>
                  <p className="mt-1 text-sm text-slate-600">Niveau : {request.french_level || "Non précisé"}</p>
                  <p className="mt-1 text-sm text-slate-600">Tarif : {request.offer_difficulty === "beginner" ? "Beginner" : "Advanced"}</p>
                  <p className="mt-1 text-sm text-slate-600">{request.availability_slots.length > 0 ? request.availability_slots.join(" · ") : request.offer_details || "Aucune disponibilité précisée"}</p>
                  {request.comment?.trim() && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700"><span className="font-semibold">Commentaire :</span> {request.comment}</p>}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3 sm:mt-0 sm:justify-end">
                  <span className={`inline-flex shrink-0 px-2 py-1 text-xs font-semibold ${request.student_status === "canceled" ? "bg-red-100 text-red-700" : request.student_status === "finalized" || request.student_status === "paied" ? "bg-[#E4EAF4] text-[#1C2C6B]" : request.student_status === "waiting_paiement" ? "bg-[#F1EEE7] text-[#72520F]" : "bg-[#ECE7DD] text-[#555A6B]"}`}>
                    {request.registration_type === 1 ? getIndividualRequestStatus(request) : getRequestStatus(request)}
                  </span>
                  {request.student_status === "waiting_list" && request.registration_type !== 3 && (
                    <button type="button" disabled={isSaving} onClick={() => void setRequestPayment(request)} className="text-xs font-semibold text-[#16203F] underline underline-offset-2 disabled:opacity-50">Valider</button>
                  )}
                  {request.student_status === "waiting_paiement" && (
                    <button type="button" disabled={isSaving || (request.registration_type !== 1 && !request.selected_group_id)} onClick={() => {
                      if (request.registration_type === 1) void setRequestStatus(request, "finalized");
                      else void setRequestPaid(request, true);
                    }} className="text-xs font-semibold text-emerald-800 underline underline-offset-2 disabled:cursor-wait disabled:text-emerald-800">Valider paiement</button>
                  )}
                  {request.registration_type === 3 && request.student_status === "waiting_list" && (() => {
                    const assignedGroup = groups.find((group) => group.id === request.selected_group_id);
                    if (assignedGroup) return <span className="text-xs text-slate-600">Affectée à : {assignedGroup.group_name}</span>;
                    const candidateGroups = getRequestGroups(request);
                    const selectedGroup = selectedRequestGroups[request.id] ?? candidateGroups[0]?.id ?? "";
                    return candidateGroups.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <select aria-label={`Groupe pour ${request.first_name} ${request.last_name}`} value={selectedGroup} onChange={(event) => setSelectedRequestGroups((current) => ({ ...current, [request.id]: event.target.value }))} className="min-h-9 border border-[#D6CFC2] bg-white px-2 text-xs text-[#16203F]">
                          {candidateGroups.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.group_name}</option>)}
                        </select>
                        <button type="button" disabled={isSaving || !selectedGroup} onClick={() => void assignRequestToGroup(request, selectedGroup)} className="text-xs font-semibold text-[#16203F] underline underline-offset-2 disabled:opacity-50">
                          Ajouter l’utilisateur au groupe
                        </button>
                      </div>
                    ) : <span className="text-xs text-slate-500">Aucun groupe en formation correspondant</span>;
                  })()}
                  <button type="button" disabled={isSaving} onClick={() => void cancelRequest(request)} className="text-xs font-bold underline underline-offset-2 disabled:opacity-50" style={{ color: "#dc2626", textDecorationColor: "#dc2626" }}>Annuler</button>
                </div>
              </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </section>
      )}

      <p role="status" className="sr-only">{successMessage}</p>
    </div>
  );
}