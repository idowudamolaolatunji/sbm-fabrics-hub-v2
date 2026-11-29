"use server";

import { z } from "zod";
import type { FilterQuery } from "mongoose";
import { FULFILLMENT_STATUSES, Order, type OrderDoc } from "@/server/models/Order";
import { toAdminOrder } from "@/server/mappers";
import { UserFacingError, adminAction, objectIdSchema } from "@/server/admin-action";

const listInput = z.object({
  fulfillment: z.enum(["all", ...FULFILLMENT_STATUSES]).default("all"),
  search: z.string().trim().max(100).default(""),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Admin: one page of paid orders, newest first, optionally one fulfilment status. Unpaid and
 * failed checkouts stay in the database but never show here. `search` matches the reference,
 * customer name, email, phone (ignoring spaces and dashes) or a product in the order.
 */
export async function getAdminOrders(input: unknown) {
  return adminAction(async () => {
    const { fulfillment, search, page, pageSize } = listInput.parse(input ?? {});

    const filter: FilterQuery<OrderDoc> = { status: "paid" };
    // Paid orders from before fulfilment existed have no field yet; they count as pending.
    if (fulfillment === "pending") filter.fulfillment = { $in: ["pending", null] };
    else if (fulfillment !== "all") filter.fulfillment = fulfillment;
    if (search) {
      const text = new RegExp(escapeRegExp(search), "i");
      const or: FilterQuery<OrderDoc>[] = [
        { reference: text },
        { "customer.name": text },
        { "customer.email": text },
        { "items.name": text },
      ];
      // "0803 123 4567", "08031234567" and "+234 803..." should all find the same customer.
      const digits = search.replace(/\D/g, "");
      if (digits.length >= 3) or.push({ "customer.phone": new RegExp(digits.split("").join("\\D*")) });
      filter.$or = or;
    }

    const total = await Order.countDocuments(filter);
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(page, pages);
    const rows = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((current - 1) * pageSize)
      .limit(pageSize)
      .lean();
    return { orders: rows.map(toAdminOrder), total, page: current, pages, pageSize };
  }, "Could not load orders");
}

/** Admin: mark a paid order pending, fulfilled or returned. */
export async function updateOrderFulfillment(input: unknown) {
  return adminAction(async () => {
    const { id, fulfillment } = z
      .object({ id: objectIdSchema, fulfillment: z.enum(FULFILLMENT_STATUSES) })
      .parse(input);
    const result = await Order.updateOne({ _id: id, status: "paid" }, { $set: { fulfillment } });
    if (!result.matchedCount) throw new UserFacingError("Order not found");
    return undefined;
  }, "Could not update order");
}
