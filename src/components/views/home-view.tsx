"use client";

import Link from "next/link";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { MessageCircle, ShieldCheck, Truck, Sparkles, Clock, ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { TestimonialStrip } from "@/components/testimonial-strip";
import { Button } from "@/components/ui/button";
import { CategoryShowcaseTile } from "@/components/category-showcase-tile";
import { HeroCarousel } from "@/components/hero-carousel";
import { StyleInspoGrid } from "@/components/style-inspo-grid";
import { CircleInline } from "@/components/circle/circle-inline";
import { BlogPreview } from "@/components/blog-preview";
import { featuredQuery, showcaseQuery } from "@/lib/queries";
import { SITE, buildWhatsAppLink, categoryBlurb } from "@/lib/site";
import { useSiteSettings } from "@/lib/use-site-data";

const VALUE_PROPS = [
  {
    icon: ShieldCheck,
    title: "Authentic, quality-assured",
    body: "Every length is hand-checked for true colour, weight and finish before it reaches you.",
  },
  {
    icon: Truck,
    title: "Wholesale & retail",
    body: "Order a single yard for that special outfit, or buy in bulk for your Aso-ebi and resale.",
  },
  {
    icon: Clock,
    title: "Fast, personal response",
    body: "Chat with us directly on WhatsApp — real answers, real fabric, no waiting around.",
  },
  {
    icon: Sparkles,
    title: "Curated for occasion",
    body: "From weddings to everyday elegance, our selection is chosen for the moments that matter.",
  },
];

export function HomeView() {
  const settings = useSiteSettings();
  const { data } = useSuspenseQuery(featuredQuery);
  const { data: showcase } = useSuspenseQuery(showcaseQuery);
  const featured = data.products.filter((p) => !!p.imageUrl);

  return (
    <>
      {/* Hero — cinematic 3D coverflow lookbook */}
      <section className="relative overflow-hidden bg-[var(--indigo-deep)] text-primary-foreground">
        <div
          className="absolute inset-0 opacity-90"
          style={{ background: "var(--gradient-hero)" }}
          aria-hidden
        />
        <div className="weave-texture-light absolute inset-0 opacity-70" aria-hidden />
        <div className="relative z-10 px-4 py-14 sm:px-6 md:py-20">
          <HeroCarousel
            overlay={
              <motion.div
                className="text-center"
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12 } } }}
              >
                {/* Semi-transparent dark backdrop/pill keeps text legible over any image */}
                <div className="inline-block rounded-3xl px-6 py-6 sm:px-9 sm:py-8">
                  <motion.p
                    variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
                    className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-white/90"
                  >
                    {settings.bannerPromo}
                  </motion.p>
                  <motion.h1
                    variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
                    className="text-balance font-serif text-4xl font-bold leading-[1.05] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] sm:text-5xl md:text-6xl"
                  >
                    {settings.bannerHeadline}
                  </motion.h1>
                  <motion.p
                    variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
                    className="mx-auto mt-4 max-w-lg text-balance text-base text-white/85 sm:text-lg"
                  >
                    {settings.bannerSubheading}.
                  </motion.p>
                  <motion.div
                    variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
                    className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row"
                  >
                    <Button asChild variant="hero" size="xl">
                      <Link href="/shop">
                        Shop Now <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="xl"
                      variant="outline"
                      className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
                    >
                      <a
                        href={buildWhatsAppLink(
                          `Hi ${SITE.name}, I'd like to enquire about your fabrics.`,
                          settings.whatsappNumber,
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
                      </a>
                    </Button>
                  </motion.div>
                </div>
              </motion.div>
            }
          />
        </div>
      </section>

      {/* Brand story — text left, rotating style-inspiration grid right */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="grid items-center gap-10 md:grid-cols-2 md:gap-14">
          <div className="text-left">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Our cloth, our culture</span>
            <h2 className="mt-3 text-balance font-serif text-3xl font-bold text-foreground sm:text-4xl">
              Fabric worthy of your most important moments
            </h2>
            <p className="mt-5 text-balance text-lg leading-relaxed text-muted-foreground">
              At SBM Fabrics Hub we believe the right fabric is never ordinary. We bring together
              exclusive Ankara, regal Aso-ebi, distinguished Men's materials, fluid silk, breathable
              linen and intricate Austrian lace — each chosen for the weddings, ceremonies and quiet
              everyday elegance that define Nigerian style. Whether you're dressing one outfit or
              supplying a whole celebration, you're buying cloth made to be remembered.
            </p>
          </div>
          <StyleInspoGrid />
        </div>
      </section>

      {/* Category showcase */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">Shop by category</h2>
          <Link href="/shop" className="hidden shrink-0 text-sm font-semibold text-primary hover:text-accent sm:inline-flex sm:items-center sm:gap-1">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {showcase.tiles.map((tile, i) => (
            <CategoryShowcaseTile
              key={tile.name}
              name={tile.name}
              blurb={categoryBlurb(tile.name)}
              images={tile.images}
              index={i}
            />
          ))}
        </div>
      </section>

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <div className="mb-8 text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Handpicked</span>
            <h2 className="mt-2 font-serif text-2xl font-bold text-foreground sm:text-3xl">Featured fabrics</h2>
          </div>
          <motion.div
            className="grid grid-cols-2 gap-2.5 sm:gap-6 md:grid-cols-3"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
          >
            {featured.map((product) => (
              <motion.div
                key={product.id}
                variants={{
                  hidden: { opacity: 0, y: 24 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
                }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </motion.div>
          <div className="mt-10 text-center">
            <Button asChild size="lg" variant="default">
              <Link href="/shop">
                Explore the full collection <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </section>
      )}

      {/* Why choose us */}
      <section className="bg-secondary/60">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <div className="mb-10 text-center">
            <h2 className="font-serif text-2xl font-bold text-foreground sm:text-3xl">
              Why choose SBM Fabrics Hub
            </h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUE_PROPS.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-accent/12 text-accent">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-serif text-lg font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust / testimonials near the footer */}
      <TestimonialStrip />

      {/* Journal preview */}
      <BlogPreview />

      {/* Join the SBM Circle — early-access membership, above the footer */}
      <CircleInline />
    </>
  );
}
