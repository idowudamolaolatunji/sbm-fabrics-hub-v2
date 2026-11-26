"use server";

import { headers } from "next/headers";
import { Types } from "mongoose";
import { z } from "zod";
import { connectDB } from "@/server/db";
import { Order } from "@/server/models/Order";
import { Product } from "@/server/models/Product";
import { SiteVisit } from "@/server/models/SiteVisit";
import { adminAction, isDuplicateKeyError, objectIdSchema } from "@/server/admin-action";
import { calendarDay, calendarDayStart } from "@/lib/dates";
import type {
  AdminAnalytics,
  CustomerStat,
  ProductSalesStat,
  ProductViewStat,
} from "@/lib/types";

const BOT_USER_AGENT = /bot|crawl|spider|slurp|preview|headless|phantom|puppeteer|playwright|selenium|lighthouse/i;
const TOP_N = 5;

/* ------------------------------ Public tracking ----------------------------- */

const visitInput = z.object({
  visitorId: z.string().regex(/^[A-Za-z0-9-]{8,64}$/),
  productId: objectIdSchema.optional(),
});

// A visitor who stayed 5 seconds on the site (or on a product page, when productId is set).
// Counts once per visitor per Lagos day; bots are dropped here as well as in the browser.
export async function recordVisit(input: unknown) {
  const parsed = visitInput.safeParse(input);
  if (!parsed.success) return { ok: false as const };

  const userAgent = (await headers()).get("user-agent") ?? "";
  if (!userAgent || BOT_USER_AGENT.test(userAgent)) return { ok: true as const };

  try {
    await connectDB();
    let product: Types.ObjectId | null = null;
    if (parsed.data.productId) {
      const exists = await Product.exists({ _id: parsed.data.productId, isVisible: true });
      if (!exists) return { ok: false as const };
      product = exists._id;
    }
    const visit = { visitor: parsed.data.visitorId, day: calendarDay(), product };
    await SiteVisit.updateOne(visit, { $setOnInsert: visit }, { upsert: true });
  } catch (error) {
    // Two tabs racing the same upsert: the other one already counted it.
    if (!isDuplicateKeyError(error)) console.error("[analytics] record visit failed", error);
  }
  return { ok: true as const };
}

/* ---------------------------------- Admin ----------------------------------- */

const analyticsInput = z.object({ range: z.enum(["7d", "30d", "all"]).default("30d") });
const RANGE_DAYS = { "7d": 7, "30d": 30 } as const;

type SalesRow = {
  _id: Types.ObjectId;
  unitsSold: number;
  revenue: number;
  orders: number;
  name: string;
  imageUrl: string | null;
  unit: string | null;
};

export async function getAdminAnalytics(input: unknown) {
  return adminAction(async (): Promise<AdminAnalytics> => {
    const { range } = analyticsInput.parse(input ?? {});
    // "Last 7 days" includes today, so it starts 6 days back.
    const sinceDay = range === "all" ? null : calendarDay(RANGE_DAYS[range] - 1);
    const paidMatch = { status: "paid", ...(sinceDay ? { paidAt: { $gte: calendarDayStart(sinceDay) } } : {}) };
    const dayMatch = sinceDay ? { day: { $gte: sinceDay } } : {};

    const [sales, customers, views, uniqueVisitors, visits, today, products] = await Promise.all([
      Order.aggregate<SalesRow>([
        { $match: paidMatch },
        { $sort: { paidAt: 1 } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            unitsSold: { $sum: "$items.quantity" },
            revenue: { $sum: "$items.lineTotal" },
            orders: { $sum: 1 },
            name: { $last: "$items.name" },
            imageUrl: { $last: "$items.imageUrl" },
            unit: { $last: "$items.unit" },
          },
        },
      ]),
      Order.aggregate<CustomerStat & { _id: string }>([
        { $match: paidMatch },
        { $sort: { paidAt: 1 } },
        {
          $group: {
            _id: { $toLower: "$customer.email" },
            name: { $last: "$customer.name" },
            phone: { $last: "$customer.phone" },
            orders: { $sum: 1 },
            spent: { $sum: "$subtotal" },
          },
        },
        { $sort: { spent: -1 } },
        { $limit: TOP_N },
      ]),
      SiteVisit.aggregate<{ _id: Types.ObjectId; views: number }>([
        { $match: { product: { $ne: null }, ...dayMatch } },
        { $group: { _id: "$product", views: { $sum: 1 } } },
        { $sort: { views: -1 } },
        { $limit: TOP_N * 3 }, // headroom for products deleted since
      ]),
      SiteVisit.aggregate<{ n: number }>([
        { $match: { product: null, ...dayMatch } },
        { $group: { _id: "$visitor" } },
        { $count: "n" },
      ]),
      SiteVisit.countDocuments({ product: null, ...dayMatch }),
      SiteVisit.countDocuments({ product: null, day: calendarDay() }),
      Product.find({}).select("name imageUrl priceUnit isVisible").lean(),
    ]);

    const productById = new Map(products.map((p) => [String(p._id), p]));
    const toSalesStat = (row: SalesRow): ProductSalesStat => {
      const p = productById.get(String(row._id));
      return {
        productId: String(row._id),
        name: p?.name ?? row.name,
        imageUrl: p?.imageUrl ?? row.imageUrl,
        unit: row.unit,
        unitsSold: row.unitsSold,
        revenue: row.revenue,
        orders: row.orders,
      };
    };

    const mostShopped = [...sales]
      .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
      .slice(0, TOP_N)
      .map(toSalesStat);

    // Every product on sale, including ones that never sold, fewest units first.
    const salesById = new Map(sales.map((s) => [String(s._id), s]));
    const leastShopped = products
      .filter((p) => p.isVisible)
      .map((p) =>
        toSalesStat(
          salesById.get(String(p._id)) ?? {
            _id: p._id, unitsSold: 0, revenue: 0, orders: 0, name: p.name, imageUrl: p.imageUrl ?? null, unit: p.priceUnit ?? null,
          },
        ),
      )
      .sort((a, b) => a.unitsSold - b.unitsSold || a.revenue - b.revenue || a.name.localeCompare(b.name))
      .slice(0, TOP_N);

    const popular: ProductViewStat[] = views
      .filter((v) => productById.has(String(v._id)))
      .slice(0, TOP_N)
      .map((v) => {
        const p = productById.get(String(v._id))!;
        return { productId: String(v._id), name: p.name, imageUrl: p.imageUrl ?? null, views: v.views };
      });

    return {
      visitors: { unique: uniqueVisitors[0]?.n ?? 0, visits, today },
      mostShopped,
      leastShopped,
      popular,
      topCustomers: customers.map(({ _id, ...c }) => ({ ...c, email: _id })),
    };
  }, "Could not load analytics");
}
