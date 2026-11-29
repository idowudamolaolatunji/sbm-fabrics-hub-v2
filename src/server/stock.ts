import "server-only";
import { Product } from "@/server/models/Product";
import { SiteSettings } from "@/server/models/SiteSettings";
import { quantityLabel } from "@/lib/price";
import { LOW_STOCK_AT, isSoldOut } from "@/lib/stock";

/**
 * Takes a paid order's quantities out of stock (only for products whose stock is tracked).
 * A product that can no longer fill its minimum order turns out of stock by itself, and the
 * admin is emailed when one runs low or sells out. Best-effort: never undoes the payment.
 */
export async function takeFromStock(items: { product: unknown; quantity: number }[]): Promise<void> {
  for (const item of items) {
    try {
      const before = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $ne: null } },
        [{ $set: { stock: { $max: [0, { $subtract: ["$stock", item.quantity] }] } } }],
        { new: false },
      ).lean();
      if (!before || before.stock == null) continue;

      const min = before.minimumOrderQuantity ?? 1;
      const after = Math.max(0, before.stock - item.quantity);
      const soldOut = isSoldOut(after, min);
      if (soldOut) {
        await Product.updateOne({ _id: before._id }, { $set: { availability: "out_of_stock", inStock: false } });
      }

      const wasSoldOut = isSoldOut(before.stock, min);
      const wasLow = before.stock <= LOW_STOCK_AT;
      if ((soldOut && !wasSoldOut) || (after <= LOW_STOCK_AT && !wasLow)) {
        await emailLowStock(before.name, quantityLabel(after, before.priceUnit ?? null), soldOut);
      }
    } catch (error) {
      console.error("[stock] could not update stock", error);
    }
  }
}

async function emailLowStock(productName: string, stockLabel: string, soldOut: boolean) {
  const { sendBrandedEmail, lowStockEmail, EMAIL_CONFIG } = await import("@/server/email");
  const settings = await SiteSettings.findOne({ singleton: true })
    .select("contactEmail whatsappNumber")
    .lean<{ contactEmail?: string | null; whatsappNumber?: string | null }>()
    .catch(() => null);
  const ctx = {
    whatsappNumber: settings?.whatsappNumber || EMAIL_CONFIG.whatsappNumber,
    instagramHandle: EMAIL_CONFIG.instagramHandle,
    instagramUrl: EMAIL_CONFIG.instagramUrl,
  };
  const mail = lowStockEmail({ productName, stockLabel, soldOut }, ctx);
  await sendBrandedEmail({ to: settings?.contactEmail || EMAIL_CONFIG.ownerInbox, template: "low-stock", ...mail });
}
