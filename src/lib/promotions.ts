// Discounts (admin → Promotions). Shared by the server, which picks the discount
// for each product, and the browser, which only displays it.

export type DiscountType = "percent" | "fixed";
export type PromotionScope = "all" | "categories" | "products";
export type PromotionStatus = "active" | "scheduled" | "inactive" | "expired";

/** The discount a product is getting right now: `value` is a percent, or naira off one unit. */
export type ProductDiscount = { type: DiscountType; value: number; name: string };

export type AdminPromotion = {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
  scope: PromotionScope;
  /** Category names (a category also covers its subcategories). */
  categories: string[];
  productIds: string[];
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  status: PromotionStatus;
  createdAt: string;
};

export const STATUS_LABELS: Record<PromotionStatus, string> = {
  active: "Active",
  scheduled: "Scheduled",
  inactive: "Inactive",
  expired: "Expired",
};

/** Expired once the end date passes (even if still switched on); scheduled until the start date. */
export function promotionStatus(
  p: { isActive: boolean; startsAt?: Date | string | null; endsAt?: Date | string | null },
  now = new Date(),
): PromotionStatus {
  if (p.endsAt && new Date(p.endsAt) <= now) return "expired";
  if (!p.isActive) return "inactive";
  if (p.startsAt && new Date(p.startsAt) > now) return "scheduled";
  return "active";
}

/** Products saved with the older "% off" tool keep that discount until it's cleared. */
export function legacyDiscount(percent: number | null | undefined): ProductDiscount | null {
  return percent ? { type: "percent", value: percent, name: "Sale" } : null;
}

/** "20% off", "₦500 off". */
export function discountLabel(d: Pick<ProductDiscount, "type" | "value">): string {
  return d.type === "percent" ? `${d.value}% off` : `₦${d.value.toLocaleString("en-US")} off`;
}
