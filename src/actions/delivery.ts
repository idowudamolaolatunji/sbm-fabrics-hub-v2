"use server";

import { z } from "zod";
import { connectDB } from "@/server/db";
import { DeliveryRate } from "@/server/models/DeliveryRate";
import { toDeliveryRate } from "@/server/mappers";
import { adminAction, idInput, objectIdSchema, revalidateSite } from "@/server/admin-action";
import type { DeliveryRate as DeliveryRateDto } from "@/lib/types";

/** Public: the delivery options shown at checkout, in the admin's order. */
export async function getDeliveryRates(): Promise<{ rates: DeliveryRateDto[] }> {
  await connectDB();
  const rows = await DeliveryRate.find({ isVisible: true }).sort({ sortOrder: 1, createdAt: 1 }).lean();
  return { rates: rows.map(toDeliveryRate) };
}

export async function getAdminDeliveryRates() {
  return adminAction(async () => {
    const rows = await DeliveryRate.find({}).sort({ sortOrder: 1, createdAt: 1 }).lean();
    return { rates: rows.map(toDeliveryRate) };
  }, "Could not load delivery rates");
}

const rateInput = z.object({
  title: z.string().trim().min(1, "Title is required").max(100),
  fee: z.number({ invalid_type_error: "Enter a delivery fee" }).int().min(0, "Fee can't be negative").max(10_000_000),
  isVisible: z.boolean().optional().default(true),
});

export async function createDeliveryRate(input: unknown) {
  return adminAction(async () => {
    const values = rateInput.parse(input);
    const last = await DeliveryRate.findOne({}).sort({ sortOrder: -1 }).select("sortOrder").lean();
    await DeliveryRate.create({ ...values, sortOrder: (last?.sortOrder ?? 0) + 1 });
    revalidateSite();
    return undefined;
  }, "Could not save delivery rate");
}

export async function updateDeliveryRate(input: unknown) {
  return adminAction(async () => {
    const { id, ...values } = rateInput.extend({ id: objectIdSchema }).parse(input);
    await DeliveryRate.updateOne({ _id: id }, { $set: values });
    revalidateSite();
    return undefined;
  }, "Could not update delivery rate");
}

export async function deleteDeliveryRate(input: unknown) {
  return adminAction(async () => {
    const { id } = idInput.parse(input);
    await DeliveryRate.deleteOne({ _id: id });
    revalidateSite();
    return undefined;
  }, "Could not delete delivery rate");
}
