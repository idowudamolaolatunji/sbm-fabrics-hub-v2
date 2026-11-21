"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { collectionImageAlt } from "@/lib/site";

// A homepage "Shop by category" tile that cross-fades through 2-4 real product
// images sampled from the category (and its subcategories). Falls back to the
// woven texture when a category has no photos yet.
export function CategoryShowcaseTile({
  name,
  blurb,
  images,
  index,
}: {
  name: string;
  blurb: string;
  images: string[];
  index: number;
}) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (images.length <= 1) return;
    const interval = setInterval(
      () => setActive((p) => (p + 1) % images.length),
      3500 + index * 300,
    );
    return () => clearInterval(interval);
  }, [images.length, index]);

  // Warm the browser cache for the remaining images right after mount so the
  // cross-fade never stalls waiting on a network round-trip.
  useEffect(() => {
    images.slice(1).forEach((src) => {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
    });
  }, [images]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.45, delay: index * 0.08, ease: "easeOut" }}
      whileHover={{ y: -6 }}
    >
      <Link
        href={`/shop?${new URLSearchParams({ category: name, tier: "all" }).toString()}`}
        className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-xl border border-border bg-[var(--indigo-deep)] p-4 text-primary-foreground shadow-[var(--shadow-card)]"
        aria-label={`Shop ${name} fabric`}
      >
        {images.length > 0 ? (
          <AnimatePresence>
            <motion.img
              key={images[active]}
              src={images[active]}
              alt={collectionImageAlt(name)}
              loading={active === 0 ? "eager" : "lazy"}
              fetchPriority={active === 0 ? "high" : "auto"}
              decoding="async"
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: "easeInOut" }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>
        ) : (
          <div
            className="weave-texture-light absolute inset-0 opacity-70 transition-opacity group-hover:opacity-100"
            aria-hidden
          />
        )}

        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(0,0,0,0.10) 0%, rgba(0,0,0,0.20) 45%, rgba(0,0,0,0.88) 100%)",
          }}
          aria-hidden
        />

        {images.length > 1 && (
          <div className="absolute right-3 top-3 z-10 flex gap-1">
            {images.map((_, dot) => (
              <span
                key={dot}
                className={
                  dot === active
                    ? "h-1.5 w-1.5 rounded-full bg-white"
                    : "h-1.5 w-1.5 rounded-full bg-white/40"
                }
              />
            ))}
          </div>
        )}

        <div className="relative">
          <h3 className="font-serif text-lg font-semibold leading-tight">{name}</h3>
          <p className="mt-1 text-xs text-primary-foreground/80">{blurb}</p>
        </div>
      </Link>
    </motion.div>
  );
}
