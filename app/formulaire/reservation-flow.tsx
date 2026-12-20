"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSiteCurrency } from "../site-currency";
import type { OfferLevel, OfferPriceMatrix } from "../../lib/course-offers";

export type OfferType = "individual" | "group" | "both";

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
const weekdays = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const hourlySlots = Array.from({ length: 10 }, (_, index) => {
  const start = index + 10;
  const end = start + 1;
  return { start, value: `${String(start).padStart(2, "0")}:00–${String(end).padStart(2, "0")}:00` };
});

const inputClassName =
  "mt-2 min-h-12 w-full border border-[#D8D9DE] bg-white px-4 py-3 text-[#16203F] placeholder:text-[#747C90] focus:border-[#1C2C6B] focus:outline-none focus:ring-2 focus:ring-[#D9B45A]/40";
const priceKeys = {
  individual: {
    beginner: { INR: "price_individual_beginner_inr", EUR: "price_individual_beginner_eur" },
    advanced: { INR: "price_individual_advanced_inr", EUR: "price_individual_advanced_eur" },
  },
  group: {
    beginner: { INR: "price_group_beginner_inr", EUR: "price_group_beginner_eur" },
    advanced: { INR: "price_group_advanced_inr", EUR: "price_group_advanced_eur" },
  },
} as const;

function formatFrenchDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(year, month - 1, day)));
}

function isBeforeToday(value: string) {
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return value.slice(0, 10) < todayKey;
}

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
                          className={`h-10 w-full border text-sm font-semibold transition-colors ${selected ? "border-[#1C2C6B] bg-[#1C2C6B] text-white" : "border-[#86CFA3] bg-[#DCF5E4] text-[#166534] hover:border-[#2F855A] hover:bg-[#C5EBD4]"}`}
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
  initialCourseType,
  offerDifficulty,
  offerLevel,
  offerLevelRange,
  offerPrices,
  groupMinimums = { beginner: 4, advanced: 3, other: 4 },
}: {
  selectedOffer: string;
  offerType: OfferType;
  initialCourseType: "individual" | "group";
  offerDifficulty: "beginner" | "advanced";
  offerLevel: OfferLevel;
  offerLevelRange?: string;
  offerPrices: OfferPriceMatrix | null;
  groupMinimums?: { beginner: number; advanced: number; other: number };
}) {
  const [selectedCourseType, setSelectedCourseType] = useState<"individual" | "group">(initialCourseType);
  const [selectedDifficulty, setSelectedDifficulty] = useState<"beginner" | "advanced">(offerDifficulty);
  const activeCourseType = offerType === "both" ? selectedCourseType : offerType;
  const minimumPeople = offerLevelRange ? groupMinimums.other : selectedDifficulty === "advanced" ? groupMinimums.advanced : groupMinimums.beginner;
  const difficultyOptions = (() => {
    if (offerLevel === "beginner_intermediate") return ["beginner"] as const;
    if (offerLevel === "advanced") return ["advanced"] as const;
    if (offerLevel === "other" && offerLevelRange) {
      const [start, end] = offerLevelRange.split("-");
      const levelsInRange = ["A1", "A2", "B1", "B2", "C1", "C2"];
      const startIndex = levelsInRange.indexOf(start);
      const endIndex = levelsInRange.indexOf(end);
      return [
        ...(startIndex >= 0 && startIndex <= 2 ? ["beginner"] as const : []),
        ...(endIndex >= 3 ? ["advanced"] as const : []),
      ];
    }
    return ["beginner", "advanced"] as const;
  })();
  const customRange = offerLevelRange?.split("-");
  const customRangeStart = customRange?.[0] ? levels.findIndex((level) => level.value === customRange[0]) : -1;
  const customRangeEnd = customRange?.[1] ? levels.findIndex((level) => level.value === customRange[1]) : -1;
  const visibleLevels = levels.filter((level) => {
    const levelIndex = levels.findIndex((item) => item.value === level.value);
    const inCustomRange = customRangeStart < 0 || customRangeEnd < 0 || (levelIndex >= customRangeStart && levelIndex <= customRangeEnd);
    const matchesDifficulty = selectedDifficulty === "beginner"
      ? ["COMPLETE BEGINNER", "A1", "A2", "B1"].includes(level.value)
      : ["B2", "C1", "C2"].includes(level.value);
    return inCustomRange && matchesDifficulty;
  });
  const currency = useSiteCurrency();
  const currentPrice = offerPrices?.[priceKeys[activeCourseType][selectedDifficulty][currency]] ?? null;
  const [groups, setGroups] = useState<OpenGroup[]>([]);
  const [groupsStatus, setGroupsStatus] = useState<GroupLoadStatus>(() =>
    activeCourseType === "group" ? "loading" : "ready",
  );
  const [groupLoadError, setGroupLoadError] = useState("");
  const [groupRetry, setGroupRetry] = useState(0);
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [selectedFrenchLevel, setSelectedFrenchLevel] = useState("");
  const [unknownLevel, setUnknownLevel] = useState(false);
  const [declinedGroupIds, setDeclinedGroupIds] = useState<string[]>([]);
  const [selectedAvailabilitySlots, setSelectedAvailabilitySlots] = useState<string[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [availabilityStatus, setAvailabilityStatus] = useState<"loading" | "ready" | "error">("loading");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (activeCourseType !== "group") {
      setGroups([]);
      setGroupsStatus("ready");
      return;
    }
    setGroupsStatus("loading");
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
  }, [activeCourseType, selectedOffer, groupRetry]);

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
  }, [activeCourseType]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    if (activeCourseType === "group" && groupsStatus === "loading") {
      setErrorMessage("Attendez le chargement des groupes avant d’envoyer le formulaire.");
      return;
    }

    const levelMatchesGroup = (group: OpenGroup) =>
      selectedFrenchLevel !== "" &&
      (group.group_name === selectedFrenchLevel || group.group_name.toUpperCase().includes(selectedFrenchLevel));
    const matchingGroup = groups.find(levelMatchesGroup);
    const selectedGroup = groups.find((group) => group.id === selectedGroupId) ?? (!declinedGroupIds.includes(matchingGroup?.id ?? "") ? matchingGroup : undefined);

    if (activeCourseType === "group" && !unknownLevel && selectedFrenchLevel === "") {
      setErrorMessage("Choisissez votre niveau avant d’envoyer le formulaire.");
      return;
    }

    const formData = new FormData(form);
    const text = (name: string) => String(formData.get(name) ?? "").trim();
    const availabilitySlots = selectedAvailabilitySlots;
    const registrationType = activeCourseType === "individual" ? 1 : selectedGroup ? 2 : 3;

    if (registrationType !== 2 && !unknownLevel && availabilitySlots.length === 0) {
      setErrorMessage("Sélectionnez au moins un créneau disponible.");
      return;
    }

    const level = unknownLevel ? "NIVEAU INCONNU" : selectedFrenchLevel || text("french_level");
    const offerDetails = selectedGroup && !declinedGroupIds.includes(selectedGroup.id)
      ? `Groupe ${selectedGroup.group_name} – ${selectedGroup.schedule_description}`
      : availabilitySlots.length > 0
        ? `Disponibilités : ${availabilitySlots.join(" ; ")}`
        : "Niveau à déterminer avec un professeur";

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/public/reservations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          french_level: level,
          offer: selectedOffer,
          offer_difficulty: selectedDifficulty,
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

  const matchingOpenGroup = selectedFrenchLevel
    ? groups.find((group) => group.group_name === selectedFrenchLevel || group.group_name.toUpperCase().includes(selectedFrenchLevel))
    : undefined;
  const declinedMatchingGroup = Boolean(matchingOpenGroup && declinedGroupIds.includes(matchingOpenGroup.id));
  const showSchedule = activeCourseType === "individual"
    || (!unknownLevel && groupsStatus === "ready" && (!matchingOpenGroup || declinedMatchingGroup))
    || (activeCourseType === "group" && groupsStatus === "error");
  return (
    <form onSubmit={handleSubmit} className="mb-16 bg-transparent">
      <fieldset className="border-b border-slate-200 py-6">
        <legend className="sr-only">Type de cours et difficulté</legend>
        <div className="flex flex-wrap items-center gap-2">
          {offerType === "both" && (
            <div className="inline-flex border border-[#D9DCE5] bg-white p-1" role="group" aria-label="Choisir le type de cours">
              <button type="button" aria-pressed={selectedCourseType === "individual"} onClick={() => { setSelectedCourseType("individual"); setSelectedGroupId(""); setDeclinedGroupIds([]); setErrorMessage(""); }} className={`min-h-10 px-4 text-sm font-semibold ${selectedCourseType === "individual" ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-slate-100"}`}>Individuel</button>
              <button type="button" aria-pressed={selectedCourseType === "group"} onClick={() => { setSelectedCourseType("group"); setSelectedGroupId(""); setDeclinedGroupIds([]); setErrorMessage(""); }} className={`min-h-10 px-4 text-sm font-semibold ${selectedCourseType === "group" ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-slate-100"}`}>Groupe</button>
            </div>
          )}
          <div className="inline-flex border border-[#D9DCE5] bg-white p-1" role="group" aria-label="Choisir la difficulté">
            {difficultyOptions.map((level) => (
              <button key={level} type="button" aria-pressed={selectedDifficulty === level} onClick={() => {
                setSelectedDifficulty(level);
                setSelectedFrenchLevel("");
                setUnknownLevel(false);
                setSelectedGroupId("");
                setDeclinedGroupIds([]);
              }} className={`min-h-10 px-4 text-sm font-semibold ${selectedDifficulty === level ? "bg-[#1C2C6B] text-white" : "text-[#16203F] hover:bg-slate-100"}`}>
                {level === "beginner" ? "Beginner" : "Advanced"}
              </button>
            ))}
          </div>
          {currentPrice !== null && (
            <div className="min-h-12 inline-flex items-center border border-[#D9DCE5] bg-white px-4 text-sm font-semibold text-[#1C2C6B]">
              {new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(currentPrice)} / séance
            </div>
          )}
        </div>
      </fieldset>
      <fieldset className="py-7">
        <legend className="pr-4 text-xs font-bold uppercase tracking-[0.12em] text-[#16203F]">1 - Précisez votre niveau</legend>
        <div className="mt-4 flex flex-wrap gap-2">
          {visibleLevels.map((level) => (
            <label key={level.value} className="cursor-pointer">
              <input type="radio" name="french_level" value={level.value} checked={selectedFrenchLevel === level.value} required={!unknownLevel} onChange={() => { setSelectedFrenchLevel(level.value); setUnknownLevel(false); setSelectedGroupId(""); setDeclinedGroupIds([]); setErrorMessage(""); }} className="peer sr-only" />
              <span className="inline-flex min-h-10 min-w-12 items-center justify-center border border-[#D9DCE5] px-3 text-sm text-[#16203F] peer-checked:border-[#1C2C6B] peer-checked:bg-[#1C2C6B] peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#D9B45A]">{level.label}</span>
            </label>
          ))}
        </div>
        <button type="button" onClick={() => { setUnknownLevel(true); setSelectedFrenchLevel(""); setSelectedGroupId(""); setDeclinedGroupIds([]); setErrorMessage(""); }} className="mt-4 inline-block text-sm text-[#747C90] underline underline-offset-4">
          Je ne connais pas mon niveau ? Cliquez ici.
        </button>
      </fieldset>

      {activeCourseType === "group" && groupsStatus === "loading" && (
        <p role="status" className="border-t border-slate-200 py-6 text-sm text-slate-600">Recherche des groupes ouverts…</p>
      )}

      {activeCourseType === "group" && groupsStatus === "error" && (
        <div role="alert" className="border-t border-slate-200 py-6 text-sm text-red-700">
          <p>{groupLoadError}</p>
          <button type="button" onClick={() => { setGroupsStatus("loading"); setGroupRetry((retry) => retry + 1); }} className="mt-2 font-semibold underline">
            Réessayer
          </button>
        </div>
      )}

      {activeCourseType === "group" && groupsStatus === "ready" && unknownLevel && (
        <section className="border-t border-[#1C2C6B] py-6">
          <div className="bg-[#ECE9E1] px-5 py-5 text-[#16203F]">
            <h2 className="text-base font-semibold">Pas de souci : nous trouverons votre niveau ensemble.</h2>
            <p className="mt-2 text-sm leading-6">Envoyez votre demande : un professeur vous contactera pour vous proposer votre niveau.</p>
          </div>
        </section>
      )}

      {activeCourseType === "group" && groupsStatus === "ready" && selectedFrenchLevel && matchingOpenGroup && !declinedMatchingGroup && (
        <section className="border-t border-[#1C2C6B] py-6">
          <div className="bg-[#ECE9E1] px-5 py-5 text-[#16203F]">
            <h2 className="text-base font-semibold">Un groupe {matchingOpenGroup.group_name} est ouvert.</h2>
            <p className="mt-2 text-sm leading-6">{matchingOpenGroup.schedule_description}</p>
            {matchingOpenGroup.ends_on && (
              <div className="mt-2 text-xs leading-5 text-[#555A6B]">
                {matchingOpenGroup.starts_on && !isBeforeToday(matchingOpenGroup.starts_on) && <p>Début: {formatFrenchDate(matchingOpenGroup.starts_on)}</p>}
                <p>Fin: le {formatFrenchDate(matchingOpenGroup.ends_on)}</p>
              </div>
            )}
            <button type="button" onClick={() => { setSelectedGroupId(""); setDeclinedGroupIds((current) => current.includes(matchingOpenGroup.id) ? current : [...current, matchingOpenGroup.id]); setErrorMessage(""); }} className="mt-3 text-sm text-[#747C90] underline underline-offset-4">
              Cet horaire ne vous convient pas ?
            </button>
          </div>
        </section>
      )}

      {activeCourseType === "group" && groupsStatus === "ready" && selectedFrenchLevel && matchingOpenGroup && declinedMatchingGroup && (
        <section className="border-t border-[#1C2C6B] py-6">
          <div className="bg-[#ECE9E1] px-5 py-5 text-[#16203F]">
            <h2 className="text-base font-semibold">Un groupe {matchingOpenGroup.group_name} est ouvert.</h2>
            <p className="mt-2 text-sm leading-6">{matchingOpenGroup.schedule_description}</p>
            <p className="mt-3 text-sm leading-6">Proposez vos disponibilités : nous ouvrons un autre groupe {matchingOpenGroup.group_name} à l’horaire qui vous convient, dès {minimumPeople} personnes.</p>
            <button type="button" onClick={() => { setSelectedGroupId(""); setDeclinedGroupIds((current) => current.filter((id) => id !== matchingOpenGroup.id)); setErrorMessage(""); }} className="mt-3 text-sm text-[#747C90] underline underline-offset-4">
              Finalement, rejoindre le groupe existant
            </button>
          </div>
        </section>
      )}

      {activeCourseType === "group" && groupsStatus === "ready" && selectedFrenchLevel && !matchingOpenGroup && (
        <section className="border-t border-[#1C2C6B] py-6">
          <div className="bg-[#ECE9E1] px-5 py-5 text-[#16203F]">
            <h2 className="text-base font-semibold">Pas encore de groupe {selectedFrenchLevel} : créons-le ensemble.</h2>
            <p className="mt-2 text-sm leading-6">Le groupe ouvre dès {minimumPeople} personnes. Indiquez vos disponibilités : nous vous ferons rejoindre dès qu’un horaire conviendra à tous.</p>
          </div>
        </section>
      )}

      {showSchedule && availabilityStatus === "loading" && <p role="status" className="border-t border-slate-200 py-6 text-sm text-slate-600">Chargement des disponibilités…</p>}
      {showSchedule && availabilityStatus === "error" && <p role="alert" className="border-t border-slate-200 py-6 text-sm text-red-700">Impossible de charger les disponibilités. Vérifiez que des créneaux sont ouverts dans Admin &gt; Planning, puis rechargez le formulaire.</p>}
      {showSchedule && activeCourseType === "individual" && availabilityStatus === "ready" && availableSlots.length === 0 && <p role="status" className="border-t border-slate-200 py-6 text-sm text-slate-600">Aucun créneau n’est actuellement disponible. Revenez un peu plus tard.</p>}
      {showSchedule && availabilityStatus === "ready" && (availableSlots.length > 0 || activeCourseType === "group") && (
        <AvailabilityPicker
          availableSlots={availableSlots}
          selectedSlots={selectedAvailabilitySlots}
          helpText={activeCourseType === "group"
            ? "Pour une demande de création de groupe, choisissez uniquement parmi les créneaux ouverts dans le planning."
            : "Vous pouvez sélectionner autant d’heures que vous souhaitez."}
          legendText="2 - Indiquez vos disponibilités"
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
          disabled={isSubmitting || (activeCourseType === "group" && groupsStatus === "loading")}
          className="inline-flex min-h-12 items-center justify-center bg-[#D9A93A] px-7 py-3 text-sm font-semibold text-[#16203F] transition hover:bg-[#E9BC55] disabled:cursor-wait disabled:opacity-60"
        >
          {isSubmitting ? "Envoi en cours…" : "Réserver"}
        </button>
      </div>
    </form>
  );
}
