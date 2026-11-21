"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowRight, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { AsoEbiServiceHeader, AsoEbiFooterCta } from "@/components/aso-ebi-service";
import { AsoEbiGallery } from "@/components/aso-ebi-gallery";
import { productsQuery } from "@/lib/queries";
import { useCategories } from "@/lib/use-site-data";
import { canOptimize } from "@/lib/image";
import type { PublicCategory } from "@/lib/types";
import {
  ANKARA_PARENT,
  ANKARA_TIERS,
  ANKARA_TIER_NAMES,
  collectionImageAlt,
  CATEGORIES,
  categoryBlurb,
  ASO_EBI_CATEGORY,
  type AnkaraTierKey,
} from "@/lib/site";
import { cn } from "@/lib/utils";

type ShopSearch = { category: string; tier: AnkaraTierKey | "all" };

// Top-level category chips only (subcategories drill down via sub-chips).
// Hide any top-level category that has no visible products (e.g. a collection
// the admin has temporarily toggled off), so shoppers never hit an empty chip.
function buildFilters(categories: PublicCategory[], available: Set<string>): string[] {
  const hasProducts = (c: PublicCategory) =>
    available.has(c.name) ||
    categories.some((child) => child.parentId === c.id && available.has(child.name));
  const top = categories
    .filter((c) => !c.parentId && (c.name === ASO_EBI_CATEGORY || hasProducts(c)))
    .map((c) => c.name);
  const list = top.length > 0 ? top : [...CATEGORIES];
  // The Aso-ebi tab is always available — it opens the editorial service view
  // even though it no longer lists individual product cards.
  if (!list.includes(ASO_EBI_CATEGORY)) list.push(ASO_EBI_CATEGORY);
  return ["All", ...list];
}

// Round-robin interleave products by category so the "All" view shows a varied
// mix instead of one collection running until the next. Visitors who want a
// specific fabric type can still drill into a category chip.
function interleaveByCategory<T extends { category: string }>(items: T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const list = groups.get(item.category);
    if (list) list.push(item);
    else groups.set(item.category, [item]);
  }
  const buckets = [...groups.values()];
  const mixed: T[] = [];
  let added = true;
  let round = 0;
  while (added) {
    added = false;
    for (const bucket of buckets) {
      if (round < bucket.length) {
        mixed.push(bucket[round]);
        added = true;
      }
    }
    round++;
  }
  return mixed;
}

// Same search-param normalisation as the original route's validateSearch.
function parseShopSearch(params: URLSearchParams | null): ShopSearch {
  const raw = params?.get("category") ?? "All";
  const rawTier = params?.get("tier") ?? "all";
  const tier: ShopSearch["tier"] = rawTier === "signature" || rawTier === "classic" ? rawTier : "all";
  return { category: raw || "All", tier };
}

export function ShopView() {
  const searchParams = useSearchParams();
  const { category, tier } = parseShopSearch(searchParams);
  const pathname = usePathname() ?? "/shop";
  // Filter changes are client-only (no server round-trip), like the original
  // TanStack search navigation: update the URL, then reset scroll to the top.
  const navigate = ({ search }: { search: ShopSearch }) => {
    const qs = new URLSearchParams({ category: search.category, tier: search.tier }).toString();
    window.history.pushState(null, "", `${pathname}?${qs}`);
    window.scrollTo({ top: 0 });
  };
  const { data } = useSuspenseQuery(productsQuery);
  const categories = useCategories();
  const products = data.products;
  const availableCategories = new Set(products.map((p) => p.category));
  const filters = buildFilters(categories, availableCategories);
  const [subFilter, setSubFilter] = useState<string>("all");
  const isAnkaraView = category === ANKARA_PARENT;
  const isAsoEbiView = category === "Aso-ebi";

  // Subcategory names for the currently selected (non-Ankara) parent.
  const childNames = (() => {
    if (isAnkaraView) return [] as string[];
    const parent = categories.find((c) => c.name === category);
    if (!parent) return [] as string[];
    return categories.filter((c) => c.parentId === parent.id).map((c) => c.name);
  })();
  const hasSubcats = childNames.length > 0;

  // Reset the sub-chip selection whenever the top-level category changes.
  useEffect(() => {
    setSubFilter("all");
  }, [category]);

  let filtered = products;
  if (isAnkaraView) {
    filtered = products.filter((p) => ANKARA_TIER_NAMES.includes(p.category));
    if (tier !== "all") {
      const tierCategory = ANKARA_TIERS.find((t) => t.key === tier)?.category;
      filtered = filtered.filter((p) => p.category === tierCategory);
    } else {
      // "All" Ankara — mix the two collections instead of one tier then the next.
      filtered = interleaveByCategory(filtered);
    }
  } else if (category !== "All") {
    const members = [category, ...childNames];
    filtered = products.filter((p) => members.includes(p.category));
    if (hasSubcats && subFilter !== "all") {
      filtered = filtered.filter((p) => p.category === subFilter);
    } else if (hasSubcats) {
      // "All" within a parent — interleave its subcategories so the grid reads
      // as a varied mix; visitors can still drill into a specific sub-chip.
      filtered = interleaveByCategory(filtered);
    }
  } else {
    // "All" — mix categories so the grid reads as a varied showcase. Aso-ebi is
    // now an editorial-only service view, so its sets are excluded from the grid.
    filtered = interleaveByCategory(products.filter((p) => p.category !== ASO_EBI_CATEGORY));
  }

  // Never render placeholder cards for products without an image.
  filtered = filtered.filter((p) => !!p.imageUrl);

  // A representative image per tier for the showcase cards.
  const tierPreview = (categoryName: string) =>
    products.find((p) => p.category === categoryName && p.imageUrl)?.imageUrl ?? null;

  return (
    <>
      <section className="border-b border-border bg-secondary/50">
        <div className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 md:py-16">
          <h1 className="font-serif text-3xl font-bold text-foreground sm:text-4xl">The Collection</h1>
          <p className="mx-auto mt-3 max-w-xl text-balance text-muted-foreground">
            Tap any fabric to enquire instantly on WhatsApp. Wholesale and retail orders welcome.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => navigate({ search: { category: filter, tier: "all" } })}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                category === filter
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground/75 hover:border-primary/40 hover:text-primary",
              )}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Generic subcategory drill-down (e.g. Men's Fabrics → Wool) */}
        {hasSubcats && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {category}:
            </span>
            {["all", ...childNames].map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSubFilter(sub)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  subFilter === sub
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-card text-foreground/70 hover:border-accent/40 hover:text-accent",
                )}
              >
                {sub === "all" ? "All" : sub}
              </button>
            ))}
          </div>
        )}

        {/* Context line for the selected subcategory (e.g. Premium Cotton's pattern-exclusive note). */}
        {hasSubcats && subFilter !== "all" && (
          <p className="mt-3 text-sm italic text-muted-foreground">{categoryBlurb(subFilter)}</p>
        )}

        {/* Aso-ebi editorial service view — replaces the product grid entirely */}
        {isAsoEbiView && (
          <>
            <AsoEbiGallery />
            <AsoEbiServiceHeader />
            <AsoEbiFooterCta />
          </>
        )}

        {/* Ankara brand showcase — two sub-collections side by side */}
        {isAnkaraView && (
          <section className="mt-8">
            <div className="mb-5 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                Two Ankara collections
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
              {ANKARA_TIERS.map((t, i) => {
                const active = tier === t.key;
                const preview = tierPreview(t.category);
                return (
                  <motion.button
                    key={t.key}
                    type="button"
                    onClick={() =>
                      navigate({ search: { category: ANKARA_PARENT, tier: active ? "all" : t.key } })
                    }
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: i * 0.12, ease: "easeOut" }}
                    whileHover={{ y: -6 }}
                    className={cn(
                      "group relative flex min-h-[180px] flex-col justify-end overflow-hidden rounded-2xl border text-left shadow-[var(--shadow-card)] transition-shadow",
                      active
                        ? "border-accent ring-2 ring-accent"
                        : "border-border hover:shadow-[var(--shadow-elegant)]",
                    )}
                  >
                    <div className="absolute inset-0 bg-[var(--indigo-deep)]">
                      {preview ? (
                        <Image
                          src={preview}
                          alt={collectionImageAlt(t.category)}
                          fill
                          sizes="(min-width: 640px) 50vw, 100vw"
                          unoptimized={!canOptimize(preview)}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <div className="weave-texture-light h-full w-full" aria-hidden />
                      )}
                    </div>
                    <div
                      className="absolute inset-0"
                      style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.15) 45%, rgba(0,0,0,0.85) 100%)" }}
                      aria-hidden
                    />
                    <div className="relative z-10 flex items-end justify-between gap-3 p-5">
                      <div className="min-w-0">
                        <h3 className="font-serif text-xl font-bold text-white sm:text-2xl">
                          Ankara {t.label}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-sm text-white/80">{t.tagline}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-accent px-3 py-1.5 text-sm font-bold text-accent-foreground shadow-sm">
                        {t.price}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
            {tier !== "all" && (
              <button
                type="button"
                onClick={() => navigate({ search: { category: ANKARA_PARENT, tier: "all" } })}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-accent"
              >
                Show all Ankara <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </section>
        )}

        {/* Grid — hidden on the Aso-ebi editorial view */}
        {!isAsoEbiView && (filtered.length > 0 ? (
          <motion.div
            key={`${category}-${tier}`}
            className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4"
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.06 } },
            }}
          >
            {filtered.map((product) => (
              <motion.div
                key={product.id}
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
                }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="mt-16 text-center text-muted-foreground">
            {data.error ?? "No fabrics in this category yet — check back soon."}
          </div>
        ))}
      </div>
    </>
  );
}