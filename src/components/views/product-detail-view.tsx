"use client";

import Link from "next/link";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, ShieldCheck, Truck, Clock } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { TestimonialStrip } from "@/components/testimonial-strip";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { QuantityStepper } from "@/components/quantity-stepper";
import { ProductPrice } from "@/components/product-price";
import { discountedPrice, formatNaira, lineTotal, quantityLabel } from "@/lib/price";
import { discountLabel } from "@/lib/promotions";
import { canBuyOnline } from "@/lib/cart";
import { productQuery, recommendationsQuery } from "@/lib/queries";
import { productImageAlt, productImageCaption, AVAILABILITY_LABELS } from "@/lib/site";
import { ProductGallery } from "@/components/product-gallery";
import { NextProductNav } from "@/components/next-product-nav";
import { useRecordVisit } from "@/hooks/use-record-visit";

const TRUST = [
  { icon: ShieldCheck, label: "Quality-checked" },
  { icon: Truck, label: "Wholesale & retail" },
  { icon: Clock, label: "Fast WhatsApp reply" },
];

export function ProductDetailView({ productId }: { productId: string }) {
  const { data } = useSuspenseQuery(productQuery(productId));
  const { data: recData } = useSuspenseQuery(recommendationsQuery(productId));
  useRecordVisit(productId);
  const product = data.product!;
  const [quantity, setQuantity] = useState(product.minimumOrderQuantity);
  const recommended = recData.products.filter((p) => !!p.imageUrl);
  const availability = product.availability;
  const soldOut = availability === "out_of_stock";
  const onSale = product.price !== null && !!product.discount;
  // Never let the stepper go past what's left (tracked stock only).
  const maxQuantity = product.stock ?? undefined;

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> Back to shop
        </Link>

        <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-12">
          {/* Image */}
          <figure className="m-0">
            {product.images.length > 0 ? (
              <ProductGallery
                images={product.images}
                alt={productImageAlt(product.name, product.category)}
                overlay={
                  <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
                    {product.category}
                  </span>
                }
              />
            ) : (
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[var(--indigo-deep)] shadow-[var(--shadow-card)]">
                <div
                  className="weave-texture-light flex h-full w-full items-center justify-center"
                  role="img"
                  aria-label={`${productImageAlt(product.name, product.category)}. Photo coming soon.`}
                >
                  <span className="font-serif text-lg tracking-wide text-primary-foreground/45">SBM</span>
                </div>
                <span className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
                  {product.category}
                </span>
              </div>
            )}
            <figcaption className="mt-2.5 text-center text-xs leading-relaxed text-muted-foreground">
              {productImageCaption(product.name, product.category)}
            </figcaption>
          </figure>

          {/* Details */}
          <div className="flex flex-col">
            <h1 className="font-serif text-3xl font-bold leading-tight text-foreground sm:text-4xl">
              {product.name}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <ProductPrice product={product} size="lg" />
              {onSale && (
                <span className="rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-destructive-foreground">
                  {product.discount && (product.discount.type === "percent" ? `-${product.discount.value}%` : discountLabel(product.discount))}
                </span>
              )}
              <span
                className={
                  soldOut
                    ? "rounded-full bg-foreground/85 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-background"
                    : "rounded-full bg-accent/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-accent-foreground"
                }
              >
                {AVAILABILITY_LABELS[availability]}
              </span>
            </div>

            {product.description && (
              <p className="mt-5 text-base leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            )}

            {canBuyOnline(product) && (
              <div className="mt-7">
                <span id="qty-label" className="text-sm font-medium text-foreground">
                  Quantity{" "}
                  <span className="font-normal text-muted-foreground">
                    ({product.priceUnit ? `${product.priceUnit}s` : "items"}
                    {product.stock !== null && `, ${product.stock} left`})
                  </span>
                </span>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <QuantityStepper
                    value={quantity}
                    onChange={setQuantity}
                    min={product.minimumOrderQuantity}
                    max={maxQuantity}
                    labelledBy="qty-label"
                  />
                  {/* Once they go past the minimum, show what this many costs. */}
                  {quantity > product.minimumOrderQuantity && (
                    <span className="text-sm text-muted-foreground" aria-live="polite">
                      {quantityLabel(quantity, product.priceUnit)}:{" "}
                      <span className="font-semibold text-foreground">
                        {formatNaira(lineTotal(discountedPrice(product.price!, product.discount), quantity))}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            )}
            <AddToCartButton product={product} quantity={quantity} size="lg" className="mt-4 h-12 sm:max-w-sm" />

            <ul className="mt-8 grid grid-cols-1 gap-3 border-t border-border pt-6 sm:grid-cols-3">
              {TRUST.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2 text-sm text-foreground/80">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent/12 text-accent">
                    <Icon className="h-4 w-4" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <NextProductNav product={product} />

        {/* AI smart recommendations */}
        {recommended.length > 0 && (
          <section className="mt-16 md:mt-20">
            <div className="mb-6">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                Pairs beautifully with
              </span>
              <h2 className="mt-2 font-serif text-2xl font-bold text-foreground sm:text-3xl">
                You may also like
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-6 md:grid-cols-4">
              {recommended.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="mt-16">
        <TestimonialStrip />
      </div>
    </>
  );
}
