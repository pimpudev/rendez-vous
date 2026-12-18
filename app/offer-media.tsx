"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

type OfferMediaProps = {
  src: string;
  alt: string;
  imageType: string | null;
  className: string;
  sizes: string;
  href?: string;
};

export default function OfferMedia({ src, alt, imageType, className, sizes, href }: OfferMediaProps) {
  const [hovering, setHovering] = useState(false);
  const isGif = imageType === "image/gif";
  const posterSrc = `${src}${src.includes("?") ? "&" : "?"}still=1`;

  const media = (
    <div
      role="img"
      aria-label={alt}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      className={`relative overflow-hidden ${className}`}
    >
      <Image src={isGif && !hovering ? posterSrc : src} alt="" fill unoptimized sizes={sizes} className="object-cover" />
    </div>
  );

  return href
    ? <Link href={href} aria-label={alt} className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8892A]">{media}</Link>
    : media;
}
