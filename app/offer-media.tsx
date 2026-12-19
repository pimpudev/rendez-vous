"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { decompressFrames, parseGIF, type ParsedFrame } from "gifuct-js";

type DecodedGif = { frames: ImageData[]; delays: number[]; width: number; height: number };
const decodedGifCache = new Map<string, Promise<DecodedGif>>();

function frameAtElapsedTime(gif: DecodedGif, elapsed: number) {
  const totalDuration = gif.delays.reduce((total, delay) => total + delay, 0);
  let remaining = totalDuration > 0 ? elapsed % totalDuration : 0;
  for (let index = 0; index < gif.delays.length; index += 1) {
    if (remaining < gif.delays[index]) return index;
    remaining -= gif.delays[index];
  }
  return Math.max(0, gif.frames.length - 1);
}

function loadDecodedGif(src: string) {
  const cached = decodedGifCache.get(src);
  if (cached) return cached;

  const decoded = fetch(src)
    .then((response) => {
      if (!response.ok) throw new Error("GIF request failed");
      return response.arrayBuffer();
    })
    .then((buffer) => {
      const parsed = parseGIF(buffer);
      const frames = decompressFrames(parsed, true);
      const width = parsed.lsd.width;
      const height = parsed.lsd.height;
      const composite = document.createElement("canvas");
      composite.width = width;
      composite.height = height;
      const context = composite.getContext("2d", { willReadFrequently: true });
      if (!context || frames.length === 0) throw new Error("GIF has no decodable frames");

      const snapshots: ImageData[] = [];
      let previousFrame: ParsedFrame | null = null;
      let previousRestore: ImageData | null = null;
      for (const frame of frames) {
        if (previousFrame?.disposalType === 2) {
          context.clearRect(previousFrame.dims.left, previousFrame.dims.top, previousFrame.dims.width, previousFrame.dims.height);
        } else if (previousFrame?.disposalType === 3 && previousRestore) {
          context.putImageData(previousRestore, 0, 0);
        }

        const restoreBeforeFrame = frame.disposalType === 3 ? context.getImageData(0, 0, width, height) : null;
        const patchCanvas = document.createElement("canvas");
        patchCanvas.width = frame.dims.width;
        patchCanvas.height = frame.dims.height;
        const patchContext = patchCanvas.getContext("2d");
        if (!patchContext) throw new Error("GIF frame canvas unavailable");
        patchContext.putImageData(new ImageData(new Uint8ClampedArray(frame.patch), frame.dims.width, frame.dims.height), 0, 0);
        context.drawImage(patchCanvas, frame.dims.left, frame.dims.top);
        snapshots.push(context.getImageData(0, 0, width, height));
        previousFrame = frame;
        previousRestore = restoreBeforeFrame;
      }

      return { frames: snapshots, delays: frames.map((frame) => Math.max(frame.delay, 20)), width, height };
    })
    .catch((error: unknown) => {
      decodedGifCache.delete(src);
      throw error;
    });

  decodedGifCache.set(src, decoded);
  return decoded;
}

type OfferMediaProps = {
  src: string;
  alt: string;
  imageType: string | null;
  className: string;
  sizes: string;
  href?: string;
  fit?: "cover" | "contain";
};

export default function OfferMedia({ src, alt, imageType, className, sizes, href, fit = "cover" }: OfferMediaProps) {
  const [hovering, setHovering] = useState(false);
  const [decodedGif, setDecodedGif] = useState<DecodedGif | null>(null);
  const [frameIndex, setFrameIndex] = useState<number | null>(null);
  const [decodeFailed, setDecodeFailed] = useState(false);
  const frameIndexRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hoverStartedAtRef = useRef<number | null>(null);
  const hoveringRef = useRef(false);
  const reverseAfterCycleRef = useRef(false);
  const playbackDirectionRef = useRef<1 | -1>(1);
  const isGif = imageType === "image/gif";
  const posterSrc = `${src}${src.includes("?") ? "&" : "?"}still=1`;

  useEffect(() => {
    frameIndexRef.current = null;
    hoverStartedAtRef.current = null;
    setDecodedGif(null);
    setFrameIndex(null);
    if (!isGif) return;
    let active = true;
    const preload = () => void loadDecodedGif(src)
      .then((result) => {
        if (!active) return;
        setDecodedGif(result);
        if (hoverStartedAtRef.current !== null && frameIndexRef.current === null) {
          const currentFrame = frameAtElapsedTime(result, performance.now() - hoverStartedAtRef.current);
          hoverStartedAtRef.current = null;
          frameIndexRef.current = currentFrame;
          setFrameIndex(currentFrame);
        }
      })
      .catch(() => {
        if (active) setDecodeFailed(true);
      });

    const container = containerRef.current;
    if (!container || !("IntersectionObserver" in window)) {
      preload();
      return () => { active = false; };
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        preload();
      }
    }, { rootMargin: "250px" });
    observer.observe(container);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [isGif, src]);

  useEffect(() => {
    if (!decodedGif || frameIndexRef.current === null) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let currentFrame = frameIndexRef.current;
    const advance = () => {
      timer = setTimeout(() => {
        if (!active) return;
        if (playbackDirectionRef.current === 1) {
          if (currentFrame >= decodedGif.frames.length - 1) {
            if (reverseAfterCycleRef.current || !hoveringRef.current) {
              playbackDirectionRef.current = -1;
              reverseAfterCycleRef.current = false;
              currentFrame = Math.max(0, currentFrame - 1);
            } else {
              currentFrame = 0;
            }
          } else {
            currentFrame += 1;
          }
        } else if (currentFrame <= 0) {
          frameIndexRef.current = null;
          hoverStartedAtRef.current = null;
          playbackDirectionRef.current = 1;
          setFrameIndex(null);
          return;
        } else {
          currentFrame -= 1;
        }
        frameIndexRef.current = currentFrame;
        setFrameIndex(currentFrame);
        advance();
      }, decodedGif.delays[currentFrame] ?? 100);
    };
    advance();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [decodedGif, hovering]);

  function handleMouseEnter() {
    hoveringRef.current = true;
    reverseAfterCycleRef.current = false;
    playbackDirectionRef.current = 1;
    hoverStartedAtRef.current = performance.now();
    setDecodeFailed(false);
    if (decodedGif && frameIndexRef.current === null) {
      frameIndexRef.current = 0;
      setFrameIndex(0);
    }
    setHovering(true);
  }

  function handleMouseLeave() {
    hoveringRef.current = false;
    if (frameIndexRef.current !== null) reverseAfterCycleRef.current = true;
    setHovering(false);
    if (frameIndexRef.current === null && decodedGif) hoverStartedAtRef.current = null;
  }

  useEffect(() => {
    if (!canvasRef.current || !decodedGif || frameIndex === null) return;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    if (!context) return;
    canvas.width = decodedGif.width;
    canvas.height = decodedGif.height;
    context.putImageData(decodedGif.frames[frameIndex], 0, 0);
  }, [decodedGif, frameIndex]);

  const media = (
    <div
      ref={containerRef}
      role="img"
      aria-label={alt}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden ${className}`}
    >
      {(!isGif || frameIndex === null || !decodedGif || decodeFailed) && (
        <Image src={isGif && !hovering ? posterSrc : src} alt="" fill unoptimized sizes={sizes} className={fit === "contain" ? "object-contain" : "object-cover"} />
      )}
      {isGif && decodedGif && frameIndex !== null && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"}`}
        />
      )}
    </div>
  );

  return href
    ? <Link href={href} aria-label={alt} className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8892A]">{media}</Link>
    : media;
}
