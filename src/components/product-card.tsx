"use client";

import Link from "next/link";
import Image from "next/image";
import type { PublicProduct } from "@/lib/types";
import { canOptimize } from "@/lib/image";
import { productImageAlt, AVAILABILITY_LABELS, isAsoEbi, asoEbiOccasionFor } from "@/lib/site";
import { AddToCartButton } from "@/components/add-to-cart-button";

export function ProductCard({ product }: { product: PublicProduct }) {
  const availability = product.availability;
  const soldOut = availability === "out_of_stock";
  const onSale = !!product.salePriceText && !!product.discountPercent;
  const asoEbi = isAsoEbi(product.category);
  const occasion = asoEbi ? asoEbiOccasionFor(product.name) : null;

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-elegant)]">
      <Link
        href={`/shop/${product.id}`}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`View details for ${product.name}`}
      >
        {/* Image area — solid dark placeholder until a real photo is uploaded */}
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--indigo-deep)]">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={productImageAlt(product.name, product.category)}
              fill
              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
              unoptimized={!canOptimize(product.imageUrl)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div
              className="weave-texture-light flex h-full w-full items-center justify-center"
              role="img"
              aria-label={`${productImageAlt(product.name, product.category)}. Photo coming soon.`}
            >
              <span className="font-serif text-sm tracking-wide text-primary-foreground/45">
                SBM
              </span>
            </div>
          )}

          {asoEbi ? (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-accent px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-accent-foreground">
              Group Order
            </span>
          ) : (
            <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
              {product.category}
            </span>
          )}
          {onSale && (
            <span className="absolute left-3 bottom-3 rounded-full bg-destructive px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-destructive-foreground shadow-sm">
              -{product.discountPercent}% off
            </span>
          )}
          <span
            className={
              soldOut
                ? "absolute right-3 top-3 rounded-full bg-foreground/85 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-background"
                : availability === "made_to_order"
                  ? "absolute right-3 top-3 rounded-full bg-primary/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary-foreground"
                  : "absolute right-3 top-3 rounded-full bg-accent/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-accent-foreground"
            }
          >
            {AVAILABILITY_LABELS[availability]}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <h3 className="font-serif text-base font-semibold leading-snug text-foreground group-hover:text-primary">
            {product.name}
          </h3>
          {asoEbi && occasion && (
            <span className="mt-2 inline-flex w-fit items-center rounded-full bg-primary/[0.08] px-2.5 py-0.5 text-[11px] text-primary">
              {occasion}
            </span>
          )}
          {product.description && (
            <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
          )}
          {onSale ? (
            <span className="mt-4 flex items-baseline gap-2">
              <span className="font-sans text-sm font-bold text-destructive">{product.salePriceText}</span>
              <span className="font-sans text-xs font-medium text-muted-foreground line-through">{product.priceText}</span>
            </span>
          ) : (
            <span className="mt-4 font-sans text-sm font-bold text-primary">{product.priceText}</span>
          )}
        </div>
      </Link>

      <div className="border-t border-border p-3">
        <AddToCartButton product={product} className="h-11 rounded-xl font-semibold" />
      </div>
    </div>
  );
}