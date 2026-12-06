"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { connectDB } from "@/server/db";
import { Product } from "@/server/models/Product";
import { Order } from "@/server/models/Order";
import { DeliveryRate } from "@/server/models/DeliveryRate";
import { initializeTransaction } from "@/server/paystack";
import { bestDiscount, getLivePromotions } from "@/server/promotions";
import { legacyDiscount } from "@/lib/promotions";
import { discountedPrice, lineTotal, quantityLabel } from "@/lib/price";
import { SITE_URL } from "@/lib/site-url";
import type { ActionResult } from "@/lib/action-result";

const checkoutInput = z.object({
  customer: z.object({
    name: z.string().trim().min(2, "Please enter your full name").max(100),
    email: z.string().trim().email("Please enter a valid email address").max(200),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[\d\s()-]{7,20}$/, "Please enter a valid phone number"),
    address: z.string().trim().min(8, "Please enter your delivery address").max(500),
    note: z.string().trim().max(1000).optional().default(""),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().regex(/^[a-f0-9]{24}$/i),
        quantity: z.number().int().min(1).max(999),
      }),
    )
    .min(1, "Your cart is empty")
    .max(50),
  deliveryRateId: z.string().regex(/^[a-f0-9]{24}$/i).nullable().optional(),
});

export type CheckoutInput = z.input<typeof checkoutInput>;
export type CheckoutResult = ActionResult<{ authorizationUrl: string }>;

// Paystack sends the customer's browser back here. In development that's
// wherever the site is running; in production it's always the real domain.
async function callbackOrigin(): Promise<string> {
  if (process.env.NODE_ENV !== "production") {
    const origin = (await headers()).get("origin");
    if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return origin;
  }
  return SITE_URL;
}

export async function startCheckout(input: unknown): Promise<CheckoutResult & { unavailable?: string[] }> {
  const parsed = checkoutInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid details" };
  const { customer, items, deliveryRateId } = parsed.data;

  try {
    await connectDB();

    // Merge duplicate lines, then price everything from the database — never from the cart.
    const quantities = new Map<string, number>();
    for (const item of items) quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);

    const products = await Product.find({
      _id: { $in: [...quantities.keys()] },
      isVisible: true,
      availability: { $ne: "out_of_stock" },
      price: { $gt: 0 },
    }).lean();

    const unavailable = [...quantities.keys()].filter((id) => !products.some((p) => String(p._id) === id));
    if (unavailable.length) {
      return {
        ok: false,
        error: "Some items in your cart are no longer available. We've removed them; please review your cart.",
        unavailable,
      };
    }

    const belowMinimum = products.find((p) => quantities.get(String(p._id))! < (p.minimumOrderQuantity ?? 1));
    if (belowMinimum) {
      return {
        ok: false,
        error: `The minimum order for ${belowMinimum.name} is ${quantityLabel(belowMinimum.minimumOrderQuantity ?? 1, belowMinimum.priceUnit ?? null)}.`,
      };
    }

    // Products with a minimum order are sold only in multiples of it (min 5 → 5, 10, 15…).
    const offMultiple = products.find((p) => quantities.get(String(p._id))! % (p.minimumOrderQuantity ?? 1) !== 0);
    if (offMultiple) {
      return {
        ok: false,
        error: `${offMultiple.name} is sold in multiples of ${quantityLabel(offMultiple.minimumOrderQuantity ?? 1, offMultiple.priceUnit ?? null)}. Please adjust the quantity.`,
      };
    }

    const overStock =products.find((p) => p.stock != null && quantities.get(String(p._id))! > p.stock);
    if (overStock) {
      return {
        ok: false,
        error: `Only ${quantityLabel(overStock.stock!, overStock.priceUnit ?? null)} of ${overStock.name} ${overStock.stock === 1 ? "is" : "are"} left. Please lower the quantity.`,
      };
    }

    // A delivery rate is required whenever the shop has set any up.
    const rates = await DeliveryRate.find({ isVisible: true }).select("title fee").lean();
    const rate = rates.find((r) => String(r._id) === deliveryRateId);
    if (rates.length && !rate) return { ok: false, error: "Please choose a delivery option" };
    const delivery = rate ? { title: rate.title, fee: Math.round(rate.fee ?? 0) } : null;

    // Discounts live right now (switched on and within their dates); best one per product.
    const promotions = await getLivePromotions();
    const lines = products.map((p) => {
      const quantity = Math.min(999, quantities.get(String(p._id))!);
      const discount = bestDiscount(
        { id: String(p._id), category: p.category, price: p.price ?? null },
        legacyDiscount(p.discountPercent),
        promotions,
      );
      const unitPrice = discountedPrice(p.price!, discount);
      return {
        product: p._id,
        name: p.name,
        imageUrl: p.imageUrl ?? null,
        unit: p.priceUnit ?? null,
        unitPrice,
        quantity,
        lineTotal: lineTotal(unitPrice, quantity),
      };
    });
    const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
    if (subtotal < 100) return { ok: false, error: "Order total is too small to pay online" };

    const reference = `SBM-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString("hex").toUpperCase()}`;
    const order = await Order.create({
      reference,
      items: lines,
      subtotal,
      delivery,
      amountKobo: (subtotal + (delivery?.fee ?? 0)) * 100,
      currency: "NGN",
      customer,
    });

    try {
      const { authorizationUrl } = await initializeTransaction({
        email: customer.email,
        amountKobo: order.amountKobo,
        reference,
        callbackUrl: `${await callbackOrigin()}/checkout/complete`,
        metadata: { orderId: String(order._id), customerName: customer.name, phone: customer.phone },
      });
      return { ok: true, data: { authorizationUrl } };
    } catch (error) {
      await Order.updateOne({ _id: order._id }, { $set: { status: "failed" } });
      throw error;
    }
  } catch (error) {
    console.error("[checkout] could not start payment", error);
    return { ok: false, error: "We couldn't start the payment. Please try again in a moment." };
  }
}
