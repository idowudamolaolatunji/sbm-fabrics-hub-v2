// Stock rules shared by the admin, checkout and the paid-order hook.

/** The admin is emailed once a product's stock drops to this many units or fewer. */
export const LOW_STOCK_AT = 2;

/** A product is out of stock once what's left can't fill its minimum order (5 minimum, 2 left). */
export function isSoldOut(stock: number, minimumOrderQuantity: number): boolean {
  return stock < Math.max(1, minimumOrderQuantity);
}
