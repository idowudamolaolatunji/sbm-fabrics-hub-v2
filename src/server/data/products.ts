import "server-only";
import { cache } from "react";
import { connectDB } from "@/server/db";
import { Product } from "@/server/models/Product";
import { Category } from "@/server/models/Category";
import { isObjectIdString, toPublicProduct } from "@/server/mappers";
import { withDiscounts } from "@/server/promotions";
import type { CategoryShowcaseTile, PublicProduct } from "@/lib/types";

export const PRODUCTS_UNAVAILABLE = "Unable to load products right now.";

/* ------------------------------- Public reads ------------------------------ */

export async function getPublicProducts(): Promise<{ products: PublicProduct[]; error?: string }> {
  try {
    await connectDB();
    const rows = await Product.find({ isVisible: true })
      .sort({ createdAt: -1, _id: -1 })
      .lean();
    return { products: await withDiscounts(rows.map(toPublicProduct)) };
  } catch (error) {
    console.error("[getPublicProducts] failed to load products:", (error as Error).message);
    return { products: [], error: PRODUCTS_UNAVAILABLE };
  }
}

/** Most featured products on the homepage. */
const FEATURED_LIMIT = 6;

/**
 * The homepage's featured products: any with a position set (sortOrder above 0)
 * first, in that order, then the rest in random order, up to FEATURED_LIMIT.
 */
export async function getFeaturedProducts(): Promise<{ products: PublicProduct[] }> {
  try {
    await connectDB();
    const rows = await Product.find({ isFeatured: true, inStock: true, isVisible: true }).lean();
    const placed = rows.filter((r) => r.sortOrder > 0).sort((a, b) => a.sortOrder - b.sortOrder);
    const rest = rows.filter((r) => !(r.sortOrder > 0));
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    const picked = [...placed, ...rest].slice(0, FEATURED_LIMIT);
    return { products: await withDiscounts(picked.map(toPublicProduct)) };
  } catch (error) {
    console.error("[getFeaturedProducts]", (error as Error).message);
    return { products: [] };
  }
}

/**
 * `error` is set when the database failed (vs. product genuinely missing), so
 * the page can show "Something went wrong" instead of a misleading 404.
 * Wrapped in React `cache` so generateMetadata + the page share one query.
 */
export const getProductById = cache(
  async (id: string): Promise<{ product: PublicProduct | null; error?: string }> => {
    if (!isObjectIdString(id)) return { product: null };
    try {
      await connectDB();
      const row = await Product.findOne({ _id: id, isVisible: true }).lean();
      if (!row) return { product: null };
      const [product] = await withDiscounts([toPublicProduct(row)]);
      return { product };
    } catch (error) {
      console.error("[getProductById]", (error as Error).message);
      return { product: null, error: PRODUCTS_UNAVAILABLE };
    }
  },
);

/**
 * Complementary "You may also like" picks.
 *
 * TODO(ai-recommendations): the Lovable build asked an AI model
 * (ai.gateway.lovable.dev, gemini-3-flash-preview) to pick 3-4 fabrics that
 * pair well for the same occasion, falling back to the logic below. The AI
 * call was removed in the port — the boss hasn't decided on an AI provider
 * yet. When that's decided, call the model here with the catalog
 * ({ id, name, category } of `others`), map the returned ids back to rows and
 * keep `fallback()` for errors/empty responses.
 */
export async function getRecommendedProducts(id: string): Promise<{ products: PublicProduct[] }> {
  if (!isObjectIdString(id)) return { products: [] };
  try {
    await connectDB();
    const rows = await Product.find({ inStock: true, isVisible: true })
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    const current = rows.find((r) => String(r._id) === id);
    const others = rows.filter((r) => String(r._id) !== id);
    if (!current || others.length === 0) return { products: [] };

    // Non-AI fallback: prefer different categories, then same category.
    const fallback = () => {
      const diff = others.filter((r) => r.category !== current.category);
      const same = others.filter((r) => r.category === current.category);
      return [...diff, ...same].slice(0, 4);
    };

    return { products: await withDiscounts(fallback().map(toPublicProduct)) };
  } catch (error) {
    console.error("[getRecommendedProducts]", (error as Error).message);
    return { products: [] };
  }
}

/* --------------------------- Category showcase ---------------------------- */
// Powers the homepage "Shop by category" tiles. For every top-level category
// (no parent) it samples up to 4 product images, interleaving across any
// subcategories so each tile reflects the whole collection.
export async function getCategoryShowcase(): Promise<{ tiles: CategoryShowcaseTile[] }> {
  try {
    await connectDB();
    const [categories, products] = await Promise.all([
      Category.find({}).sort({ sortOrder: 1 }).select("name parent sortOrder").lean(),
      Product.find({ isVisible: true })
        .sort({ createdAt: -1, _id: -1 })
        .select("category imageUrl")
        .lean(),
    ]);

    const childrenByParent = new Map<string, string[]>();
    for (const c of categories) {
      if (c.parent) {
        const key = String(c.parent);
        const arr = childrenByParent.get(key) ?? [];
        arr.push(c.name);
        childrenByParent.set(key, arr);
      }
    }

    const topLevel = categories.filter((c) => !c.parent);
    const tiles: CategoryShowcaseTile[] = [];
    for (const cat of topLevel) {
      const memberNames = [cat.name, ...(childrenByParent.get(String(cat._id)) ?? [])];
      const byCat = memberNames.map((n) =>
        products.filter((p) => p.category === n && p.imageUrl).map((p) => p.imageUrl as string),
      );
      const picked: string[] = [];
      for (let idx = 0; picked.length < 4; idx++) {
        let advanced = false;
        for (const list of byCat) {
          if (list[idx]) {
            picked.push(list[idx]);
            advanced = true;
            if (picked.length >= 4) break;
          }
        }
        if (!advanced) break;
      }
      tiles.push({ name: cat.name, images: picked });
    }

    // Drop categories that have no visible product images so hidden
    // collections don't render as empty tiles on the homepage.
    return { tiles: tiles.filter((t) => t.images.length > 0) };
  } catch (error) {
    console.error("[getCategoryShowcase]", (error as Error).message);
    return { tiles: [] };
  }
}
