"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { productsQuery } from "@/lib/queries";
import { readBrowseList, type BrowseList } from "@/lib/browse-list";
import { canOptimize } from "@/lib/image";
import type { PublicProduct } from "@/lib/types";

/**
 * Previous / Next on the product page. Opened from the shop, they follow that
 * grid exactly (its filter and order); opened anywhere else, the product's
 * category in shop order, or the whole shop if it's alone in its category.
 * Both ends wrap round. Desktop only (the boss's call): on phones it's hidden.
 */
export function NextProductNav({ product }: { product: PublicProduct }) {
  const { data } = useQuery(productsQuery);
  const [browse, setBrowse] = useState<BrowseList | null>(null);
  useEffect(() => setBrowse(readBrowseList()), []);

  const products = (data?.products ?? []).filter((p) => !!p.imageUrl);
  const byId = new Map(products.map((p) => [p.id, p]));
  let label = product.category;
  let list: PublicProduct[] = [];
  if (browse?.ids.includes(product.id)) {
    list = browse.ids.map((id) => byId.get(id)).filter((p): p is PublicProduct => !!p);
    label = browse.label;
  }
  if (list.length < 2) {
    list = products.filter((p) => p.category === product.category);
    label = product.category;
  }
  if (list.length < 2) {
    list = products;
    label = "the shop";
  }
  const at = list.findIndex((p) => p.id === product.id);
  if (list.length < 2 || at < 0) return null;
  const prev = list[(at - 1 + list.length) % list.length];
  const next = list[(at + 1) % list.length];

  return (
    <nav aria-label={`More in ${label}`} className="mt-12 hidden grid-cols-2 gap-3 border-t border-border pt-8 md:grid">
      <Step product={prev} direction="prev" label={label} />
      {next.id !== prev.id && <Step product={next} direction="next" label={label} />}
    </nav>
  );
}

function Step({ product, direction, label }: { product: PublicProduct; direction: "prev" | "next"; label: string }) {
  const isNext = direction === "next";
  return (
    <Link
      href={`/shop/${product.id}`}
      className={`group flex min-w-0 items-center gap-3 rounded-2xl border border-border bg-background p-3 transition-colors hover:border-primary/40 hover:bg-secondary/40 ${
        isNext ? "col-start-2 flex-row-reverse text-right" : ""
      }`}
    >
      {isNext ? (
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground group-hover:text-primary" />
      ) : (
        <ChevronLeft className="h-5 w-5 shrink-0 text-muted-foreground group-hover:text-primary" />
      )}
      <span className="relative h-16 w-[52px] shrink-0 overflow-hidden rounded-lg bg-[var(--indigo-deep)]">
        <Image
          src={product.imageUrl!}
          alt=""
          fill
          sizes="52px"
          unoptimized={!canOptimize(product.imageUrl)}
          className="object-cover"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold uppercase tracking-wide text-accent">
          {isNext ? "Next" : "Previous"} in {label}
        </span>
        <span className="mt-0.5 block truncate font-medium text-foreground group-hover:text-primary">{product.name}</span>
      </span>
    </Link>
  );
}
