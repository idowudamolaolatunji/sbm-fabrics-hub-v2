"use client";

import { MessageCircle, ArrowRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import type { PublicProduct } from "@/lib/types";
import { canOptimize } from "@/lib/image";
import {
  productEnquiryLink,
  productImageAlt,
  AVAILABILITY_LABELS,
  isAsoEbi,
  asoEbiOccasionFor,
  asoEbiGroupPricingLink,
  asoEbiWaitlistLink,
  orderAsAsoEbiLink,
} from "@/lib/site";
import { useSiteSettings } from "@/lib/use-site-data";
import { trackWhatsAppOrder } from "@/lib/analytics";

export function ProductCard({ product }: { product: PublicProduct }) {
  const { whatsappNumber } = useSiteSettings();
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
          {asoEbi ? (
            <span className="mt-4 text-xs italic text-muted-foreground">
              Pricing discussed on WhatsApp
            </span>
          ) : onSale ? (
            <span className="mt-4 flex items-baseline gap-2">
              <span className="font-sans text-sm font-bold text-destructive">{product.salePriceText}</span>
              <span className="font-sans text-xs font-medium text-muted-foreground line-through">{product.priceText}</span>
            </span>
          ) : (
            <span className="mt-4 font-sans text-sm font-bold text-primary">{product.priceText}</span>
          )}
        </div>
      </Link>

      {asoEbi ? (
        <div className="border-t border-border p-3">
          <motion.a
            href={
              soldOut
                ? asoEbiWaitlistLink(product.name, whatsappNumber)
                : asoEbiGroupPricingLink(product.name, whatsappNumber)
            }
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              trackWhatsAppOrder({
                location: "product_card",
                kind: soldOut ? "waitlist" : "group_pricing",
                productName: product.name,
                category: product.category,
              })
            }
            initial={false}
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            className="group/btn relative flex h-11 items-center justify-center gap-2 overflow-hidden rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-card)]"
            aria-label={
              soldOut
                ? `Join the waitlist for ${product.name} on WhatsApp`
                : `Request group pricing for ${product.name} on WhatsApp`
            }
          >
            <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover/btn:translate-x-full" />
            <motion.span
              animate={{ scale: [1, 1.18, 1] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="relative flex"
            >
              <MessageCircle className="h-4 w-4" />
            </motion.span>
            <span className="relative">
              {soldOut ? "Join the Waitlist" : "Request Group Pricing"}
            </span>
          </motion.a>
        </div>
      ) : (
        <div className="flex flex-col gap-2 border-t border-border p-3">
          <motion.a
            href={productEnquiryLink(product, whatsappNumber)}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              trackWhatsAppOrder({
                location: "product_card",
                kind: "standard",
                productName: product.name,
                category: product.category,
              })
            }
            initial={false}
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            className="group/btn relative flex h-11 items-center justify-center gap-2 overflow-hidden rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-card)]"
            aria-label={`Order ${product.name} on WhatsApp`}
          >
            <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover/btn:translate-x-full" />
            <motion.span
              animate={{ scale: [1, 1.18, 1] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="relative flex"
            >
              <MessageCircle className="h-4 w-4" />
            </motion.span>
            <span className="relative">Order on WhatsApp</span>
          </motion.a>
          <motion.a
            href={orderAsAsoEbiLink(product.name, whatsappNumber)}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              trackWhatsAppOrder({
                location: "product_card",
                kind: "aso_ebi",
                productName: product.name,
                category: product.category,
              })
            }
            initial={false}
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            className="group/aso flex h-11 items-center justify-center gap-1.5 rounded-xl border border-accent bg-accent/[0.04] px-4 text-sm font-semibold text-accent transition-colors hover:bg-accent/10"
            aria-label={`Order ${product.name} as Aso-ebi on WhatsApp`}
          >
            <span>Order as Aso-ebi</span>
            <motion.span
              className="flex"
              initial={{ x: 0 }}
              whileHover={{ x: 4 }}
            >
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/aso:translate-x-1" />
            </motion.span>
          </motion.a>
        </div>
      )}
    </div>
  );
}