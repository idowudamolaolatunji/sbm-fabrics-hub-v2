"use server";

import { z } from "zod";
import { Order } from "@/server/models/Order";
import { toAdminOrder } from "@/server/mappers";
import { adminAction } from "@/server/admin-action";

const listInput = z.object({ status: z.enum(["all", "paid", "pending", "failed"]).default("all") });

/** Admin: orders newest first, optionally one status. Capped so a busy shop can't load thousands at once. */
export async function getAdminOrders(input: unknown) {
  return adminAction(async () => {
    const { status } = listInput.parse(input ?? {});
    const rows = await Order.find(status === "all" ? {} : { status })
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();
    return { orders: rows.map(toAdminOrder) };
  }, "Could not load orders");
}
