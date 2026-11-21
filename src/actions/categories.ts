"use server";

import { z } from "zod";
import { Category } from "@/server/models/Category";
import { Product } from "@/server/models/Product";
import * as data from "@/server/data/categories";
import {
  UserFacingError,
  adminAction,
  idInput,
  isDuplicateKeyError,
  objectIdSchema,
  revalidateSite,
} from "@/server/admin-action";

export async function getCategories() {
  return data.getCategories();
}

const nameInput = z.object({ name: z.string().trim().min(1, "Name is required").max(60) });

export async function createCategory(input: unknown) {
  return adminAction(async () => {
    const values = nameInput.parse(input);
    const maxRow = await Category.findOne({}).sort({ sortOrder: -1 }).select("sortOrder").lean();
    const nextOrder = (maxRow?.sortOrder ?? 0) + 1;
    try {
      await Category.create({ name: values.name, sortOrder: nextOrder });
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new UserFacingError("That category already exists");
      throw error;
    }
    revalidateSite();
    return undefined;
  }, "Could not add category");
}

export async function updateCategory(input: unknown) {
  return adminAction(async () => {
    const values = z
      .object({ id: objectIdSchema, name: z.string().trim().min(1, "Name is required").max(60) })
      .parse(input);
    const existing = await Category.findById(values.id).select("name").lean();
    try {
      await Category.updateOne({ _id: values.id }, { $set: { name: values.name } });
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new UserFacingError("That category already exists");
      throw error;
    }
    // Keep products in sync when a category is renamed.
    if (existing && existing.name !== values.name) {
      await Product.updateMany({ category: existing.name }, { $set: { category: values.name } });
    }
    revalidateSite();
    return undefined;
  }, "Could not update");
}

export async function deleteCategory(input: unknown) {
  return adminAction(async () => {
    const { id } = idInput.parse(input);
    await Category.deleteOne({ _id: id });
    // Mirror the Supabase FK (ON DELETE SET NULL) for subcategories.
    await Category.updateMany({ parent: id }, { $set: { parent: null } });
    revalidateSite();
    return undefined;
  }, "Could not delete category");
}

export async function reorderCategories(input: unknown) {
  return adminAction(async () => {
    const { orderedIds } = z
      .object({ orderedIds: z.array(objectIdSchema).max(100) })
      .parse(input);
    if (orderedIds.length > 0) {
      await Category.bulkWrite(
        orderedIds.map((id, i) => ({
          updateOne: { filter: { _id: id }, update: { $set: { sortOrder: i + 1 } } },
        })),
      );
    }
    revalidateSite();
    return undefined;
  }, "Could not reorder");
}
