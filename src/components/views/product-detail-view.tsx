"use client";

import Link from "next/link";
import Image from "next/image";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MessageCircle, Phone, ArrowLeft, ShieldCheck, Truck, Clock } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import { TestimonialStrip } from "@/components/testimonial-strip";
import { Button } from "@/components/ui/button";
import { productQuery, recommendationsQuery } from "@/lib/queries";
import {
  productEnquiryLink,
  productImageAlt,
  productImageCaption,
  AVAILABILITY_LABELS,
  phoneFromWhatsApp,
} from "@/lib/site";
import { useSiteSettings } from "@/lib/use-site-data";
import { trackWhatsAppOrder } from "@/lib/analytics";
import { canOptimize } from "@/lib/image";

const TRUST = [
  { icon: ShieldCheck, label: "Quality-checked" },
  { icon: Truck, label: "Wholesale & retail" },
  { icon: Clock, label: "Fast WhatsApp reply" },
];

export function ProductDetailView({ productId }: { productId: string }) {
  const { whatsappNumber } = useSiteSettings();
  const phone = phoneFromWhatsApp(whatsappNumber);
  const { data } = useSuspenseQuery(productQuery(productId));
  const { data: recData } = useSuspenseQuery(recommendationsQuery(productId));
  const product = data.product!;
  const recommended = recData.products.filter((p) => !!p.imageUrl);
  const availability = product.availability;
  const soldOut = availability === "out_of_stock";
  const onSale = !!product.salePriceText && !!product.discountPercent;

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
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[var(--indigo-deep)] shadow-[var(--shadow-card)]">
              {product.imageUrl ? (
                <Image
                  src={product.imageUrl}
                  alt={productImageAlt(product.name, product.category)}
                  fill
                  priority
                  sizes="(min-width: 1152px) 540px, (min-width: 768px) 50vw, 100vw"
                  unoptimized={!canOptimize(product.imageUrl)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="weave-texture-light flex h-full w-full items-center justify-center"
                  role="img"
                  aria-label={`${productImageAlt(product.name, product.category)}. Photo coming soon.`}
                >
                  <span className="font-serif text-lg tracking-wide text-primary-foreground/45">SBM</span>
                </div>
              )}
              <span className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
                {product.category}
              </span>
            </div>
            <figcaption className="mt-2.5 text-center text-xs leading-relaxed text-muted-foreground">
              {productImageCaption(product.name, product.category)}
            </figcaption>
          </figure>

          {/* Details */}
          <div className="flex flex-col">
            <h1 className="font-serif text-3xl font-bold leading-tight text-foreground sm:text-4xl">
              {product.name}
            </h1>
            <div className="mt-3 flex items-center gap-3">
              {onSale ? (
                <span className="flex items-baseline gap-2">
                  <span className="font-sans text-xl font-bold text-destructive">{product.salePriceText}</span>
                  <span className="font-sans text-sm font-medium text-muted-foreground line-through">
                    {product.priceText}
                  </span>
                  <span className="rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-destructive-foreground">
                    -{product.discountPercent}%
                  </span>
                </span>
              ) : (
                <span className="font-sans text-xl font-bold text-primary">{product.priceText}</span>
              )}
              <span
                className={
                  soldOut
                    ? "rounded-full bg-foreground/85 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-background"
                    : availability === "made_to_order"
                      ? "rounded-full bg-primary/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary-foreground"
                      : "rounded-full bg-accent/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-accent-foreground"
                }
              >
                {availability === "in_stock"
                  ? "In stock — ready to ship"
                  : AVAILABILITY_LABELS[availability]}
              </span>
            </div>

            {product.description && (
              <p className="mt-5 text-base leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            )}

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button asChild variant="hero" size="lg" className="sm:flex-1">
                <a
                  href={productEnquiryLink(product, whatsappNumber)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() =>
                    trackWhatsAppOrder({
                      location: "product_detail",
                      kind: "standard",
                      productName: product.name,
                      category: product.category,
                    })
                  }
                >
                  <MessageCircle className="h-4 w-4" /> Enquire on WhatsApp
                </a>
              </Button>
              <Button asChild variant="outline" size="lg" className="sm:flex-1">
                <a href={`tel:${phone.href}`}>
                  <Phone className="h-4 w-4" /> Call {phone.display}
                </a>
              </Button>
            </div>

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
            <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">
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
