"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

export type OfferType = "individual" | "group";

type OpenGroup = {
  id: string;
  offer: string;
  group_name: string;
  schedule_description: string;
  starts_on: string | null;
  ends_on: string | null;
};

type GroupLoadStatus = "loading" | "ready" | "error";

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
const hourlySlots = Array.from({ length: 10 }, (_, index) => {
  const start = index + 10;
  const end = start + 1;
  return { start, value: `${String(start).padStart(2, "0")}:00–${String(end).padStart(2, "0")}:00` };
});

const inputClassName =
  "mt-2 min-h-12 w-full border border-[#D8D9DE] bg-white px-4 py-3 text-[#16203F] placeholder:text-[#747C90] focus:border-[#1C2C6B] focus:outline-none focus:ring-2 focus:ring-[#D9B45A]/40";

function AvailabilityPicker({ availableSlots, selectedSlots, onToggle, helpText, legendText, showLegend }: {
  availableSlots: string[];
  selectedSlots: string[];
  onToggle: (slot: string) => void;
  helpText: string;
  legendText: string;
  showLegend: boolean;
}) {
  return (
    <fieldset className="py-6">
      <legend className={showLegend ? "text-xs font-bold uppercase tracking-[0.12em] text-[#16203F]" : "sr-only"}>{legendText}</legend>
      <div className="mt-4 overflow-x-auto pb-2">
        <table className="w-full min-w-[620px] border-separate border-spacing-1 text-center text-xs text-[#16203F]">
          <thead>
            <tr>
              <th scope="col" className="w-16 px-2 py-2 text-left font-semibold text-slate-600">Heure</th>
              {weekdays.map((day) => <th key={day} scope="col" className="px-2 py-2 font-semibold text-slate-800">{day}</th>)}
            </tr>
          </thead>
          <tbody>
            {hourlySlots.map(({ start, value }) => (
              <tr key={value}>
                <th scope="row" className="whitespace-nowrap px-2 py-1 text-left font-medium text-slate-600">{start} h</th>
                {weekdays.map((day) => {
                  const slot = `${day} ${value}`;
                  const selectable = availableSlots.includes(slot);
                  const selected = selectedSlots.includes(slot);
                  return (
                    <td key={slot} className="p-0">
                      {selectable ? (
                        <button
                          type="button"
                          aria-label={`${selected ? "Retirer" : "Choisir"} ${day}, ${value}`}
                          aria-pressed={selected}
                          title={`${day} ${value}`}
                          onClick={() => onToggle(slot)}
                          className={`h-10 w-full border text-sm font-semibold transition-colors ${selected ? "border-[#1C2C6B] bg-[#1C2C6B] text-white" : "border-[#D9DCE5] bg-white text-[#16203F] hover:border-[#1C2C6B]"}`}
                        >
                          {selected ? "✓" : ""}
                        </button>
                      ) : (
                        <span aria-label={`${day}, ${value} : indisponible`} className="block h-10 bg-[repeating-linear-gradient(135deg,#EEF0F4_0,#EEF0F4_5px,#E1E4EA_5px,#E1E4EA_6px)]" />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-sm text-slate-600">{helpText}</p>
      {selectedSlots.map((slot) => <input key={slot} type="hidden" name="availability_slots[]" value={slot} />)}
    </fieldset>
  );
}

export default function ReservationFlow({
  selectedOffer,
  offerType,
}: {
  selectedOffer: string;
  offerType: OfferType;
}) {
  const [groups, setGroups] = useState<OpenGroup[]>([]);
  const [groupsStatus, setGroupsStatus] = useState<GroupLoadStatus>(() =>
    offerType === "group" ? "loading" : "ready",
  );
  const [groupLoadError, setGroupLoadError] = useState("");
  const [groupRetry, setGroupRetry] = useState(0);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [declinedGroupIds, setDeclinedGroupIds] = useState<string[]>([]);
  const [selectedAvailabilitySlots, setSelectedAvailabilitySlots] = useState<string[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [availabilityStatus, setAvailabilityStatus] = useState<"loading" | "ready" | "error">("loading");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (offerType !== "group") return;
    let isActive = true;
    const loadGroups = async () => {
      try {
        const response = await fetch(`/api/public/groups?offer=${encodeURIComponent(selectedOffer)}`, {
          signal: AbortSignal.timeout(10000),
        });
        if (!isActive) return;
        if (!response.ok) {
          setGroupLoadError("Impossible de charger les groupes ouverts. Vous pouvez quand même proposer une demande de groupe avec vos disponibilités, ou réessayer.");
          setGroupsStatus("error");
          return;
        }
        const result = await response.json() as { groups: OpenGroup[] };
        setGroups(result.groups);
        setGroupsStatus("ready");
      } catch {
        if (!isActive) return;
        setGroupLoadError("La recherche des groupes a expiré. Vous pouvez proposer une demande de groupe avec vos disponibilités, ou réessayer.");
        setGroupsStatus("error");
      }
    };
    void loadGroups();

    return () => {
      isActive = false;
    };
  }, [offerType, selectedOffer, groupRetry]);

  useEffect(() => {
    let isActive = true;
    const loadAvailability = async () => {
      try {
        const response = await fetch("/api/public/availability", { signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error("Availability request failed");
        const result = await response.json() as { slots: string[] };
        if (!isActive) return;
        setAvailableSlots(result.slots);
        setSelectedAvailabilitySlots((current) => current.filter((slot) => result.slots.includes(slot)));
        setAvailabilityStatus("ready");
      } catch {
        if (!isActive) return;
        setAvailabilityStatus("error");
      }
    };

    void loadAvailability();
    return () => {
      isActive = false;
    };
  }, [offerType]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    if (offerType === "group" && groupsStatus === "loading") {
      setErrorMessage("Attendez le chargement des groupes avant d’envoyer le formulaire.");
      return;
    }

    const selectedGroup = groups.find((group) => group.id === selectedGroupId);
    const groupsAvailable = groups.length > 0;
    const declinedAllGroups = groupsAvailable && groups.every((group) => declinedGroupIds.includes(group.id));

    if (offerType === "group" && groupsAvailable && !selectedGroup && !declinedAllGroups) {
      setErrorMessage("Choisissez un groupe ouvert ou indiquez que vous n’êtes pas disponible sur ces créneaux.");
      return;
    }

    const formData = new FormData(form);
    const text = (name: string) => String(formData.get(name) ?? "").trim();
    const availabilitySlots = selectedAvailabilitySlots;
    const registrationType = offerType === "individual" ? 1 : selectedGroup ? 2 : 3;

    if (registrationType !== 2 && availabilitySlots.length === 0) {
      setErrorMessage("Sélectionnez au moins un créneau disponible.");
      return;
    }

    const level = text("french_level");
    const offerDetails = selectedGroup
      ? `Groupe ${selectedGroup.group_name} – ${selectedGroup.schedule_description}`
      : `Disponibilités : ${availabilitySlots.join(" ; ")}`;

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/public/reservations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          french_level: level,
          offer: selectedOffer,
          offer_details: offerDetails,
          availability_slots: availabilitySlots,
          registration_type: registrationType,
          selected_group_id: selectedGroup?.id ?? null,
          comment: text("comment"),
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setErrorMessage(`L’envoi a échoué : ${result.error ?? "erreur inattendue"}`);
        return;
      }

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setErrorMessage(`L’envoi a échoué : ${error instanceof Error ? error.message : "erreur inattendue"}`);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <section role="status" className="mx-auto mb-16 max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <h2 className="text-2xl font-bold text-slate-900">Merci pour votre temps et votre confiance.</h2>
        <p className="mt-4 text-lg leading-8 text-slate-600">Rendez-Vous reviendra vers vous dès que possible.</p>
        <Link href="/#programs" className="mt-8 inline-flex rounded-full bg-red-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-red-500">
          Retour aux cours
        </Link>
      </section>
    );
  }

  const declinedAllGroups = groups.length > 0 && groups.every((group) => declinedGroupIds.includes(group.id));
  const showSchedule = offerType === "individual"
    || (groupsStatus === "ready" && (groups.length === 0 || declinedAllGroups))
    || (offerType === "group" && groupsStatus === "error");

  return (
    <form onSubmit={handleSubmit} className="mb-16 bg-transparent">
      <fieldset className="border-t border-[#1C2C6B] py-7">
        <legend className="pr-4 text-xs font-bold uppercase tracking-[0.12em] text-[#16203F]">1 · Votre groupe de niveau</legend>
        <h2 className="mt-5 text-base font-medium text-[#16203F]">Je m’inscris dans un groupe de niveau :</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {levels.map((level) => (
            <label key={level.value} className="cursor-pointer">
              <input type="radio" name="french_level" value={level.value} required className="peer sr-only" />
              <span className="inline-flex min-h-10 min-w-12 items-center justify-center border border-[#D9DCE5] px-3 text-sm text-[#16203F] peer-checked:border-[#1C2C6B] peer-checked:bg-[#1C2C6B] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#D9B45A]">{level.label}</span>
            </label>
          ))}
        </div>
        <Link href="/#faq-niveau-francais" className="mt-4 inline-block text-sm text-[#747C90] underline underline-offset-4">
          Je ne connais pas mon niveau ? Cliquez ici.
        </Link>
      </fieldset>

      {offerType === "group" && groupsStatus === "ready" && groups.length === 0 ? (
        <p role="status" className="border-t border-slate-200 py-6 text-base font-bold leading-7 text-slate-800">
          <span className="block">Aucun groupe n’est actuellement ouvert pour ce cours.</span>
          <span className="block">Indiquez vos disponibilités ci-dessous et un groupe sera créé lorsque suffisamment d’étudiants se seront inscrits.</span>
        </p>
      ) : offerType === "group" && (
        <fieldset className="border-t border-[#1C2C6B] py-7">
          <legend className="pr-4 text-xs font-bold uppercase tracking-[0.12em] text-[#16203F]">Je veux rejoindre ce groupe</legend>
          <h2 className="mt-5 text-base font-medium text-[#16203F]">Choisissez un groupe proposé :</h2>
          {groupsStatus === "loading" && <p role="status" className="mt-3 text-sm text-slate-600">Recherche des groupes ouverts…</p>}
          {groupsStatus === "error" && (
            <div role="alert" className="mt-3 text-sm text-red-700">
              <p>{groupLoadError}</p>
              <button type="button" onClick={() => { setGroupsStatus("loading"); setGroupRetry((retry) => retry + 1); }} className="mt-2 font-semibold underline">
                Réessayer
              </button>
            </div>
          )}
          {groupsStatus === "ready" && groups.length > 0 && (
            <div className="mt-3">
              {groups.map((group) => (
                <div key={group.id} className="grid gap-3 border-t border-slate-200 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center">
                  <div>
                    <p className="font-semibold text-slate-900">{group.offer} – Groupe {group.group_name}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{group.schedule_description}</p>
                    {group.starts_on && group.ends_on && <p className="mt-1 text-xs text-slate-500">Du {group.starts_on} au {group.ends_on}</p>}
                  </div>
                  <button
                    type="button"
                    aria-pressed={selectedGroupId === group.id}
                    onClick={() => { setSelectedGroupId(group.id); setDeclinedGroupIds([]); setErrorMessage(""); }}
                    className={`min-h-10 px-4 py-2 text-sm font-semibold ${selectedGroupId === group.id ? "bg-[#1C2C6B] text-white" : "border border-[#1C2C6B] text-[#1C2C6B] hover:bg-[#EEF1F8]"}`}
                  >
                    Oui, je le veux.
                  </button>
                  <button
                    type="button"
                    aria-pressed={declinedGroupIds.includes(group.id) && !selectedGroupId}
                    onClick={() => {
                      setSelectedGroupId("");
                      setDeclinedGroupIds((current) => current.includes(group.id) ? current : [...current, group.id]);
                      setErrorMessage("");
                    }}
                    className="min-h-10 border border-[#D7D4CC] px-4 py-2 text-sm text-[#747C90] transition hover:border-[#1C2C6B] hover:text-[#1C2C6B]"
                  >
                    Non, indisponible
                  </button>
                </div>
              ))}
            </div>
          )}
        </fieldset>
      )}

      {showSchedule && availabilityStatus === "loading" && <p role="status" className="border-t border-slate-200 py-6 text-sm text-slate-600">Chargement des disponibilités…</p>}
      {showSchedule && availabilityStatus === "error" && <p role="alert" className="border-t border-slate-200 py-6 text-sm text-red-700">Impossible de charger les disponibilités. Vérifiez que des créneaux sont ouverts dans Admin &gt; Planning, puis rechargez le formulaire.</p>}
      {showSchedule && offerType === "individual" && availabilityStatus === "ready" && availableSlots.length === 0 && <p role="status" className="border-t border-slate-200 py-6 text-sm text-slate-600">Aucun créneau n’est actuellement disponible. Revenez un peu plus tard.</p>}
      {showSchedule && availabilityStatus === "ready" && (availableSlots.length > 0 || offerType === "group") && (
        <AvailabilityPicker
          availableSlots={availableSlots}
          selectedSlots={selectedAvailabilitySlots}
          helpText={offerType === "group"
            ? "Pour une demande de création de groupe, choisissez uniquement parmi les créneaux ouverts dans le planning."
            : "Vous pouvez sélectionner autant de jours / heures que vous souhaitez."}
          legendText={offerType === "individual" ? "2 · Vos disponibilités" : "2 · Vos disponibilités"}
          showLegend={true}
          onToggle={(slot) => setSelectedAvailabilitySlots((current) => current.includes(slot) ? current.filter((item) => item !== slot) : [...current, slot])}
        />
      )}

      <label className="block border-t border-[#D7D4CC] py-6 text-sm font-medium text-[#16203F]">
        Une question, une information complémentaire ?
        <textarea name="comment" rows={5} className={inputClassName} />
      </label>

      <div className="border-t border-[#D7D4CC] py-6">
        {errorMessage && <p role="alert" className="mb-4 text-sm font-semibold text-red-700">{errorMessage}</p>}
        <button
          type="submit"
          disabled={isSubmitting || (offerType === "group" && groupsStatus === "loading")}
          className="inline-flex min-h-12 items-center justify-center bg-[#D9A93A] px-7 py-3 text-sm font-semibold text-[#16203F] transition hover:bg-[#E9BC55] disabled:cursor-wait disabled:opacity-60"
        >
          {isSubmitting ? "Envoi en cours…" : "Envoyer le formulaire"}
        </button>
      </div>
    </form>
  );
}
