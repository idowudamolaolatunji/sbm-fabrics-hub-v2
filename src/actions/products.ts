"use server";

import { z } from "zod";
import { connectDB } from "@/server/db";
import { Product, AVAILABILITY_VALUES } from "@/server/models/Product";
import { ContactMessage } from "@/server/models/ContactMessage";
import { SiteSettings } from "@/server/models/SiteSettings";
import { toContactMessage, toPublicProduct } from "@/server/mappers";
import * as data from "@/server/data/products";
import {
  UserFacingError,
  adminAction,
  idInput,
  objectIdSchema,
  revalidateSite,
} from "@/server/admin-action";
import { applyDiscountToPriceText } from "@/lib/site";
import { parsePriceText } from "@/lib/price";
import type { ActionResult } from "@/lib/action-result";

/* ------------------------------- Public reads ------------------------------ */
// Thin wrappers so client components can (re)fetch via TanStack Query.

export async function getPublicProducts() {
  return data.getPublicProducts();
}

export async function getFeaturedProducts() {
  return data.getFeaturedProducts();
}

export async function getProductById(id: string) {
  return data.getProductById(String(id));
}

export async function getRecommendedProducts(id: string) {
  return data.getRecommendedProducts(String(id));
}

export async function getCategoryShowcase() {
  return data.getCategoryShowcase();
}

/* ------------------------------ Contact form ------------------------------- */

const contactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(255),
  message: z.string().trim().min(1, "Please enter a message").max(1000),
});

export async function submitContactMessage(input: unknown): Promise<ActionResult<undefined>> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const values = parsed.data;

  let settings: { contactEmail?: string | null; whatsappNumber?: string | null } | null = null;
  try {
    await connectDB();
    await ContactMessage.create({ name: values.name, email: values.email, message: values.message });
    settings = await SiteSettings.findOne({ singleton: true })
      .select("contactEmail whatsappNumber")
      .lean();
  } catch (error) {
    console.error("[contact] failed to store message", (error as Error).message);
    return { ok: false, error: "Could not send your message. Please try again." };
  }

  // Best-effort email notifications — never block the user on email delivery.
  try {
    const { sendBrandedEmail, contactInternalEmail, contactConfirmationEmail, EMAIL_CONFIG } =
      await import("@/server/email");

    const ownerInbox = settings?.contactEmail || EMAIL_CONFIG.ownerInbox;
    const ctx = {
      whatsappNumber: settings?.whatsappNumber || EMAIL_CONFIG.whatsappNumber,
      instagramHandle: EMAIL_CONFIG.instagramHandle,
      instagramUrl: EMAIL_CONFIG.instagramUrl,
    };

    const internal = contactInternalEmail(values, ctx);
    const confirm = contactConfirmationEmail({ name: values.name }, ctx);

    await Promise.allSettled([
      sendBrandedEmail({ to: ownerInbox, replyTo: values.email, template: "contact-internal", ...internal }),
      sendBrandedEmail({ to: values.email, template: "contact-confirmation", ...confirm }),
    ]);
  } catch {
    // Email is best-effort; the enquiry is already stored.
  }

  return { ok: true, data: undefined };
}

/* --------------------------------- Admin ----------------------------------- */

const productInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(150),
  category: z.string().trim().min(1, "Category is required").max(60),
  priceText: z
    .string()
    .trim()
    .min(1, "Price is required")
    .max(60)
    .refine((text) => parsePriceText(text) !== null, "Price needs an amount, e.g. ₦8,500 / yard"),
  description: z.string().trim().max(600).optional().default(""),
  imageUrl: z.string().trim().max(600).nullable().optional(),
  availability: z.enum(AVAILABILITY_VALUES).optional().default("in_stock"),
  isFeatured: z.boolean().optional().default(false),
  isVisible: z.boolean().optional().default(true),
  discountPercent: z.number().int().min(1).max(99).nullable().optional(),
});

const updateInput = productInput.extend({ id: objectIdSchema });

export async function getAdminProducts() {
  return adminAction(async () => {
    const rows = await Product.find({}).sort({ sortOrder: 1, createdAt: 1 }).lean();
    return { products: rows.map(toPublicProduct) };
  }, "Could not load products");
}

export async function createProduct(input: unknown) {
  return adminAction(async () => {
    const values = productInput.parse(input);
    const discount = values.discountPercent ?? null;
    const salePrice = discount ? applyDiscountToPriceText(values.priceText, discount) : null;
    await Product.create({
      name: values.name,
      category: values.category,
      priceText: values.priceText,
      description: values.description ?? "",
      imageUrl: values.imageUrl ?? null,
      availability: values.availability,
      inStock: values.availability !== "out_of_stock",
      isFeatured: values.isFeatured,
      isVisible: values.isVisible,
      discountPercent: salePrice ? discount : null,
      salePriceText: salePrice,
    });
    revalidateSite();
    return undefined;
  }, "Could not save product");
}

export async function updateProduct(input: unknown) {
  return adminAction(async () => {
    const values = updateInput.parse(input);
    // Read prior state so we only alert on a real transition to out-of-stock.
    const prior = await Product.findById(values.id).select("availability discountPercent").lean();
    if (!prior) throw new UserFacingError("Product not found");

    // The edit dialog / quick toggles don't send `discountPercent`; keep any
    // running promotion (re-priced against the possibly-new price) unless the
    // caller explicitly sends null to clear it.
    const discount =
      values.discountPercent === undefined ? (prior.discountPercent ?? null) : values.discountPercent;
    const salePrice = discount ? applyDiscountToPriceText(values.priceText, discount) : null;

    await Product.updateOne(
      { _id: values.id },
      {
        $set: {
          name: values.name,
          category: values.category,
          priceText: values.priceText,
          description: values.description ?? "",
          imageUrl: values.imageUrl ?? null,
          availability: values.availability,
          inStock: values.availability !== "out_of_stock",
          isFeatured: values.isFeatured,
          isVisible: values.isVisible,
          discountPercent: salePrice ? discount : null,
          salePriceText: salePrice,
        },
      },
    );
    revalidateSite();

    // Lightweight activity-log email when a product is newly marked out of stock.
    if (values.availability === "out_of_stock" && prior.availability !== "out_of_stock") {
      try {
        const { sendBrandedEmail, stockAlertEmail, EMAIL_CONFIG } = await import("@/server/email");
        const settings = await SiteSettings.findOne({ singleton: true })
          .select("contactEmail whatsappNumber")
          .lean();
        const ctx = {
          whatsappNumber: settings?.whatsappNumber || EMAIL_CONFIG.whatsappNumber,
          instagramHandle: EMAIL_CONFIG.instagramHandle,
          instagramUrl: EMAIL_CONFIG.instagramUrl,
        };
        const mail = stockAlertEmail({ productName: values.name, status: "Out of stock" }, ctx);
        await sendBrandedEmail({
          to: settings?.contactEmail || EMAIL_CONFIG.ownerInbox,
          template: "stock-alert",
          ...mail,
        });
      } catch {
        // Best-effort; the stock change is already saved.
      }
    }
    return undefined;
  }, "Could not update product");
}

export async function deleteProduct(input: unknown) {
  return adminAction(async () => {
    const { id } = idInput.parse(input);
    await Product.deleteOne({ _id: id });
    revalidateSite();
    return undefined;
  }, "Could not delete product");
}

export async function getContactMessages() {
  return adminAction(async () => {
    const rows = await ContactMessage.find({}).sort({ createdAt: -1 }).lean();
    return { messages: rows.map(toContactMessage) };
  }, "Could not load enquiries");
}

export async function deleteContactMessage(input: unknown) {
  return adminAction(async () => {
    const { id } = idInput.parse(input);
    await ContactMessage.deleteOne({ _id: id });
    return undefined;
  }, "Could not remove enquiry");
}

/* ----------------------- Enquiry status & private notes -------------------- */

export async function updateEnquiryStatus(input: unknown) {
  return adminAction(async () => {
    const values = z
      .object({ id: objectIdSchema, status: z.enum(["new", "replied", "closed"]) })
      .parse(input);
    await ContactMessage.updateOne({ _id: values.id }, { $set: { status: values.status } });
    return undefined;
  }, "Could not update status");
}

export async function updateEnquiryNotes(input: unknown) {
  return adminAction(async () => {
    const values = z.object({ id: objectIdSchema, notes: z.string().max(2000) }).parse(input);
    await ContactMessage.updateOne({ _id: values.id }, { $set: { adminNotes: values.notes } });
    return undefined;
  }, "Could not save notes");
}

/* ----------------------------- Bulk price update --------------------------- */

// Rewrite the first numeric value in a free-text price (e.g. "₦8,500 / yard").
function applyPriceChange(priceText: string, mode: "percent" | "fixed", value: number): string | null {
  const match = priceText.match(/[\d][\d,]*(\.\d+)?/);
  if (!match) return null;
  const raw = match[0];
  const current = Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(current)) return null;
  let next = mode === "percent" ? current * (1 + value / 100) : current + value;
  next = Math.max(0, Math.round(next));
  // Preserve thousands grouping for readability.
  const formatted = next.toLocaleString("en-US");
  return priceText.slice(0, match.index) + formatted + priceText.slice(match.index! + raw.length);
}

const categoryFilter = (category: string) => (category !== "All" ? { category } : {});

export async function bulkUpdatePrices(input: unknown) {
  return adminAction(async () => {
    const values = z
      .object({
        category: z.string().max(60), // "All" applies to every product
        mode: z.enum(["percent", "fixed"]),
        value: z.number().finite(),
      })
      .parse(input);

    const rows = await Product.find(categoryFilter(values.category))
      .select("priceText discountPercent")
      .lean();

    let updated = 0;
    let skipped = 0;
    for (const row of rows) {
      const next = applyPriceChange(row.priceText, values.mode, values.value);
      if (!next || next === row.priceText) {
        skipped += 1;
        continue;
      }
      // Keep any running promotion's sale price in step with the new price.
      const sale = row.discountPercent ? applyDiscountToPriceText(next, row.discountPercent) : null;
      try {
        await Product.updateOne(
          { _id: row._id },
          {
            $set: row.discountPercent
              ? { priceText: next, salePriceText: sale, discountPercent: sale ? row.discountPercent : null }
              : { priceText: next },
          },
        );
        updated += 1;
      } catch {
        skipped += 1;
      }
    }
    revalidateSite();
    return { updated, skipped };
  }, "Could not update prices");
}

/* ------------------------- Promotional discounts -------------------------- */

export async function applyBulkDiscount(input: unknown) {
  return adminAction(async () => {
    const values = z
      .object({ category: z.string().max(60), percent: z.number().int().min(1).max(99) })
      .parse(input);
    const rows = await Product.find(categoryFilter(values.category)).select("priceText").lean();
    let updated = 0;
    let skipped = 0;
    for (const row of rows) {
      const sale = applyDiscountToPriceText(row.priceText, values.percent);
      if (!sale) {
        skipped += 1;
        continue;
      }
      try {
        await Product.updateOne(
          { _id: row._id },
          { $set: { discountPercent: values.percent, salePriceText: sale } },
        );
        updated += 1;
      } catch {
        skipped += 1;
      }
    }
    revalidateSite();
    return { updated, skipped };
  }, "Could not apply discount");
}

export async function clearDiscounts(input: unknown) {
  return adminAction(async () => {
    const values = z.object({ category: z.string().max(60) }).parse(input);
    await Product.updateMany(categoryFilter(values.category), {
      $set: { discountPercent: null, salePriceText: null },
    });
    revalidateSite();
    return undefined;
  }, "Could not clear discounts");
}
