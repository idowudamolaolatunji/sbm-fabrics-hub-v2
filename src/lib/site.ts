// Central place for brand contact details and category config.
// Swap these placeholders for real values later — no layout changes needed.

export const SITE = {
  name: "SBM Fabrics Hub",
  tagline: "Perfect place for exclusive fabric for all occasions",
  // WhatsApp number in international format (no +).
  whatsappNumber: "2347034501419",
  // Local display + tel: href for click-to-call.
  phoneDisplay: "0703 450 1419",
  phoneHref: "+2347034501419",
  instagramHandle: "de_sbm_fabrics_hub",
  instagramUrl: "https://instagram.com/de_sbm_fabrics_hub",
  email: "hello@sbmfabricshub.com",
} as const;

export const CATEGORIES = [
  "Ankara",
  "Men's Fabrics",
  "Aso-ebi",
  "Silk",
  "Linen",
  "Austrian Lace",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const SHOP_FILTERS = ["All", ...CATEGORIES] as const;

/* --------------------------- Ankara brand tiers ---------------------------- */
// "Ankara" is a brand/parent category with two sub-collections (tiers).
// Products are stored under these exact category names in the database.
export const ANKARA_PARENT = "Ankara";

export type AnkaraTierKey = "signature" | "classic";

export const ANKARA_TIERS: {
  key: AnkaraTierKey;
  category: string;
  label: string;
  price: string;
  tagline: string;
}[] = [
  {
    key: "signature",
    category: "Ankara Signature",
    label: "Signature",
    price: "₦45,000",
    tagline: "Our premium tier — exclusive Dutch super-wax statement prints.",
  },
  {
    key: "classic",
    category: "Ankara Classic",
    label: "Classic",
    price: "₦25,000",
    tagline: "Beautiful everyday wax prints with timeless, affordable appeal.",
  },
];

export const ANKARA_TIER_NAMES = ANKARA_TIERS.map((t) => t.category);

export function isAnkaraTier(category: string): boolean {
  return ANKARA_TIER_NAMES.includes(category);
}

// Homepage category tiles (Linen + Austrian Lace share a tile).
export const HOME_CATEGORY_TILES: {
  label: string;
  blurb: string;
  filter: string;
}[] = [
  { label: "Ankara", blurb: "Signature & Classic wax collections", filter: "Ankara" },
  { label: "Men's Fabrics", blurb: "Senator, wool & refined blends", filter: "Men's Fabrics" },
  { label: "Aso-ebi", blurb: "Coordinated sets for owambe", filter: "Aso-ebi" },
  { label: "Silk", blurb: "Liquid-smooth eveningwear", filter: "Silk" },
  { label: "Linen & Austrian Lace", blurb: "Everyday ease to grand lace", filter: "Linen" },
];

// Short marketing blurbs shown on the homepage "Shop by category" tiles.
// Falls back to a generic line for any new category the admin creates.
export const CATEGORY_BLURBS: Record<string, string> = {
  Ankara: "Signature & Classic wax collections",
  "Men's Fabrics": "Senator, wool & refined blends",
  "Aso-ebi": "Coordinated sets for owambe",
  Silk: "Liquid-smooth eveningwear",
  Linen: "Breathable everyday elegance",
  "Austrian Lace": "Intricate lace for grand occasions",
  Wool: "\n",
  "Premium Cotton": "Pattern-exclusive striped cotton shirting",
  "Premium Wool": "Suit-grade wool — tailored for sharp suiting",
};

export function categoryBlurb(name: string): string {
  return CATEGORY_BLURBS[name] ?? `Explore our ${name} collection`;
}

export function buildWhatsAppLink(message: string, number: string = SITE.whatsappNumber) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

// Derive a tel: href and a friendly local display from an international WhatsApp number.
export function phoneFromWhatsApp(number: string): { href: string; display: string } {
  const digits = (number || SITE.whatsappNumber).replace(/\D/g, "");
  const href = `+${digits}`;
  let local = digits;
  if (digits.startsWith("234")) local = "0" + digits.slice(3);
  // Group as 0703 450 1419 style.
  const display = local.length >= 11 ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : local;
  return { href, display };
}

export function productEnquiryLink(
  product: { name: string; category?: string; priceText?: string; salePriceText?: string | null },
  number: string = SITE.whatsappNumber,
) {
  const price = product.salePriceText || product.priceText;
  const details = [
    product.category ? `Category: ${product.category}` : null,
    price ? `Price: ${price}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const message = details
    ? `Hi ${SITE.name}, I'd like to order "${product.name}" (${details}). Please confirm availability and how to complete my order.`
    : `Hi ${SITE.name}, I'd like to order "${product.name}". Please confirm availability and how to complete my order.`;
  return buildWhatsAppLink(message, number);
}

/* ------------------------------- Aso-ebi ---------------------------------- */
// Aso-ebi is sold as coordinated group sets. Pricing is handled personally on
// WhatsApp, so these cards swap prices for a WhatsApp-first enquiry flow.
export const ASO_EBI_CATEGORY = "Aso-ebi";

export function isAsoEbi(category: string): boolean {
  return category === ASO_EBI_CATEGORY;
}

// Static, descriptive occasion tags per Aso-ebi set (matched on the variant
// name that follows the em-dash in the product title).
export const ASO_EBI_OCCASION_TAGS: Record<string, string> = {
  "Gilded Rose": "Wedding · Owambe",
  "Emerald Royale": "Wedding · Naming Ceremony",
  "Champagne Glow": "Wedding · Bridal Party",
  "Wine Affair": "Owambe · Burial",
};

export function asoEbiOccasionFor(name: string): string | null {
  const match = Object.keys(ASO_EBI_OCCASION_TAGS).find((variant) =>
    name.includes(variant),
  );
  return match ? ASO_EBI_OCCASION_TAGS[match] : null;
}

// Group-pricing enquiry for an in-stock Aso-ebi set.
export function asoEbiGroupPricingLink(name: string, number: string = SITE.whatsappNumber) {
  return buildWhatsAppLink(
    `Hi ${SITE.name}, I'm interested in the ${name} for a group event. Our group size is approximately ____ people and our event date is ____. Please advise on group pricing and availability.`,
    number,
  );
}

// Waitlist enquiry for an out-of-stock Aso-ebi set.
export function asoEbiWaitlistLink(name: string, number: string = SITE.whatsappNumber) {
  return buildWhatsAppLink(
    `Hi ${SITE.name}, I'd like to be notified when the ${name} is back in stock. Our group size is approximately ____ people and our event date is ____. Please keep us in mind.`,
    number,
  );
}

// Cross-link on non-Aso-ebi cards: order that fabric as Aso-ebi for a group.
export function orderAsAsoEbiLink(name: string, number: string = SITE.whatsappNumber) {
  return buildWhatsAppLink(
    `Hi ${SITE.name}, I saw ${name} in your collection and I'd like to order it as Aso-ebi for a group event. Group size: ____ people. Event date: ____. Please advise on group pricing.`,
    number,
  );
}

// Generic group-order enquiry used by the editorial header + footer CTA strip.
export function asoEbiGroupOrderLink(number: string = SITE.whatsappNumber) {
  return buildWhatsAppLink(
    `Hi ${SITE.name}, I'd like to place a group Aso-ebi order. Our group size is approximately ____ people and our event date is ____. Please advise on pricing and availability.`,
    number,
  );
}

// Default trading location — used for local-SEO alt text, captions and filenames.
export const SITE_LOCATION = "Lagos, Nigeria";

// Turn any label into a clean, lowercase, hyphen-separated slug.
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

// Descriptive, keyword-rich alt text for every product image across the site.
// Reads as a natural sentence and folds in the fabric type + location keywords
// without keyword stuffing.
export function productImageAlt(name: string, category: string) {
  return `${name}, a premium ${category} fabric available to buy in ${SITE_LOCATION} from ${SITE.name}.`;
}

// Alt text for the Ankara collection showcase tiles.
export function collectionImageAlt(category: string) {
  return `${category} fabric collection on display at ${SITE.name} in ${SITE_LOCATION}.`;
}

// Short, context-driven caption shown beneath hero product images.
export function productImageCaption(name: string, category: string) {
  return `${name} — ${category} fabric, sold by the yard at ${SITE.name}.`;
}

// Build a clean, SEO-friendly storage filename:
//   [primary-keyword]-[context]-[location].webp  (+ short unique suffix)
// e.g. "ankara-signature-azure-bloom-lagos-7f3a2c.webp"
export function seoImageFileName(name: string, category: string, ext = "webp") {
  const base =
    slugify([category, name, "lagos"].filter(Boolean).join(" ")) || "fabric-lagos";
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 6)
      : Math.random().toString(36).slice(2, 8);
  return `${base}-${suffix}.${ext}`;
}

// Three-state availability presentation used across the public site.
export type AvailabilityState = "in_stock" | "out_of_stock" | "made_to_order";

export const AVAILABILITY_LABELS: Record<AvailabilityState, string> = {
  in_stock: "In stock",
  out_of_stock: "Out of stock",
  made_to_order: "Made to order",
};

export const AVAILABILITY_SCHEMA_ORG: Record<AvailabilityState, string> = {
  in_stock: "https://schema.org/InStock",
  out_of_stock: "https://schema.org/OutOfStock",
  made_to_order: "https://schema.org/PreOrder",
};

/* ------------------------------- Discounts -------------------------------- */
// Apply a percentage discount to a free-text price (e.g. "₦45,000 / yard"),
// preserving the currency symbol and any units. Returns null if no number is
// found or the percentage is out of the valid 1-99 range. Used on the server
// to store the sale price and in the admin UI for a live preview.
export function applyDiscountToPriceText(priceText: string, percent: number): string | null {
  if (!Number.isFinite(percent) || percent <= 0 || percent >= 100) return null;
  const match = priceText.match(/[\d][\d,]*(\.\d+)?/);
  if (!match) return null;
  const current = Number(match[0].replace(/,/g, ""));
  if (!Number.isFinite(current) || current <= 0) return null;
  const next = Math.max(0, Math.round(current * (1 - percent / 100)));
  const formatted = next.toLocaleString("en-US");
  return priceText.slice(0, match.index) + formatted + priceText.slice(match.index! + match[0].length);
}