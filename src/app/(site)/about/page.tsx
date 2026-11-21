import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SITE, buildWhatsAppLink } from "@/lib/site";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About SBM Fabrics Hub — Premium Fabric Supplier in Nigeria",
  description:
    "Learn about SBM Fabrics Hub: a Nigerian fabric brand offering exclusive Ankara, Aso-ebi, Men's fabric, silk, linen and Austrian lace for wholesale and retail buyers.",
  openGraph: {
    ...baseOpenGraph,
    title: "About SBM Fabrics Hub",
    description:
      "A Nigerian fabric brand built on quality, exclusivity and cultural pride — wholesale and retail.",
    url: "/about",
  },
  twitter: baseTwitter,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-[var(--indigo-deep)] text-primary-foreground">
        <div className="weave-texture-light absolute inset-0 opacity-70" aria-hidden />
        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <h1 className="font-serif text-4xl font-bold sm:text-5xl">Our Story</h1>
          <p className="mx-auto mt-4 max-w-xl text-balance text-lg text-primary-foreground/85">
            {SITE.tagline}.
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-3xl space-y-10 px-4 py-16 sm:px-6 md:py-20">
        <section>
          <h2 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">Cloth chosen with intention</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            SBM Fabrics Hub began with a simple conviction: the fabric you wear for life's biggest
            moments should feel as significant as the moment itself. We curate exclusive textiles
            for the people who care about how they show up — at the wedding, the naming ceremony,
            the boardroom, and the quiet Sunday best.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">What makes our fabric special</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            From vivid Ankara and coordinated Aso-ebi sets to distinguished Men's Senator materials,
            liquid silk, breathable linen and intricate Austrian lace, every selection is judged on
            true colour, honest weight and a finish that lasts. We carry pieces that honour African
            textile heritage while feeling unmistakably modern — never a market-stall compromise,
            always a considered choice.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">Wholesale and retail, with the same care</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Whether you need a single yard for one unforgettable outfit or bulk lengths for an entire
            Aso-ebi party or your own boutique, you'll get the same attention. We're a reliable
            supplier for resellers and event planners, and a trusted source for individuals who
            simply want something beautiful. Tell us what you're dressing for — we'll help you choose.
          </p>
        </section>

        <div className="rounded-2xl border border-border bg-secondary/60 p-8 text-center">
          <h2 className="font-serif text-2xl font-bold text-foreground">Let's find your fabric</h2>
          <p className="mt-2 text-muted-foreground">
            Browse the collection or message us directly — we respond personally on WhatsApp.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild variant="accent" size="lg">
              <Link href="/shop">
                Shop the collection <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a
                href={buildWhatsAppLink(`Hi ${SITE.name}, I'd like to learn more about your fabrics.`)}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </article>
    </>
  );
}