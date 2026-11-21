"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ASSETS } from "@/lib/assets";

export type InspoImage = { src: string; alt: string };

// ---------------------------------------------------------------------------
// STYLE INSPIRATION POOL — single source of truth.
// Add more entries here as new style photos are uploaded (converted to WebP
// and placed in public/assets/site). The 2×2 grid shows 4 at a time and rotates
// through the whole pool automatically, so no other code changes are needed.
// ---------------------------------------------------------------------------
export const INSPO_IMAGES: InspoImage[] = [
  { src: ASSETS.hero01, alt: "Yellow Ankara gown styling" },
  { src: ASSETS.hero02, alt: "Camel luxury senator styling" },
  { src: ASSETS.hero03, alt: "Teal & gold mermaid gown styling" },
  { src: ASSETS.hero04, alt: "Striped agbada styling" },
  { src: ASSETS.hero05, alt: "Blue kaftan gown styling" },
  { src: ASSETS.hero06, alt: "Purple & teal ankara bubu styling" },
  { src: ASSETS.inspoPurpleBubu, alt: "Purple and teal Ankara bubu gown styling" },
  { src: ASSETS.inspoPinkGreen, alt: "Pink and green Ankara wrap gown styling" },
  { src: ASSETS.inspoNavySenator, alt: "Navy striped senator two-piece styling" },
  { src: ASSETS.inspoBlueKaftan, alt: "Blue striped kaftan styling" },
  { src: ASSETS.inspoGreyAgbada, alt: "Grey agbada three-piece styling" },
  { src: ASSETS.inspoLookbook, alt: "Ankara celebration lookbook styling" },
  { src: ASSETS.inspoGreySenatorStreet, alt: "Grey senator two-piece street styling" },
  { src: ASSETS.inspoCamelAgbadaSet, alt: "Camel agbada three-piece styling" },
  { src: ASSETS.inspoTanSenatorSeated, alt: "Tan senator kaftan seated styling" },
  { src: ASSETS.inspoBurgundySenatorStudy, alt: "Burgundy senator two-piece styling" },
  { src: ASSETS.inspoBurgundySenatorCourtyard, alt: "Burgundy senator courtyard styling" },
  { src: ASSETS.inspoTealGoldMermaid, alt: "Teal and gold Ankara mermaid gown styling" },
  { src: ASSETS.inspoBlueSwirlKaftan, alt: "Blue swirl Ankara kaftan set styling" },
  { src: ASSETS.inspoYellowLaceGown, alt: "Yellow lace Ankara gown with gele styling" },
  { src: ASSETS.asoPurpleTrio, alt: "Family in coordinated purple Ankara Aso-ebi styling" },
  { src: ASSETS.asoFloralTrio, alt: "Three women in matching floral lace Aso-ebi styling" },
  { src: ASSETS.asoBrownMen, alt: "Three men in coordinated brown agbada Aso-ebi styling" },
  { src: ASSETS.asoPurpleCouple, alt: "Couple in coordinated purple Aso-ebi styling" },
  { src: ASSETS.asoFloralDuo, alt: "Two women in matching floral Aso-ebi lace styling" },
  { src: ASSETS.asoPurpleCandid, alt: "Family celebrating in purple Ankara Aso-ebi styling" },
];

const ROTATE_MS = 6000;
const TILES = 4;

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
 * A 2×2 grid (2 up, 2 down) of style-inspiration photos that gently crossfades
 * through a larger pool of images on an interval.
 */
export function StyleInspoGrid({ images = INSPO_IMAGES }: { images?: InspoImage[] }) {
  const pool = images.length > 0 ? images : INSPO_IMAGES;
  const [offset, setOffset] = useState(0);
  const reduced = usePrefersReducedMotion();
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Warm the cache for the whole pool so each crossfade swaps in instantly.
  useEffect(() => {
    pool.forEach((img) => {
      const preload = new Image();
      preload.decoding = "async";
      preload.src = img.src;
    });
  }, [pool]);

  useEffect(() => {
    if (reduced || pool.length <= TILES) return;
    const start = () => {
      timer.current = setInterval(() => {
        if (document.hidden) return;
        setOffset((o) => (o + TILES) % pool.length);
      }, ROTATE_MS);
    };
    start();
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [reduced, pool.length]);

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4">
      {Array.from({ length: TILES }).map((_, i) => {
        const img = pool[(offset + i) % pool.length];
        return (
          <div
            key={i}
            className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-secondary shadow-[var(--shadow-card)]"
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={img.src}
                src={img.src}
                alt={img.alt}
                loading="lazy"
                decoding="async"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7, ease: "easeInOut" }}
                className="absolute inset-0 h-full w-full object-cover object-top"
              />
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}