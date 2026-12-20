"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { Image as ImageIcon, Minus, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import Link from "next/link";
import { offerSkillKeys, type CourseOffer, type OfferSkill } from "../../../lib/course-offers";
import MarkdownContent from "../../markdown-content";
import OfferMedia from "../../offer-media";

type AccessStatus = "checking" | "signed-out" | "ready" | "denied" | "error";
type OfferEditorLanguage = "fr" | "en";
type LocalizedOfferField = "name" | "subtitle" | "description" | "description_title" | "detail_points" | "thoughts" | "final_question";
type LocalizedOfferFormKey = `${LocalizedOfferField}_${OfferEditorLanguage}`;
const offerPriceRows = [
  { type: "group", difficulty: "beginner", label: "Groupe · Débutant / Intermédiaire", inr: "price_group_beginner_inr", eur: "price_group_beginner_eur" },
  { type: "group", difficulty: "advanced", label: "Groupe · Avancé", inr: "price_group_advanced_inr", eur: "price_group_advanced_eur" },
  { type: "individual", difficulty: "beginner", label: "Individuel · Débutant / Intermédiaire", inr: "price_individual_beginner_inr", eur: "price_individual_beginner_eur" },
  { type: "individual", difficulty: "advanced", label: "Individuel · Avancé", inr: "price_individual_advanced_inr", eur: "price_individual_advanced_eur" },
] as const;
type OfferPriceFormKey = typeof offerPriceRows[number]["inr" | "eur"];
type OfferForm = {
  category: CourseOffer["category"];
  offer_level: CourseOffer["offer_level"];
  offer_level_custom: string;
  name_fr: string;
  name_en: string;
  name_es: string;
  subtitle_fr: string;
  subtitle_en: string;
  subtitle_es: string;
  description_fr: string;
  description_en: string;
  description_es: string;
  description_title_fr: string;
  description_title_en: string;
  description_title_es: string;
  min_people_beginner: string;
  min_people_advanced: string;
  min_people_other: string;
  detail_points_fr: string;
  detail_points_en: string;
  detail_points_es: string;
  thoughts_fr: string;
  thoughts_en: string;
  skills: OfferSkill[];
  common_group_fr: string;
  common_group_en: string;
  common_individual_fr: string;
  common_individual_en: string;
  final_question_fr: string;
  final_question_en: string;
  final_question_es: string;
} & Record<OfferPriceFormKey, string>;

const customOfferLevelRanges = ["A1", "A2", "B1", "B2", "C1", "C2"].flatMap((start, index, levels) =>
  levels.slice(index + 1).map((end) => ({ value: `${start}-${end}`, label: `${start} à ${end}` })),
);

const emptyForm: OfferForm = {
  category: "individual",
  offer_level: "multi_level",
  offer_level_custom: "",
  name_fr: "",
  name_en: "",
  name_es: "",
  subtitle_fr: "",
  subtitle_en: "",
  subtitle_es: "",
  description_fr: "",
  description_en: "",
  description_es: "",
  description_title_fr: "",
  description_title_en: "",
  description_title_es: "",
  price_individual_beginner_inr: "",
  price_individual_beginner_eur: "",
  price_individual_advanced_inr: "",
  price_individual_advanced_eur: "",
  price_group_beginner_inr: "",
  price_group_beginner_eur: "",
  price_group_advanced_inr: "",
  price_group_advanced_eur: "",
  min_people_beginner: "4",
  min_people_advanced: "3",
  min_people_other: "4",
  detail_points_fr: "",
  detail_points_en: "",
  detail_points_es: "",
  thoughts_fr: "",
  thoughts_en: "",
  skills: [],
  common_group_fr: "",
  common_group_en: "",
  common_individual_fr: "",
  common_individual_en: "",
  final_question_fr: "",
  final_question_en: "",
  final_question_es: "",
};

const fieldClassName = "mt-2 min-h-11 w-full rounded-md border border-[#D6CFC2] bg-white px-3 py-2 text-sm text-[#16203F] focus:border-[#1C2C6B] focus:outline-none focus:ring-2 focus:ring-[#D9B45A]/30";
const textareaClassName = `${fieldClassName} min-h-24`;

function MarkdownDescriptionField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="min-w-0">
      <label className="block text-sm font-semibold text-slate-800">
        {label}
        <textarea value={value} onChange={(event) => onChange(event.target.value)} className={textareaClassName} />
      </label>
      <div className="mt-3 border-t border-slate-200 pt-3">
        <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Aperçu</p>
        {value.trim()
          ? <MarkdownContent content={value} className="text-sm leading-6 text-slate-700" />
          : <p className="text-sm italic text-slate-400">Aucun descriptif saisi.</p>}
      </div>
    </div>
  );
}

function makeSlug(category: CourseOffer["category"], name: string) {
  const prefix = category === "individual" ? "individuel" : category === "group" ? "groupe" : "cours";
  const suffix = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${prefix}-${suffix || "nouvelle-offre"}`;
}

function toOfferForm(offer: CourseOffer): OfferForm {
  return {
    category: offer.category,
    offer_level: offer.offer_level ?? "multi_level",
    offer_level_custom: offer.offer_level_custom ?? "",
    name_fr: offer.name_fr,
    name_en: offer.name_en,
    name_es: offer.name_es,
    subtitle_fr: offer.subtitle_fr,
    subtitle_en: offer.subtitle_en,
    subtitle_es: offer.subtitle_es,
    description_fr: offer.description_fr,
    description_en: offer.description_en,
    description_es: offer.description_es,
    description_title_fr: offer.description_title_fr,
    description_title_en: offer.description_title_en,
    description_title_es: offer.description_title_es,
    price_individual_beginner_inr: offer.price_individual_beginner_inr === null ? "" : String(offer.price_individual_beginner_inr),
    price_individual_beginner_eur: offer.price_individual_beginner_eur === null ? "" : String(offer.price_individual_beginner_eur),
    price_individual_advanced_inr: offer.price_individual_advanced_inr === null ? "" : String(offer.price_individual_advanced_inr),
    price_individual_advanced_eur: offer.price_individual_advanced_eur === null ? "" : String(offer.price_individual_advanced_eur),
    price_group_beginner_inr: offer.price_group_beginner_inr === null ? "" : String(offer.price_group_beginner_inr),
    price_group_beginner_eur: offer.price_group_beginner_eur === null ? "" : String(offer.price_group_beginner_eur),
    price_group_advanced_inr: offer.price_group_advanced_inr === null ? "" : String(offer.price_group_advanced_inr),
    price_group_advanced_eur: offer.price_group_advanced_eur === null ? "" : String(offer.price_group_advanced_eur),
    min_people_beginner: String(offer.min_people_beginner ?? offer.min_people ?? 4),
    min_people_advanced: String(offer.min_people_advanced ?? offer.min_people ?? 3),
    min_people_other: String(offer.min_people_other ?? offer.min_people ?? 4),
    detail_points_fr: offer.detail_points_fr.join("\n"),
    detail_points_en: offer.detail_points_en.join("\n"),
    detail_points_es: offer.detail_points_es.join("\n"),
    thoughts_fr: offer.thoughts_fr.join("\n"),
    thoughts_en: offer.thoughts_en.join("\n"),
    skills: offer.skills,
    common_group_fr: "",
    common_group_en: "",
    common_individual_fr: "",
    common_individual_en: "",
    final_question_fr: offer.final_question_fr,
    final_question_en: offer.final_question_en,
    final_question_es: offer.final_question_es,
  };
}

export default function OfferDashboard() {
  const [accessStatus, setAccessStatus] = useState<AccessStatus>("checking");
  const [offers, setOffers] = useState<CourseOffer[]>([]);
  const [form, setForm] = useState<OfferForm>(emptyForm);
  const [editingOffer, setEditingOffer] = useState<CourseOffer | null>(null);
  const [isEditorExpanded, setIsEditorExpanded] = useState(false);
  const editorSectionRef = useRef<HTMLElement | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingCommon, setIsSavingCommon] = useState(false);
  const [editorLanguage, setEditorLanguage] = useState<OfferEditorLanguage>("fr");
  const [gifFile, setGifFile] = useState<File | null>(null);
  const [gifPreview, setGifPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  function localizedValue(field: LocalizedOfferField) {
    return form[`${field}_${editorLanguage}` as LocalizedOfferFormKey];
  }

  function updateLocalizedValue(field: LocalizedOfferField, value: string) {
    const key = `${field}_${editorLanguage}` as LocalizedOfferFormKey;
    setForm((current) => ({ ...current, [key]: value }));
  }

  useEffect(() => {
    if (!gifPreview) return;
    return () => URL.revokeObjectURL(gifPreview);
  }, [gifPreview]);

  useEffect(() => {
    if (!photoPreview) return;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  async function loadOffers() {
    const response = await fetch("/api/admin/offers", { cache: "no-store" });
    if (response.status === 401) {
      setAccessStatus("signed-out");
      return false;
    }
    if (!response.ok) {
      const result = await response.json().catch(() => ({})) as { error?: string };
      setErrorMessage(result.error ?? "Impossible de charger les cours.");
      setAccessStatus("error");
      return false;
    }

    const result = await response.json() as { offers: CourseOffer[]; commonContent?: { group: { fr: string[]; en: string[] }; individual: { fr: string[]; en: string[] } } };
    setOffers(result.offers);
    if (result.commonContent) {
      setForm((current) => ({
        ...current,
        common_group_fr: result.commonContent?.group.fr.join("\n") ?? "",
        common_group_en: result.commonContent?.group.en.join("\n") ?? "",
        common_individual_fr: result.commonContent?.individual.fr.join("\n") ?? "",
        common_individual_en: result.commonContent?.individual.en.join("\n") ?? "",
      }));
    }
    setAccessStatus("ready");
    return true;
  }

  useEffect(() => {
    let active = true;
    async function initialize() {
      const response = await fetch("/api/admin/offers", { cache: "no-store" });
      if (!active) return;
      if (response.status === 401) {
        setAccessStatus("signed-out");
        return;
      }
      if (!response.ok) {
        const result = await response.json().catch(() => ({})) as { error?: string };
        setErrorMessage(result.error ?? "Impossible de charger les cours.");
        setAccessStatus("error");
        return;
      }
      const result = await response.json() as { offers: CourseOffer[]; commonContent?: { group: { fr: string[]; en: string[] }; individual: { fr: string[]; en: string[] } } };
      if (!active) return;
      setOffers(result.offers);
      if (result.commonContent) {
        setForm((current) => ({
          ...current,
          common_group_fr: result.commonContent?.group.fr.join("\n") ?? "",
          common_group_en: result.commonContent?.group.en.join("\n") ?? "",
          common_individual_fr: result.commonContent?.individual.fr.join("\n") ?? "",
          common_individual_en: result.commonContent?.individual.en.join("\n") ?? "",
        }));
      }
      setAccessStatus("ready");
    }
    void initialize();
    return () => { active = false; };
  }, []);

  function startEditing(offer: CourseOffer) {
    setEditingOffer(offer);
    setIsEditorExpanded(true);
    setForm({ ...toOfferForm(offer), common_group_fr: form.common_group_fr, common_group_en: form.common_group_en, common_individual_fr: form.common_individual_fr, common_individual_en: form.common_individual_en });
    setGifFile(null);
    setGifPreview(null);
    setPhotoFile(null);
    setPhotoPreview(null);
    setErrorMessage("");
    setSuccessMessage("");
    requestAnimationFrame(() => editorSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function cancelEditing() {
    setEditingOffer(null);
    setForm((current) => ({
      ...emptyForm,
      common_group_fr: current.common_group_fr,
      common_group_en: current.common_group_en,
      common_individual_fr: current.common_individual_fr,
      common_individual_en: current.common_individual_en,
    }));
    setGifFile(null);
    setGifPreview(null);
    setPhotoFile(null);
    setPhotoPreview(null);
    setErrorMessage("");
    setSuccessMessage("");
  }

  async function saveOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    const applicablePriceRows = offerPriceRows.filter((row) => form.category === "individual_group" || form.category === row.type);
    const priceFields = Object.fromEntries(offerPriceRows.flatMap((row) => {
      const applicable = form.category === "individual_group" || form.category === row.type;
      return [
        [row.inr, applicable ? Number(form[row.inr]) : null],
        [row.eur, applicable ? Number(form[row.eur]) : null],
      ];
    })) as Pick<CourseOffer, OfferPriceFormKey>;
    const basePriceInr = Math.min(...applicablePriceRows.map((row) => Number(form[row.inr])));
    const basePriceEur = Math.min(...applicablePriceRows.map((row) => Number(form[row.eur])));

    const payload = {
      category: form.category,
      offer_level: form.offer_level,
      offer_level_custom: form.offer_level === "other" ? form.offer_level_custom : "",
      ...priceFields,
      name_fr: form.name_fr.trim() || form.name_en.trim(),
      name_en: form.name_en.trim(),
      name_es: form.name_es.trim(),
      subtitle_fr: form.subtitle_fr.trim(),
      subtitle_en: form.subtitle_en.trim(),
      subtitle_es: form.subtitle_es.trim(),
      description_fr: form.description_fr.trim(),
      description_en: form.description_en.trim(),
      description_es: form.description_es.trim(),
      description_title_fr: form.description_title_fr.trim(),
      description_title_en: form.description_title_en.trim(),
      description_title_es: form.description_title_es.trim(),
      price_inr: basePriceInr,
      price_eur: basePriceEur,
      min_people: form.offer_level === "advanced"
        ? Number(form.min_people_advanced)
        : form.offer_level === "other"
          ? Number(form.min_people_other)
          : Number(form.min_people_beginner),
      min_people_beginner: Number(form.min_people_beginner),
      min_people_advanced: Number(form.min_people_advanced),
      min_people_other: Number(form.min_people_other),
      requirements_fr: editingOffer?.requirements_fr ?? [],
      requirements_en: editingOffer?.requirements_en ?? [],
      requirements_es: editingOffer?.requirements_es ?? [],
      detail_points_fr: form.detail_points_fr.split("\n").map((point) => point.trim()).filter(Boolean),
      detail_points_en: form.detail_points_en.split("\n").map((point) => point.trim()).filter(Boolean),
      detail_points_es: form.detail_points_es.split("\n").map((point) => point.trim()).filter(Boolean),
      thoughts_fr: form.thoughts_fr.split("\n").map((thought) => thought.trim()).filter(Boolean),
      thoughts_en: form.thoughts_en.split("\n").map((thought) => thought.trim()).filter(Boolean),
      skills: form.skills,
      common_group_fr: form.common_group_fr.split("\n").map((point) => point.trim()).filter(Boolean),
      common_group_en: form.common_group_en.split("\n").map((point) => point.trim()).filter(Boolean),
      common_individual_fr: form.common_individual_fr.split("\n").map((point) => point.trim()).filter(Boolean),
      common_individual_en: form.common_individual_en.split("\n").map((point) => point.trim()).filter(Boolean),
      final_question_fr: form.final_question_fr.trim(),
      final_question_en: form.final_question_en.trim(),
      final_question_es: form.final_question_es.trim(),
    };

    const requestBody = { id: editingOffer?.id, offer: { ...payload, slug: editingOffer?.slug ?? makeSlug(form.category, draftName) } };
    const formData = new FormData();
    formData.append("body", JSON.stringify(requestBody));
    if (gifFile) formData.append("image", gifFile);
    if (photoFile) formData.append("photo", photoFile);

    const response = await fetch("/api/admin/offers", {
      method: editingOffer ? "PATCH" : "POST",
      body: formData,
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({})) as { error?: string };
      setErrorMessage(result.error?.includes("duplicate key")
        ? "Un cours utilise déjà cette adresse. Modifiez son nom ou sa catégorie."
        : result.error ?? "Enregistrement impossible. Vérifiez les champs et votre accès administrateur.");
      setIsSaving(false);
      return;
    }

    const wasEditing = Boolean(editingOffer);
    setEditingOffer(null);
    setForm((current) => ({
      ...emptyForm,
      common_group_fr: current.common_group_fr,
      common_group_en: current.common_group_en,
      common_individual_fr: current.common_individual_fr,
      common_individual_en: current.common_individual_en,
    }));
    setGifFile(null);
    setGifPreview(null);
    setPhotoFile(null);
    setPhotoPreview(null);
    setSuccessMessage(wasEditing ? "Cours mis à jour." : "Cours créé et publié.");
    await loadOffers();
    setIsSaving(false);
  }

  async function saveCommonContent() {
    setIsSavingCommon(true);
    setErrorMessage("");
    setSuccessMessage("");
    const response = await fetch("/api/admin/offers", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "save-common",
        common_group_fr: form.common_group_fr.split("\n").map((point) => point.trim()).filter(Boolean),
        common_group_en: form.common_group_en.split("\n").map((point) => point.trim()).filter(Boolean),
        common_individual_fr: form.common_individual_fr.split("\n").map((point) => point.trim()).filter(Boolean),
        common_individual_en: form.common_individual_en.split("\n").map((point) => point.trim()).filter(Boolean),
      }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({})) as { error?: string };
      setErrorMessage(result.error ?? "Enregistrement des textes communs impossible.");
    } else {
      setSuccessMessage("Textes communs enregistrés.");
      await loadOffers();
    }
    setIsSavingCommon(false);
  }

  async function archiveOffer(offer: CourseOffer) {
    if (!window.confirm(`Supprimer « ${offer.name_fr} » de la page d’accueil ?`)) return;
    const response = await fetch("/api/admin/offers", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "archive", id: offer.id }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({})) as { error?: string };
      setErrorMessage(result.error ?? "Suppression impossible. Vérifiez votre accès administrateur et réessayez.");
      return;
    }

    setSuccessMessage("Cours supprimé de la page d’accueil. Les inscriptions précédentes sont conservées.");
    setErrorMessage("");
    await loadOffers();
  }

  async function restoreOffer(offer: CourseOffer) {
    const response = await fetch("/api/admin/offers", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "restore", id: offer.id }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({})) as { error?: string };
      setErrorMessage(result.error ?? "Restauration impossible. Vérifiez votre accès administrateur et réessayez.");
      return;
    }

    setSuccessMessage("Cours republié.");
    setErrorMessage("");
    await loadOffers();
  }

  if (accessStatus !== "ready") {
    return (
      <section className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {accessStatus === "checking" && <p role="status" className="text-sm text-slate-600">Vérification de l’accès administrateur…</p>}
        {accessStatus === "signed-out" && <Link href="/admin/login" className="font-semibold text-red-700 underline decoration-red-300 underline-offset-4">Se connecter</Link>}
        {accessStatus === "denied" && <p role="alert" className="text-sm text-red-700">Ce compte ne dispose pas des droits administrateur.</p>}
        {accessStatus === "error" && <p role="alert" className="text-sm text-red-700">{errorMessage}</p>}
      </section>
    );
  }

  const activeOffers = offers.filter((offer) => offer.is_active);
  const archivedOffers = offers.filter((offer) => !offer.is_active);
  const draftName = form.name_fr.trim() || form.name_en.trim();

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="border-b border-slate-200 pb-5">
          <h2 className="text-xl font-bold text-slate-900">Textes communs aux cours</h2>
          <p className="mt-1 text-sm text-slate-600">Une ligne correspond à une ligne de la partie droite de chaque cours du même type.</p>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <label className="block text-sm font-semibold text-slate-800">
            Cours de groupe · {editorLanguage === "fr" ? "Français" : "English"}
            <textarea value={editorLanguage === "fr" ? form.common_group_fr : form.common_group_en} onChange={(event) => setForm((current) => ({ ...current, [editorLanguage === "fr" ? "common_group_fr" : "common_group_en"]: event.target.value }))} className={textareaClassName} />
          </label>
          <label className="block text-sm font-semibold text-slate-800">
            Cours individuels · {editorLanguage === "fr" ? "Français" : "English"}
            <textarea value={editorLanguage === "fr" ? form.common_individual_fr : form.common_individual_en} onChange={(event) => setForm((current) => ({ ...current, [editorLanguage === "fr" ? "common_individual_fr" : "common_individual_en"]: event.target.value }))} className={textareaClassName} />
          </label>
        </div>
        <button type="button" onClick={saveCommonContent} disabled={isSavingCommon} className="mt-5 min-h-11 rounded-md bg-[#D9A93A] px-5 py-2 text-sm font-semibold text-[#16203F] hover:bg-[#B8892A] disabled:opacity-60">
          {isSavingCommon ? "Enregistrement…" : "Enregistrer les textes communs"}
        </button>
      </section>

      <section ref={editorSectionRef} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{editingOffer ? "Modifier un cours" : "Créer un cours"}</h2>
            {editingOffer && <p className="mt-1 text-sm text-slate-500">Adresse : /offres/{editingOffer.slug}</p>}
          </div>
          <div className="flex items-center gap-2">
            {editingOffer && <button type="button" onClick={cancelEditing} aria-label="Annuler la modification" title="Annuler la modification" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"><X size={18} /></button>}
            <button
              type="button"
              onClick={() => setIsEditorExpanded((expanded) => !expanded)}
              aria-expanded={isEditorExpanded}
              aria-label={isEditorExpanded ? "Replier le formulaire de cours" : "Déplier le formulaire de cours"}
              title={isEditorExpanded ? "Replier" : "Déplier"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              {isEditorExpanded ? <Minus size={18} /> : <Plus size={18} />}
            </button>
          </div>
        </div>

        {isEditorExpanded && (
        <div>
        <div className="mt-4 flex justify-center">
          <div className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1" role="group" aria-label="Langue d’édition">
            <button type="button" aria-pressed={editorLanguage === "fr"} onClick={() => setEditorLanguage("fr")} className={`min-h-9 rounded-full px-3 text-sm font-semibold transition ${editorLanguage === "fr" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>Français</button>
            <button type="button" aria-pressed={editorLanguage === "en"} onClick={() => setEditorLanguage("en")} className={`min-h-9 rounded-full px-3 text-sm font-semibold transition ${editorLanguage === "en" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>English</button>
          </div>
        </div>

        <form onSubmit={saveOffer} className="mt-6 space-y-6">
          <div className="text-sm font-semibold text-slate-800">
            Adresse du cours
            <p className="mt-2 flex min-h-11 items-center rounded-lg bg-slate-50 px-3 font-normal text-slate-600">/offres/{editingOffer?.slug ?? makeSlug(form.category, draftName)}</p>
          </div>

          <fieldset className="space-y-5 border-t border-slate-200 pt-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-800">
                {editorLanguage === "fr" ? "Nom" : "Name"}
                <input required value={localizedValue("name")} onChange={(event) => updateLocalizedValue("name", event.target.value)} className={fieldClassName} />
              </label>
              {editorLanguage === "en" && <p className="self-end pb-3 text-xs text-slate-500">Le nom français sera conservé. Si vous créez un cours, son nom anglais servira de nom français tant que celui-ci n’est pas saisi.</p>}
            </div>
            <div className="space-y-3 border-t border-slate-200 pt-4">
              <label className="block text-sm font-semibold text-slate-800">
                Sous-titre
                <input value={localizedValue("subtitle")} onChange={(event) => updateLocalizedValue("subtitle", event.target.value)} className={fieldClassName} />
              </label>
            </div>
          </fieldset>

          <fieldset className="space-y-5 border-t-2 border-slate-400 pt-6">
            <div className="grid gap-4 border-b border-slate-200 pb-5 sm:grid-cols-[minmax(0,1fr)_12rem]">
              <label className="block text-sm font-semibold text-slate-800">
                Gif du cours
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  if (file && file.size > 5 * 1024 * 1024) {
                    setErrorMessage("Le GIF ne doit pas dépasser 5 Mo.");
                    setGifFile(null);
                    setGifPreview(null);
                    event.target.value = "";
                    return;
                  }
                  setErrorMessage("");
                  setGifFile(file);
                  setGifPreview(file ? URL.createObjectURL(file) : null);
                }} className={fieldClassName} />
                <span className="mt-1 block text-xs font-normal text-slate-500">GIF animé, JPEG, PNG ou WebP, 5 Mo maximum. Affiché sur les cartes de cours.</span>
              </label>
              <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-500">
                {gifFile?.type === "image/gif" ? (
                  <div className="px-4 text-center text-sm text-slate-600">GIF animé sélectionné. Sa première image fixe sera créée à l’enregistrement.</div>
                ) : gifPreview ? (
                  <Image src={gifPreview} alt="Aperçu du GIF de cours" fill unoptimized className="object-cover" />
                ) : editingOffer?.image_mime_type === "image/gif" ? (
                  <OfferMedia
                    src={`/api/public/offers/${encodeURIComponent(editingOffer.slug)}/image?version=${encodeURIComponent(editingOffer.updated_at)}`}
                    alt={`GIF animé de ${editingOffer.name_fr}`}
                    imageType={editingOffer.image_mime_type}
                    sizes="192px"
                    className="h-full w-full"
                  />
                ) : editingOffer?.image_mime_type ? (
                  <Image src={`/api/public/offers/${encodeURIComponent(editingOffer.slug)}/image?version=${encodeURIComponent(editingOffer.updated_at)}`} alt={`GIF actuel de ${editingOffer.name_fr}`} fill unoptimized className="object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-sm"><ImageIcon size={28} aria-hidden="true" /><span>Aucun GIF ajouté</span></div>
                )}
              </div>
            </div>
            <div className="space-y-3 border-b border-slate-200 pb-5">
              <h3 className="border-l-4 border-slate-300 py-1 pl-3 text-base font-bold text-slate-800">Photo</h3>
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
              <label className="block text-sm font-semibold text-slate-800">
                Sélectionner la photo
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  if (file && file.size > 5 * 1024 * 1024) {
                    setErrorMessage("La photo ne doit pas dépasser 5 Mo.");
                    setPhotoFile(null);
                    setPhotoPreview(null);
                    event.target.value = "";
                    return;
                  }
                  setErrorMessage("");
                  setPhotoFile(file);
                  setPhotoPreview(file ? URL.createObjectURL(file) : null);
                }} className={fieldClassName} />
                <span className="mt-1 block text-xs font-normal text-slate-500">JPEG, PNG ou WebP, 5 Mo maximum. Affichée sur la page du cours.</span>
              </label>
              <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-500">
                {photoPreview ? (
                  <Image src={photoPreview} alt="Aperçu de la photo du cours" fill unoptimized className="object-cover" />
                ) : editingOffer?.photo_mime_type ? (
                  <Image src={`/api/public/offers/${encodeURIComponent(editingOffer.slug)}/image?kind=photo&version=${encodeURIComponent(editingOffer.updated_at)}`} alt={`Photo actuelle de ${editingOffer.name_fr}`} fill unoptimized className="object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-sm"><ImageIcon size={28} aria-hidden="true" /><span>Aucune photo ajoutée</span></div>
                )}
              </div>
            </div>
            </div>
            <fieldset className="space-y-3 border-b border-slate-200 pb-5">
              <legend className="text-base font-bold text-slate-800">Compétences travaillées</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {offerSkillKeys.map((skill) => (
                  <label key={skill} className="flex items-center gap-2 text-sm text-slate-800">
                    <input type="checkbox" checked={form.skills.includes(skill)} onChange={(event) => setForm((current) => ({ ...current, skills: event.target.checked ? [...current.skills, skill] : current.skills.filter((item) => item !== skill) }))} className="h-4 w-4 accent-emerald-700" />
                    {{ speaking: "Parler · production orale", listening: "Écouter · compréhension orale", reading: "Lire · compréhension écrite", writing: "Écrire · production écrite" }[skill]}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="space-y-4 border-b border-slate-200 pb-5">
              <h3 className="border-l-4 border-slate-300 py-1 pl-3 text-base font-bold text-slate-800">Pensées</h3>
              <p className="text-sm text-slate-600">Une bulle par ligne. Markdown accepté : **gras**, *italique* et listes avec -.</p>
              <label className="block text-sm font-semibold text-slate-800">
                {editorLanguage === "fr" ? "Français" : "English"}
                <textarea value={localizedValue("thoughts")} onChange={(event) => updateLocalizedValue("thoughts", event.target.value)} className={textareaClassName} />
              </label>
            </div>
            <div className="space-y-4 border-t border-slate-200 pt-4">
              <h3 className="border-l-4 border-slate-300 py-1 pl-3 text-base font-bold text-slate-800">Titre du descriptif</h3>
              <label className="block text-sm font-semibold text-slate-800">
                {editorLanguage === "fr" ? "Français" : "English"}
                <input value={localizedValue("description_title")} onChange={(event) => updateLocalizedValue("description_title", event.target.value)} className={fieldClassName} />
              </label>
            </div>
            <div className="space-y-4">
              <h3 className="border-l-4 border-slate-300 py-1 pl-3 text-base font-bold text-slate-800">Texte Descriptif</h3>
              <p className="text-sm leading-6 text-slate-600">
                Mise en forme : <code className="rounded bg-slate-100 px-1 py-0.5">**gras**</code>, <code className="rounded bg-slate-100 px-1 py-0.5">*italique*</code>, ligne vide pour un paragraphe, <code className="rounded bg-slate-100 px-1 py-0.5">- élément</code> pour une liste, ou nouvelle ligne pour un retour à la ligne.
              </p>
              <MarkdownDescriptionField
                label={editorLanguage === "fr" ? "Français" : "English"}
                value={localizedValue("description")}
                onChange={(value) => updateLocalizedValue("description", value)}
              />
            </div>
            <div className="space-y-4 border-t border-slate-200 pt-4">
              <h3 className="border-l-4 border-slate-300 py-1 pl-3 text-base font-bold text-slate-800">Points essentiels</h3>
              <p className="text-sm text-slate-600">Une puce par ligne, une liste par langue.</p>
              <label className="block text-sm font-semibold text-slate-800">
                {editorLanguage === "fr" ? "Français" : "English"}
                <textarea value={localizedValue("detail_points")} onChange={(event) => updateLocalizedValue("detail_points", event.target.value)} placeholder={editorLanguage === "fr" ? "Focus sur la prononciation et l’aisance orale" : undefined} className={textareaClassName} />
              </label>
            </div>
            <fieldset className="space-y-3 border-t border-slate-200 pt-4">
              <legend className="text-sm font-bold text-slate-800">Niveau de l’offre</legend>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Niveau de l’offre">
                {([
                  ["beginner_intermediate", "Débutant / Intermédiaire"],
                  ["advanced", "Avancé"],
                  ["multi_level", "Multi-niveaux"],
                  ["other", "Autre, à préciser"],
                ] as const).map(([level, label]) => (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={form.offer_level === level}
                    onClick={() => setForm((current) => ({
                      ...current,
                      offer_level: level,
                      offer_level_custom: level === "other" ? current.offer_level_custom || customOfferLevelRanges[0]?.value || "" : "",
                    }))}
                    className={`min-h-10 border px-3 text-sm font-semibold ${form.offer_level === level ? "border-[#1C2C6B] bg-[#1C2C6B] text-white" : "border-[#D6CFC2] bg-white text-slate-700 hover:bg-slate-50"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {form.offer_level === "other" && (
                <label className="block max-w-sm text-sm font-semibold text-slate-800">
                  Précisez le niveau
                  <select required value={form.offer_level_custom} onChange={(event) => setForm((current) => ({ ...current, offer_level_custom: event.target.value }))} className={fieldClassName}>
                    {customOfferLevelRanges.map((range) => <option key={range.value} value={range.value}>{range.label}</option>)}
                  </select>
                </label>
              )}
            </fieldset>
            <fieldset className="space-y-3 border-t border-slate-200 pt-4">
              <legend className="text-sm font-bold text-slate-800">Type de cours</legend>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Type de cours">
                {([
                  ["individual", "Individuel"],
                  ["group", "Groupe"],
                  ["individual_group", "Individuel et groupe"],
                ] as const).map(([category, label]) => (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={form.category === category}
                    onClick={() => setForm((current) => ({ ...current, category }))}
                    className={`min-h-10 border px-3 text-sm font-semibold ${form.category === category ? "border-[#1C2C6B] bg-[#1C2C6B] text-white" : "border-[#D6CFC2] bg-white text-slate-700 hover:bg-slate-50"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            {form.category !== "individual" && (
              <fieldset className="space-y-3 border-t border-slate-200 pt-4">
                <legend className="text-sm font-bold text-slate-800">Minimum de personnes pour ouvrir le groupe</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  {(form.offer_level === "beginner_intermediate" || form.offer_level === "multi_level") && (
                    <label className="text-sm font-semibold text-slate-800">
                      Débutant / Intermédiaire
                      <input required type="number" min="1" step="1" inputMode="numeric" value={form.min_people_beginner} onChange={(event) => setForm((current) => ({ ...current, min_people_beginner: event.target.value }))} className={fieldClassName} />
                    </label>
                  )}
                  {(form.offer_level === "advanced" || form.offer_level === "multi_level") && (
                    <label className="text-sm font-semibold text-slate-800">
                      Avancé
                      <input required type="number" min="1" step="1" inputMode="numeric" value={form.min_people_advanced} onChange={(event) => setForm((current) => ({ ...current, min_people_advanced: event.target.value }))} className={fieldClassName} />
                    </label>
                  )}
                  {form.offer_level === "other" && (
                    <label className="text-sm font-semibold text-slate-800">
                      {customOfferLevelRanges.find((range) => range.value === form.offer_level_custom)?.label || "Autre niveau"}
                      <input required type="number" min="1" step="1" inputMode="numeric" value={form.min_people_other} onChange={(event) => setForm((current) => ({ ...current, min_people_other: event.target.value }))} className={fieldClassName} />
                    </label>
                  )}
                </div>
                {form.offer_level === "other" && <p className="text-xs text-slate-500">Si le niveau est « Autre », un seul seuil est appliqué.</p>}
              </fieldset>
            )}
            <div className="space-y-4 border-t border-slate-200 pt-4">
              <h3 className="border-l-4 border-slate-300 py-1 pl-3 text-base font-bold text-slate-800">Question / Conclusion finale</h3>
              <label className="block text-sm font-semibold text-slate-800">
                {editorLanguage === "fr" ? "Français" : "English"}
                <textarea value={localizedValue("final_question")} onChange={(event) => updateLocalizedValue("final_question", event.target.value)} className={textareaClassName} />
              </label>
            </div>
            <fieldset className="space-y-4 border-t border-slate-200 pt-4">
              <legend className="px-1 text-sm font-bold text-slate-800">Prix par séance</legend>
              <div className="grid gap-4 sm:grid-cols-[1fr_1fr_1fr]">
                <span aria-hidden="true" />
                <span className="text-sm font-semibold text-slate-700">₹ par séance</span>
                <span className="text-sm font-semibold text-slate-700">€ par séance</span>
              </div>
              {offerPriceRows
                .filter((row) => form.category === "individual_group" || form.category === row.type)
                .map((row) => (
                  <div key={`${row.type}-${row.difficulty}`} className="grid gap-4 border-b border-slate-200 pb-3 sm:grid-cols-[1fr_1fr_1fr] sm:items-center">
                    <h4 className="text-sm font-semibold text-slate-700">{row.label}</h4>
                    <input aria-label={`${row.label}, prix en roupies indiennes par séance`} required type="number" min="0" step="0.01" value={form[row.inr]} onChange={(event) => setForm((current) => ({ ...current, [row.inr]: event.target.value }))} className="min-h-10 w-full rounded-md border border-[#D6CFC2] bg-white px-3 py-2 text-sm text-[#16203F]" />
                    <input aria-label={`${row.label}, prix en euros par séance`} required type="number" min="0" step="0.01" value={form[row.eur]} onChange={(event) => setForm((current) => ({ ...current, [row.eur]: event.target.value }))} className="min-h-10 w-full rounded-md border border-[#D6CFC2] bg-white px-3 py-2 text-sm text-[#16203F]" />
                  </div>
                ))}
            </fieldset>
          </fieldset>

          {errorMessage && <p role="alert" className="text-sm text-red-700">{errorMessage}</p>}
          {successMessage && <p role="status" className="text-sm text-emerald-700">{successMessage}</p>}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={isSaving} className="min-h-11 rounded-md bg-[#D9A93A] px-5 py-2 text-sm font-semibold text-[#16203F] hover:bg-[#B8892A] disabled:opacity-60">
              {isSaving ? "Enregistrement…" : editingOffer ? "Enregistrer les modifications" : "Créer le cours"}
            </button>
            {editingOffer && <button type="button" onClick={cancelEditing} className="min-h-11 rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Annuler</button>}
          </div>
        </form>
        </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Cours publiés <span className="text-sm font-medium text-slate-500">({activeOffers.length})</span></h2>
        {activeOffers.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">Aucun cours publié.</p>}
        {activeOffers.map((offer) => (
          <article
            key={offer.id}
            aria-current={editingOffer?.id === offer.id ? "true" : undefined}
            className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5 shadow-sm transition-colors ${editingOffer?.id === offer.id ? "border-red-400 bg-red-50 ring-1 ring-red-300" : "border-slate-200 bg-white"}`}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold text-slate-900">{offer.name_fr}</p>
                {editingOffer?.id === offer.id && <span role="status" className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800">Modification en cours</span>}
              </div>
              <p className="mt-1 text-sm text-slate-600">{offer.category === "individual" ? "Individuel" : offer.category === "group" ? "Groupe" : "Individuel et groupe"} · Tarifs à partir de {offer.price_inr} ₹ / séance · {offer.price_eur} € / séance</p>
              <p className="mt-1 text-xs text-slate-500">/offres/{offer.slug}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => startEditing(offer)} aria-label={`Modifier ${offer.name_fr}`} title="Modifier" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"><Pencil size={17} /></button>
              <button type="button" onClick={() => void archiveOffer(offer)} aria-label={`Supprimer ${offer.name_fr}`} title="Supprimer" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50"><Trash2 size={17} /></button>
            </div>
          </article>
        ))}
      </section>

      {archivedOffers.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Cours supprimés</h2>
          {archivedOffers.map((offer) => (
            <article key={offer.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div>
                <p className="font-bold text-slate-700">{offer.name_fr}</p>
                <p className="mt-1 text-sm text-slate-500">Ce cours n’apparaît plus sur le site.</p>
              </div>
              <button type="button" onClick={() => void restoreOffer(offer)} aria-label={`Restaurer ${offer.name_fr}`} title="Restaurer" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-white"><RotateCcw size={17} /></button>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
