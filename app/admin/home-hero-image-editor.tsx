"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { HomeHeroMetadata } from "../../lib/home-hero-media";

export default function HomeHeroImageEditor() {
  const [media, setMedia] = useState<HomeHeroMetadata>({ version: null, mediaType: null });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadMedia() {
      try {
        const response = await fetch("/api/public/home-hero-image?metadata=1", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const result: HomeHeroMetadata = await response.json();
        if (!controller.signal.aborted) setMedia(result);
      } catch (cause) {
        if (!controller.signal.aborted) {
          console.error("Impossible de charger le média d’accueil :", cause);
          setError("Impossible de charger le média actuel. Réessayez en actualisant la page.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadMedia();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);

  async function saveMedia(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Choisissez une image ou une vidéo avant d’enregistrer.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/home-hero-image", { method: "POST", body: file });
      const result: Partial<HomeHeroMetadata> & { error?: string } = await response.json();
      if (!response.ok || !result.version || !result.mediaType) throw new Error(result.error ?? "Impossible d’enregistrer le fichier.");
      setMedia({ version: result.version, mediaType: result.mediaType });
      setFile(null);
      setPreview(null);
      if (inputRef.current) inputRef.current.value = "";
      setMessage("Le média de la page d’accueil a été enregistré.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d’enregistrer le fichier.");
    } finally {
      setSaving(false);
    }
  }

  const mediaSrc = file ? preview : media.version ? `/api/public/home-hero-image?version=${encodeURIComponent(media.version)}` : null;
  const isVideo = file
    ? file.type.startsWith("video/") || (!file.type && /\.(mp4|webm)$/i.test(file.name))
    : media.mediaType?.startsWith("video/");

  return (
    <section aria-labelledby="home-hero-image-title" className="mt-10 border border-[#E4E0D8] bg-white p-6 sm:p-8">
      <h2 id="home-hero-image-title" className="text-xl font-semibold text-[#16203F]">Image ou vidéo de la page d’accueil</h2>
      <p className="mt-2 text-sm leading-6 text-[#6A6F80]">
        Choisissez une image ou une vidéo pour le bandeau. Le fichier sera étiré pour le remplir ; la vidéo sera lue sans son et en boucle.
      </p>
      <div className="relative mt-5 h-48 overflow-hidden bg-[#1C2C6B] sm:h-64">
        {mediaSrc && (isVideo
          ? <video key={mediaSrc} src={mediaSrc} controls muted loop playsInline aria-label={file ? "Aperçu de la nouvelle vidéo" : "Vidéo actuelle de la page d’accueil"} className="h-full w-full object-fill" onError={() => setError("Cette vidéo ne peut pas être lue. Utilisez un fichier MP4 en H.264 ou WebM en VP8/VP9.")} />
          : <Image src={mediaSrc} alt={file ? "Aperçu de la nouvelle image" : "Image actuelle de la page d’accueil"} fill unoptimized className="object-fill" />)}
      </div>
      {!loading && !error && !mediaSrc && <p className="mt-2 text-sm text-[#6A6F80]">Fond bleu par défaut.</p>}
      <form onSubmit={saveMedia} className="mt-5">
        <label htmlFor="home-hero-image" className="block text-sm font-semibold">Choisir une image ou une vidéo</label>
        <input
          ref={inputRef}
          id="home-hero-image"
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
          disabled={saving}
          onChange={(event) => {
            const selectedFile = event.target.files?.[0] ?? null;
            setFile(selectedFile);
            setPreview(selectedFile ? URL.createObjectURL(selectedFile) : null);
            setMessage("");
            setError("");
          }}
          className="mt-2 block w-full text-sm file:mr-4 file:border-0 file:bg-[#EDE9E1] file:px-4 file:py-2 file:font-semibold file:text-[#16203F]"
          aria-describedby="home-hero-image-help home-hero-image-dimensions"
        />
        <p id="home-hero-image-help" className="mt-2 text-sm text-[#6A6F80]">Images JPEG, PNG ou WebP : 5 Mo maximum. Vidéos MP4 (H.264) ou WebM (VP8/VP9) : 50 Mo maximum.</p>
        <p id="home-hero-image-dimensions" className="mt-2 text-sm text-[#6A6F80]">
          Dimensions conseillées pour un écran de 1 440 px de large : image 1 920 × 470 px ; vidéo 1 920 × 470 px (largeur × hauteur). Le média s’étire selon la taille de l’écran.
        </p>
        <button type="submit" disabled={saving || loading || !file} className="mt-5 min-h-11 bg-[#16203F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2C3E86] disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? "Enregistrement…" : "Enregistrer le fichier"}
        </button>
        {message && <p role="status" className="mt-4 text-sm text-green-700">{message}</p>}
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      </form>
    </section>
  );
}
