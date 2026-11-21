import "server-only";
import { connectDB } from "@/server/db";
import { Category } from "@/server/models/Category";
import { toPublicCategory } from "@/server/mappers";
import type { PublicCategory } from "@/lib/types";

export async function getCategories(): Promise<{ categories: PublicCategory[] }> {
  try {
    await connectDB();
    const rows = await Category.find({}).sort({ sortOrder: 1, name: 1 }).lean();
    return { categories: rows.map(toPublicCategory) };
  } catch (error) {
    console.error("[getCategories]", (error as Error).message);
    return { categories: [] };
  }
}
