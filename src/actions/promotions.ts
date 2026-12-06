"use server";

import { z } from "zod";
import { Promotion } from "@/server/models/Promotion";
import { toAdminPromotion } from "@/server/mappers";
import { adminAction, idInput, objectIdSchema, revalidateSite } from "@/server/admin-action";

export async function getAdminPromotions() {
  return adminAction(async () => {
    const rows = await Promotion.find({}).sort({ createdAt: -1 }).lean();
    return { promotions: rows.map(toAdminPromotion) };
  }, "Could not load discounts");
}

const promotionInput = z
  .object({
    name: z.string().trim().min(2, "Please give the discount a name").max(80),
    type: z.enum(["percent", "fixed"]),
    value: z.number({ invalid_type_error: "Enter the discount amount" }).int("Use a whole number").min(1, "Enter the discount amount").max(10_000_000),
    scope: z.enum(["all", "categories", "products"]),
    categories: z.array(z.string().trim().min(1).max(60)).max(100).default([]),
    productIds: z.array(objectIdSchema).max(500).default([]),
    startsAt: z.string().datetime().nullable().default(null),
    endsAt: z.string().datetime().nullable().default(null),
    isActive: z.boolean().default(true),
  })
  .superRefine((v, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, message });
    if (v.type === "percent" && v.value > 99) issue("A percentage discount must be between 1 and 99");
    if (v.scope === "categories" && v.categories.length === 0) issue("Choose at least one category");
    if (v.scope === "products" && v.productIds.length === 0) issue("Choose at least one product");
    if (v.startsAt && v.endsAt && new Date(v.endsAt) <= new Date(v.startsAt)) issue("The end date must be after the start date");
  });

function toFields(v: z.infer<typeof promotionInput>) {
  return {
    name: v.name,
    type: v.type,
    value: v.value,
    scope: v.scope,
    // Only keep the list the scope uses, so switching scope never leaves stale targets behind.
    categories: v.scope === "categories" ? [...new Set(v.categories)] : [],
    products: v.scope === "products" ? [...new Set(v.productIds)] : [],
    startsAt: v.startsAt ? new Date(v.startsAt) : null,
    endsAt: v.endsAt ? new Date(v.endsAt) : null,
    isActive: v.isActive,
  };
}

export async function createPromotion(input: unknown) {
  return adminAction(async () => {
    await Promotion.create(toFields(promotionInput.parse(input)));
    revalidateSite();
    return undefined;
  }, "Could not save discount");
}

export async function updatePromotion(input: unknown) {
  return adminAction(async () => {
    const { id, ...rest } = z.object({ id: objectIdSchema }).passthrough().parse(input);
    await Promotion.updateOne({ _id: id }, { $set: toFields(promotionInput.parse(rest)) });
    revalidateSite();
    return undefined;
  }, "Could not update discount");
}

export async function setPromotionActive(input: unknown) {
  return adminAction(async () => {
    const { id, isActive } = z.object({ id: objectIdSchema, isActive: z.boolean() }).parse(input);
    await Promotion.updateOne({ _id: id }, { $set: { isActive } });
    revalidateSite();
    return undefined;
  }, "Could not update discount");
}

export async function deletePromotion(input: unknown) {
  return adminAction(async () => {
    const { id } = idInput.parse(input);
    await Promotion.deleteOne({ _id: id });
    revalidateSite();
    return undefined;
  }, "Could not delete discount");
}
