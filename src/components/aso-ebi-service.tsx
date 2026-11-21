"use client";

import Link from "next/link";
import { trackWhatsAppOrder } from "@/lib/analytics";

// Exact pre-filled WhatsApp link for starting an Aso-ebi group order.
const ASO_EBI_ORDER_WA_LINK =
  "https://wa.me/2347034501419?text=Hi%20SBM%20Fabrics%20Hub%2C%20I%27d%20like%20to%20start%20an%20Aso-ebi%20group%20order.%20Our%20occasion%20is%20____%2C%20group%20size%20is%20approximately%20_____%20people%2C%20and%20our%20event%20date%20is%20_____.%20Please%20advise%20on%20fabric%20options%20and%20pricing.";

const STEPS = [
  {
    n: "01",
    title: "Choose your fabric",
    body: "Browse our full collection and pick the fabric for your group — or tell us your occasion and we'll suggest the perfect match.",
  },
  {
    n: "02",
    title: "Tell us your event",
    body: "WhatsApp us your group size, occasion, and event date. We'll confirm availability and agree pricing directly with you — no hidden fees.",
  },
  {
    n: "03",
    title: "Receive and celebrate",
    body: "Your coordinated group order is prepared, quality-checked, and delivered. Your people arrive dressed as one.",
  },
];

export function AsoEbiServiceHeader() {
  return (
    <section className="mt-16 md:mt-16" aria-labelledby="aso-ebi-how-heading">
      <p
        id="aso-ebi-how-heading"
        className="text-[10px] font-medium uppercase tracking-[0.12em] text-accent"
      >
        How it works
      </p>

      <div className="mt-6 grid grid-cols-1 divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
        {STEPS.map((step) => (
          <div key={step.n} className="py-6 md:px-8 md:py-2 md:first:pl-0">
            <span className="block font-serif text-4xl font-normal italic text-primary">
              {step.n}
            </span>
            <h3 className="mt-2.5 text-sm font-medium text-primary">{step.title}</h3>
            <p className="mt-1.5 text-[13px] leading-[1.7] text-muted-foreground">{step.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex md:mt-8 md:justify-center">
        <a
          href={ASO_EBI_ORDER_WA_LINK}
          target="_blank"
          rel="noopener"
          onClick={() => trackWhatsAppOrder({ location: "aso_ebi_service", kind: "aso_ebi" })}
          className="block w-full rounded-lg bg-accent px-8 py-3 text-center text-[13px] font-medium text-accent-foreground transition-colors hover:bg-accent/90 md:w-auto"
        >
          Start Your Aso-ebi Order on WhatsApp
        </a>
      </div>
    </section>
  );
}

export function AsoEbiFooterCta() {
  return (
    <section className="mt-14 rounded-2xl bg-primary px-6 py-14 text-center">
      <h2 className="mx-auto max-w-[18ch] font-serif text-[22px] font-medium italic leading-[1.25] text-primary-foreground md:text-[30px]">
        Every collection you see in our shop can become your Aso-ebi.
      </h2>
      <p className="mx-auto mt-3 max-w-[480px] text-sm leading-[1.7] text-primary-foreground/75">
        Browse the full collection, choose your fabric, and use the "Order as
        Aso-ebi →" button on any product. We handle the rest.
      </p>
      <Link
        href="/shop"
        className="mt-6 inline-block rounded-lg bg-background px-7 py-3 text-[13px] font-medium text-primary transition-colors hover:bg-background/90"
      >
        Browse the Full Collection
      </Link>
    </section>
  );
}
