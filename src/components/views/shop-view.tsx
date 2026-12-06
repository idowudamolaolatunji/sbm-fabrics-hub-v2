"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useSuspenseQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { saveBrowseList } from "@/lib/browse-list";
import { discountedPrice } from "@/lib/price";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AsoEbiServiceHeader, AsoEbiFooterCta } from "@/components/aso-ebi-service";
import { AsoEbiGallery } from "@/components/aso-ebi-gallery";
import { productsQuery } from "@/lib/queries";
import { useCategories } from "@/lib/use-site-data";
import { canOptimize } from "@/lib/image";
import { ASSETS } from "@/lib/assets";
import type { PublicCategory, PublicProduct } from "@/lib/types";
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

/** Products per page in the grid. */
const PAGE_SIZE = 12;

const SORTS = {
  relevance: "Relevance",
  newest: "Newest",
  oldest: "Oldest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
} as const;
type SortKey = keyof typeof SORTS;

const time = (p: PublicProduct) => (p.createdAt ? Date.parse(p.createdAt) : 0);
/** What one unit costs now; products without a price sort last either way. */
const unitPrice = (p: PublicProduct) => (p.price === null ? null : discountedPrice(p.price, p.discount));

/** Relevance keeps the grid's own order (categories mixed on "All"). */
function sortProducts(items: PublicProduct[], sort: SortKey): PublicProduct[] {
  if (sort === "relevance") return items;
  const sorted = [...items];
  if (sort === "newest") sorted.sort((a, b) => time(b) - time(a));
  else if (sort === "oldest") sorted.sort((a, b) => time(a) - time(b));
  else {
    const dir = sort === "price-asc" ? 1 : -1;
    sorted.sort((a, b) => {
      const pa = unitPrice(a);
      const pb = unitPrice(b);
      if (pa === null || pb === null) return pa === pb ? 0 : pa === null ? 1 : -1;
      return (pa - pb) * dir;
    });
  }
  return sorted;
}

// Behind the "The Collection" banner (first two show on mobile).
const BANNER_IMAGES = [ASSETS.hero01, ASSETS.hero03, ASSETS.hero02, ASSETS.hero06];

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

function parseSort(params: URLSearchParams | null): SortKey {
  const raw = params?.get("sort") ?? "";
  return raw in SORTS ? (raw as SortKey) : "relevance";
}

export function ShopView() {
  const searchParams = useSearchParams();
  const { category, tier } = parseShopSearch(searchParams);
  const sort = parseSort(searchParams);
  const requestedPage = Math.max(1, Number(searchParams?.get("page")) || 1);
  const pathname = usePathname() ?? "/shop";
  const gridRef = useRef<HTMLDivElement>(null);
  // Filter changes are client-only (no server round-trip), like the original
  // TanStack search navigation: update the URL, then reset scroll to the top.
  // The sort is kept; the page goes back to 1 unless one is given.
  const writeUrl = (search: ShopSearch, nextSort: SortKey, page: number) => {
    const params = new URLSearchParams({ category: search.category, tier: search.tier });
    if (nextSort !== "relevance") params.set("sort", nextSort);
    if (page > 1) params.set("page", String(page));
    window.history.pushState(null, "", `${pathname}?${params.toString()}`);
  };
  const navigate = ({ search }: { search: ShopSearch }) => {
    writeUrl(search, sort, 1);
    window.scrollTo({ top: 0 });
  };
  const changeSort = (next: SortKey) => writeUrl({ category, tier }, next, 1);
  const goToPage = (page: number) => {
    writeUrl({ category, tier }, sort, page);
    gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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
  filtered = sortProducts(filtered.filter((p) => !!p.imageUrl), sort);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  // What the product page's Previous / Next say they move through.
  const tierCategory = isAnkaraView && tier !== "all" ? ANKARA_TIERS.find((t) => t.key === tier)?.category : undefined;
  const browseLabel = subFilter !== "all" ? subFilter : tierCategory ?? (category === "All" ? "the shop" : category);

  // A representative image per tier for the showcase cards.
  const tierPreview = (categoryName: string) =>
    products.find((p) => p.category === categoryName && p.imageUrl)?.imageUrl ?? null;

  return (
    <>
      <section className="relative overflow-hidden bg-[var(--indigo-deep)] text-primary-foreground">
        {/* Homepage photos side by side (they're all portrait, so one alone crops badly when wide). */}
        <div className="absolute inset-0 grid grid-cols-2 md:grid-cols-4" aria-hidden>
          {BANNER_IMAGES.map((src, i) => (
            <div key={src} className={cn("relative", i >= 2 && "hidden md:block")}>
              <Image src={src} alt="" fill priority sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-indigo-deep/75" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 md:py-24">
          <h1 className="font-serif text-4xl font-bold sm:text-5xl">The Collection</h1>
          <p className="mx-auto mt-4 max-w-xl text-balance text-lg text-primary-foreground/90">
            Browse our fabrics, add to your cart and pay securely online. Wholesale and retail orders welcome.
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
                onClick={() => {
                  setSubFilter(sub);
                  if (page > 1) writeUrl({ category, tier }, sort, 1);
                }}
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

        {/* Sort — not on the Aso-ebi editorial view */}
        {!isAsoEbiView && filtered.length > 1 && (
          <div ref={gridRef} className="mt-8 flex scroll-mt-24 items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {filtered.length} fabric{filtered.length === 1 ? "" : "s"}
            </p>
            <Select value={sort} onValueChange={(v) => changeSort(v as SortKey)}>
              <SelectTrigger className="w-48" aria-label="Sort fabrics">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                {(Object.keys(SORTS) as SortKey[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {SORTS[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Grid — hidden on the Aso-ebi editorial view */}
        {!isAsoEbiView && (filtered.length > 0 ? (
          <motion.div
            key={`${category}-${tier}-${sort}-${page}`}
            className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-6 md:grid-cols-3 lg:grid-cols-4"
            // Opening a product remembers this grid, so its page's Next follows the same filter.
            onClickCapture={(e) => {
              if ((e.target as HTMLElement).closest("a")) saveBrowseList({ ids: filtered.map((p) => p.id), label: browseLabel });
            }}
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.06 } },
            }}
          >
            {pageItems.map((product) => (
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

        {!isAsoEbiView && pageCount > 1 && (
          <Pager page={page} pageCount={pageCount} onPage={goToPage} />
        )}
      </div>
    </>
  );
}

/** Previous, page numbers (with gaps on long runs) and Next under the grid. */
function Pager({ page, pageCount, onPage }: { page: number; pageCount: number; onPage: (page: number) => void }) {
  const shown = Array.from({ length: pageCount }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pageCount || Math.abs(n - page) <= 1,
  );
  const step = "inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-full border px-3 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40";
  return (
    <nav aria-label="Pages" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      <button type="button" className={cn(step, "border-border bg-card hover:border-primary/40 hover:text-primary")}
        disabled={page === 1} onClick={() => onPage(page - 1)}>
        <ChevronLeft className="h-4 w-4" /> <span className="hidden sm:inline">Previous</span>
      </button>
      {shown.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - shown[i - 1] > 1 && <span className="text-muted-foreground" aria-hidden>…</span>}
          <button type="button" aria-current={n === page ? "page" : undefined} aria-label={`Page ${n}`}
            onClick={() => onPage(n)}
            className={cn(step, n === page
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card hover:border-primary/40 hover:text-primary")}>
            {n}
          </button>
        </span>
      ))}
      <button type="button" className={cn(step, "border-border bg-card hover:border-primary/40 hover:text-primary")}
        disabled={page === pageCount} onClick={() => onPage(page + 1)}>
        <span className="hidden sm:inline">Next</span> <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
