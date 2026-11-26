"use server";

import { z } from "zod";
import type { FilterQuery } from "mongoose";
import { Order, type OrderDoc } from "@/server/models/Order";
import { toAdminOrder } from "@/server/mappers";
import { adminAction } from "@/server/admin-action";

const listInput = z.object({
  status: z.enum(["all", "paid", "pending", "failed"]).default("all"),
  search: z.string().trim().max(100).default(""),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Admin: one page of orders, newest first, optionally one status. `search` matches the
 * reference, customer name, email, phone (ignoring spaces and dashes) or a product in the order.
 */
export async function getAdminOrders(input: unknown) {
  return adminAction(async () => {
    const { status, search, page, pageSize } = listInput.parse(input ?? {});

    const filter: FilterQuery<OrderDoc> = status === "all" ? {} : { status };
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
