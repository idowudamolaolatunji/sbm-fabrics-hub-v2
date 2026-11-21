// Checkout prices. Products keep their free-text `priceText` for display
// ("₦14,000 / yard", "₦27,000 / 5 yards"); the numbers checkout uses are
// parsed from it on every save, so the two can never drift apart.
//
// "₦27,000 / 5 yards" means 5 yards cost ₦27,000: one yard is ₦5,400 and the
// minimum order is 5 yards. No number before the unit means a minimum of 1.

export type ParsedPrice = {
  /** Naira for ONE unit. Can be fractional (₦25,000 / 6 yards); only line totals are rounded. */
  price: number;
  /** Singular unit: "yard", "set"… null means per item. */
  unit: string | null;
  minimumOrderQuantity: number;
};

export function parsePriceText(priceText: string): ParsedPrice | null {
  const match = priceText.match(/\d[\d,]*(\.\d+)?/);
  if (!match) return null;
  const amount = Number(match[0].replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const slash = priceText.indexOf("/", match.index! + match[0].length);
  if (slash < 0) return { price: amount, unit: null, minimumOrderQuantity: 1 };

  const rest = priceText.slice(slash + 1).trim().toLowerCase();
  const countMatch = rest.match(/^(\d+)\s*/);
  const minimumOrderQuantity = countMatch ? Math.max(1, Number(countMatch[1])) : 1;
  const unit = rest
    .slice(countMatch ? countMatch[0].length : 0)
    .replace(/\s+/g, " ")
    .trim()
    .replace(/s$/, ""); // "yards" -> "yard"
  return { price: amount / minimumOrderQuantity, unit: unit || null, minimumOrderQuantity };
}

/** Unit price after any promotion. Not rounded — see `lineTotal`. */
export function discountedPrice(price: number, discountPercent: number | null | undefined): number {
  if (!discountPercent || discountPercent <= 0 || discountPercent >= 100) return price;
  return price * (1 - discountPercent / 100);
}

/** Whole naira for a cart line: 6 yards of "₦25,000 / 6 yards" is exactly ₦25,000. */
export function lineTotal(unitPrice: number, quantity: number): number {
  return Math.round(unitPrice * quantity);
}

export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString("en-US")}`;
}

/** "per yard", "each". */
export function unitLabel(unit: string | null): string {
  return unit ? `per ${unit}` : "each";
}

/** "5 yards", "1 set", "2 items". */
export function quantityLabel(quantity: number, unit: string | null): string {
  const name = unit ?? "item";
  return `${quantity} ${quantity === 1 ? name : `${name}s`}`;
}
