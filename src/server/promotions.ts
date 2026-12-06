import "server-only";
import { connectDB } from "@/server/db";
import { Promotion } from "@/server/models/Promotion";
import { Category } from "@/server/models/Category";
import { discountedPrice } from "@/lib/price";
import type { DiscountType, ProductDiscount } from "@/lib/promotions";
import type { PublicProduct } from "@/lib/types";

type LivePromotion = {
  name: string;
  type: DiscountType;
  value: number;
  all: boolean;
  categories: Set<string>;
  productIds: Set<string>;
};

/** Promotions switched on and within their dates right now. */
export async function getLivePromotions(): Promise<LivePromotion[]> {
  await connectDB();
  const now = new Date();
  const rows = await Promotion.find({
    isActive: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gt: now } }] },
    ],
  }).lean();
  if (rows.length === 0) return [];

  // A category promotion also covers that category's subcategories.
  const categories = rows.some((r) => r.scope === "categories")
    ? await Category.find({}).select("name parent").lean()
    : [];
  const withChildren = (name: string) => {
    const parent = categories.find((c) => c.name === name);
    const children = parent ? categories.filter((c) => c.parent && String(c.parent) === String(parent._id)) : [];
    return [name, ...children.map((c) => c.name)];
  };

  return rows.map((r) => ({
    name: r.name,
    type: r.type as DiscountType,
    value: r.value,
    all: r.scope === "all",
    categories: new Set(r.scope === "categories" ? r.categories.flatMap(withChildren) : []),
    productIds: new Set(r.scope === "products" ? r.products.map(String) : []),
  }));
}

/**
 * The biggest saving for one product: its own older "% off" (`current`) or any live promotion
 * covering it. Promotions never stack, and one that would make the product free is ignored.
 */
export function bestDiscount(
  product: { id: string; category: string; price: number | null },
  current: ProductDiscount | null,
  promotions: LivePromotion[],
): ProductDiscount | null {
  if (!product.price) return null;
  const candidates = promotions
    .filter((p) => p.all || p.categories.has(product.category) || p.productIds.has(product.id))
    .map((p): ProductDiscount => ({ type: p.type, value: p.value, name: p.name }));
  if (current) candidates.push(current);

  let best: ProductDiscount | null = null;
  let bestPrice = product.price;
  for (const c of candidates) {
    const next = discountedPrice(product.price, c);
    if (next > 0 && next < bestPrice) {
      best = c;
      bestPrice = next;
    }
  }
  return best;
}

/** Fills in each product's `discount` from the live promotions (for anything customers see). */
export async function withDiscounts(products: PublicProduct[]): Promise<PublicProduct[]> {
  if (products.length === 0) return products;
  const promotions = await getLivePromotions().catch((error) => {
    console.error("[promotions] could not load promotions", (error as Error).message);
    return [];
  });
  if (promotions.length === 0) return products;
  return products.map((p) => ({ ...p, discount: bestDiscount(p, p.discount, promotions) }));
}
