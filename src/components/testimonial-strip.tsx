"use client";

import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { testimonialsQuery } from "@/lib/queries";

// Fallback testimonials shown before/without database data.
const FALLBACK = [
  {
    id: "f1",
    quote:
      "My whole family's Aso-ebi came out stunning. The lace quality was richer than I expected and the colours matched perfectly.",
    name: "Adaeze O.",
    role: "Wedding, Lagos",
    rating: 5,
  },
  {
    id: "f2",
    quote:
      "I buy my Senator and men's fabric here in bulk for my tailoring shop. Consistent quality and they always respond fast on WhatsApp.",
    name: "Ibrahim T.",
    role: "Wholesale buyer, Abuja",
    rating: 5,
  },
  {
    id: "f3",
    quote:
      "Ordered Ankara for a naming ceremony and it arrived true to the photos. SBM has become my go-to for every occasion.",
    name: "Funmi A.",
    role: "Retail customer, Ibadan",
    rating: 5,
  },
];

export function TestimonialStrip() {
  const { data } = useQuery(testimonialsQuery);

  const items =
    data && data.testimonials.length > 0
      ? data.testimonials.map((t) => ({
          id: t.id,
          quote: t.quote,
          name: t.name,
          role: t.role,
          rating: t.rating,
        }))
      : FALLBACK;

  return (
    <section className="bg-secondary/50">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="mb-10 text-center">
          <div className="mb-3 flex items-center justify-center gap-1 text-accent" aria-hidden>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-4 w-4 fill-current" />
            ))}
          </div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Loved by customers
          </span>
          <h2 className="mt-2 font-serif text-2xl font-bold text-foreground sm:text-3xl">
            Trusted for the moments that matter
          </h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {items.map((t) => (
            <figure
              key={t.id}
              className="flex flex-col rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-card)]"
            >
              <div className="mb-3 flex gap-0.5 text-accent" aria-hidden>
                {Array.from({ length: Math.max(1, Math.min(5, t.rating)) }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-current" />
                ))}
              </div>
              <blockquote className="flex-1 text-sm leading-relaxed text-foreground/90">
                "{t.quote}"
              </blockquote>
              <figcaption className="mt-4">
                <span className="block font-serif text-sm font-semibold text-foreground">{t.name}</span>
                {t.role && <span className="text-xs text-muted-foreground">{t.role}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
