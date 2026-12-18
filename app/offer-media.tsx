"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useState } from "react";

type OfferMediaProps = {
  src: string;
  alt: string;
  imageType: string | null;
  className: string;
  sizes: string;
};

export default function OfferMedia({ src, alt, imageType, className, sizes }: OfferMediaProps) {
  const [hovering, setHovering] = useState(false);
  const [manualState, setManualState] = useState<boolean | null>(null);
  const isGif = imageType === "image/gif";
  const isPlaying = manualState ?? hovering;
  const posterSrc = `${src}${src.includes("?") ? "&" : "?"}still=1`;

  if (!isGif) {
    return (
      <div role="img" aria-label={alt} className={`relative overflow-hidden ${className}`}>
        <Image src={src} alt={alt} fill unoptimized sizes={sizes} className="object-cover" />
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-label={`${isPlaying ? "Mettre en pause" : "Lire"} l’animation : ${alt}`}
      aria-pressed={isPlaying}
      title={isPlaying ? "Mettre en pause l’animation" : "Lire l’animation"}
      onMouseEnter={() => { setHovering(true); setManualState(null); }}
      onMouseLeave={() => setHovering(false)}
      onClick={() => setManualState(!isPlaying)}
      className={`group relative block w-full overflow-hidden p-0 text-left ${className}`}
    >
      <Image src={isPlaying ? src : posterSrc} alt={alt} fill unoptimized sizes={sizes} className="object-cover" />
      <span className="pointer-events-none absolute bottom-3 right-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1C2C6B]/90 text-white shadow-sm">
        {isPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
      </span>
    </button>
  );
}
