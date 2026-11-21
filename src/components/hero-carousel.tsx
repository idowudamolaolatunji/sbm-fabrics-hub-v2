"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import Image from "next/image";
import { ASSETS } from "@/lib/assets";
import { canOptimize } from "@/lib/image";

/**
 * Cinematic 3D "coverflow" lookbook carousel for the homepage hero.
 *
 * Three panels are visible at once: a large centred active image flanked by two
 * partial side panels angled back in 3D perspective. On desktop the sides tilt
 * inward (left rotates right, right rotates left); on mobile it collapses to a
 * single centred image with arrow navigation only.
 *
 * ---------------------------------------------------------------------------
 * SWAP IMAGES HERE: the `heroImages` array below is the single source of truth
 * for placeholder slides. Give each entry an `image` URL to show a real photo;
 * without one it falls back to an elegant brand-palette gradient treatment.
 * The `<HeroCarousel slides={...} />` prop overrides this array when supplied.
 * ---------------------------------------------------------------------------
 */

export type HeroSlide = {
  id: string;
  label: string;
  /** Optional real photograph. When present it replaces the gradient treatment. */
  image?: string;
  /** Placeholder treatment: gradient angle + two brand stops (used when no image). */
  treatment?: { angle: number; from: string; to: string };
};

// Brand navy/orange palette stops (oklch tokens from styles.css).
const INDIGO = "oklch(0.355 0.15 273)";
const ORANGE = "oklch(0.69 0.185 47)";

// -------------------------------------------------------------------------
// heroImages — single source of truth for the hero carousel slides, shown in
// this exact order. Swap the `image` URL (or replace the file in
// public/assets/site) to change
// a slide later without touching the carousel logic.
// -------------------------------------------------------------------------
export const heroImages: HeroSlide[] = [
  { id: "hero-01", label: "Yellow Ankara gown", image: ASSETS.hero01 },
  { id: "hero-02", label: "Camel luxury senator", image: ASSETS.hero02 },
  { id: "hero-03", label: "Teal & gold mermaid gown", image: ASSETS.hero03 },
  { id: "hero-04", label: "Striped agbada", image: ASSETS.hero04 },
  { id: "hero-05", label: "Blue kaftan gown", image: ASSETS.hero05 },
  { id: "hero-06", label: "Purple & teal ankara bubu", image: ASSETS.hero06 },
];

const PLACEHOLDER_FALLBACK = { angle: 135, from: INDIGO, to: ORANGE };

// --- Coverflow motion tuning --------------------------------------------
const TRANSITION_MS = 600; // smooth, slow, elegant transitions
const AUTO_ADVANCE_MS = 4500; // auto-advance every 4–5 seconds
const EASE = "cubic-bezier(0.4, 0, 0.2, 1)"; // ease-in-out

// Coverflow geometry for the two side panels (desktop only — sides hide on mobile).
const SIDE = { x: 60, rotY: 42, z: -160, scale: 0.82 };

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);
  return reduced;
}

/**
 * Relative position of a slide to the active centre, wrapped to the shortest
 * path so the strip rolls continuously. -1 = left ("just passed"),
 * 0 = centre, +1 = right ("coming next").
 */
function relativeIndex(i: number, active: number, n: number) {
  let rel = i - active;
  if (rel > n / 2) rel -= n;
  if (rel < -n / 2) rel += n;
  return rel;
}

export function HeroCarousel({
  slides,
  overlay,
}: {
  slides?: HeroSlide[];
  /** Brand headline / CTA layer rendered over the centre panel. */
  overlay?: ReactNode;
}) {
  // Use real photography when supplied; otherwise fall back to elegant
  // brand-palette placeholder treatments so the section never looks unfinished.
  const data = slides && slides.length > 0 ? slides : heroImages;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const n = data.length;

  const go = useCallback((dir: number) => setActive((p) => (p + dir + n) % n), [n]);

  // Auto-advance every 4–5s; pause on hover / touch.
  useEffect(() => {
    if (paused || n <= 1) return;
    timer.current = setInterval(() => setActive((p) => (p + 1) % n), AUTO_ADVANCE_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [paused, n]);

  return (
    <div
      className="relative mx-auto w-full max-w-5xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      {/* 3D stage */}
      <div
        className="relative h-[360px] sm:h-[440px] md:h-[520px]"
        style={reduced ? undefined : { perspective: "1400px" }}
        aria-roledescription="carousel"
      >
        <div
          className="absolute inset-0"
          style={reduced ? undefined : { transformStyle: "preserve-3d" }}
        >
          {data.map((slide, i) => {
            const rel = relativeIndex(i, active, n);
            const isCenter = rel === 0;
            const isLeft = rel === -1;
            const isRight = rel === 1;
            const visible = isCenter || (!isMobile && (isLeft || isRight));

            let transform = "translateX(0) translateZ(0) rotateY(0deg) scale(1)";
            let opacity = 0;
            let zIndex = 0;
            if (isCenter) {
              opacity = 1;
              zIndex = 30;
            } else if (isLeft && !isMobile) {
              // Left panel: shifted left, rotates slightly RIGHT to face centre.
              transform = `translateX(-${SIDE.x}%) translateZ(${SIDE.z}px) rotateY(${SIDE.rotY}deg) scale(${SIDE.scale})`;
              opacity = 1;
              zIndex = 10;
            } else if (isRight && !isMobile) {
              // Right panel: shifted right, rotates slightly LEFT to face centre.
              transform = `translateX(${SIDE.x}%) translateZ(${SIDE.z}px) rotateY(-${SIDE.rotY}deg) scale(${SIDE.scale})`;
              opacity = 1;
              zIndex = 10;
            }

            return (
              <div
                key={slide.id}
                aria-hidden={!isCenter}
                className="absolute left-1/2 top-1/2 h-full w-[78%] -translate-x-1/2 -translate-y-1/2 will-change-transform sm:w-[62%] md:w-[58%]"
                style={{
                  transform: reduced ? undefined : transform,
                  opacity: reduced ? (isCenter ? 1 : 0) : opacity,
                  visibility: visible ? "visible" : "hidden",
                  transformOrigin: "center center",
                  transition: reduced
                    ? `opacity 320ms ${EASE}`
                    : `transform ${TRANSITION_MS}ms ${EASE}, opacity ${TRANSITION_MS}ms ${EASE}`,
                  zIndex,
                }}
              >
                <div
                  className="relative h-full w-full overflow-hidden rounded-[1.6rem]"
                  style={{
                    boxShadow: isCenter
                      ? "0 44px 90px -30px oklch(0.18 0.07 273 / 0.75)"
                      : "0 20px 50px -24px oklch(0.18 0.07 273 / 0.6)",
                  }}
                >
                  {slide.image ? (
                    <Image
                      src={slide.image}
                      alt={isCenter ? slide.label : ""}
                      fill
                      sizes="(min-width: 1024px) 600px, (min-width: 768px) 58vw, (min-width: 640px) 62vw, 78vw"
                      priority={i === 0}
                      unoptimized={!canOptimize(slide.image)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className="h-full w-full"
                      style={{
                        backgroundImage: `linear-gradient(${(slide.treatment ?? PLACEHOLDER_FALLBACK).angle}deg, ${(slide.treatment ?? PLACEHOLDER_FALLBACK).from} 0%, ${(slide.treatment ?? PLACEHOLDER_FALLBACK).to} 100%)`,
                      }}
                    />
                  )}
                  <div className="weave-texture-light absolute inset-0 opacity-50" />
                  {/* Side panels: darken + blur to push focus to the centre. */}
                  {!isCenter && (
                    <div
                      className="absolute inset-0 bg-black/40"
                      style={{ backdropFilter: "blur(2px)" }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Brand text overlay — sits over the centre panel with a dark pill. */}
        {overlay && (
          <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center px-6">
            <div className="pointer-events-auto w-full max-w-xl">{overlay}</div>
          </div>
        )}
      </div>

      {/* Arrow navigation */}
      <button
        type="button"
        onClick={() => go(-1)}
        aria-label="Previous slide"
        className="absolute left-1 top-1/2 z-50 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/40 text-white backdrop-blur transition hover:bg-black/60 sm:left-3"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label="Next slide"
        className="absolute right-1 top-1/2 z-50 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/40 text-white backdrop-blur transition hover:bg-black/60 sm:right-3"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}