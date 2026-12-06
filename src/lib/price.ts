// Checkout prices. Each product stores three plain fields set in the admin:
// `price` (naira for ONE unit), `priceUnit` ("yard", "set"…; null = per item)
// and `minimumOrderQuantity` (fewest units a customer can buy).
// Display text like "₦5,400 / yard" is built from them, never stored.

import type { ProductDiscount } from "@/lib/promotions";

/** Unit price after any promotion (a percent, or naira off each unit). Not rounded — see `lineTotal`. */
export function discountedPrice(price: number, discount: Pick<ProductDiscount, "type" | "value"> | null | undefined): number {
  if (!discount || discount.value <= 0) return price;
  if (discount.type === "fixed") return discount.value < price ? price - discount.value : price;
  return discount.value < 100 ? price * (1 - discount.value / 100) : price;
}

/** Whole naira for a cart line: 6 yards of "₦25,000 / 6 yards" is exactly ₦25,000. */
export function lineTotal(unitPrice: number, quantity: number): number {
  return Math.round(unitPrice * quantity);
}

export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString("en-US")}`;
}

/** "₦5,400 / yard", "₦12,000". */
export function priceLabel(price: number, unit: string | null): string {
  return unit ? `${formatNaira(price)} / ${unit}` : formatNaira(price);
}

/** "₦1,500,000" from a number, "" for nothing — for a Naira input box. */
export function formatNairaInput(amount: number | null): string {
  return amount === null ? "" : formatNaira(amount);
}

/** Reads what the admin typed ("₦1,500,000", "1500000") back into whole naira; null when empty. */
export function parseNairaInput(text: string): number | null {
  const digits = text.replace(/\D/g, "").slice(0, 12);
  return digits ? Number(digits) : null;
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
