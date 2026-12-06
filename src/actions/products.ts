"use server";

import { z } from "zod";
import { connectDB } from "@/server/db";
import { Product, AVAILABILITY_VALUES } from "@/server/models/Product";
import { ContactMessage } from "@/server/models/ContactMessage";
import { Order } from "@/server/models/Order";
import { BlogPost } from "@/server/models/BlogPost";
import { destroyProductImages } from "@/server/cloudinary";
import { MAX_PRODUCT_IMAGES } from "@/lib/types";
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
import { isSoldOut } from "@/lib/stock";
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
  price: z
    .number({ invalid_type_error: "Price is required" })
    .positive("Price must be more than ₦0")
    .max(1_000_000_000),
  // "yard", "set"… blank means sold per item.
  priceUnit: z
    .string()
    .trim()
    .toLowerCase()
    .max(30)
    .nullable()
    .optional()
    .transform((u) => u || null),
  minimumOrderQuantity: z
    .number({ invalid_type_error: "Minimum order is required" })
    .int("Minimum order must be a whole number")
    .min(1, "Minimum order must be at least 1")
    .max(999),
  // Units in stock; null = not tracked.
  stock: z.number().int("Stock must be a whole number").min(0).max(1_000_000).nullable().optional().default(null),
  description: z.string().trim().max(600).optional().default(""),
  imageUrl: z.string().trim().max(600).nullable().optional(),
  // Every photo, main first. Left out by the list's quick toggles, which keep the photos.
  images: z
    .array(z.string().trim().url().max(600))
    .max(MAX_PRODUCT_IMAGES, `Up to ${MAX_PRODUCT_IMAGES} images per product`)
    .optional(),
  availability: z.enum(AVAILABILITY_VALUES).optional().default("in_stock"),
  isFeatured: z.boolean().optional().default(false),
  isVisible: z.boolean().optional().default(true),
  discountPercent: z.number().int().min(1).max(99).nullable().optional(),
});

const updateInput = productInput.extend({ id: objectIdSchema });

/** imageUrl and images as stored: the main photo is always the first image. */
function imageFields(values: z.infer<typeof productInput>) {
  if (values.images === undefined) return { imageUrl: values.imageUrl ?? null };
  const images = [...new Set(values.images)];
  return { imageUrl: images[0] ?? null, images };
}

/**
 * Deletes photos taken off a product from Cloudinary, unless something still
 * shows them: another product, a past order's snapshot or a blog post.
 */
async function destroyUnusedImages(urls: string[]) {
  if (urls.length === 0) return;
  const [products, orders, posts] = await Promise.all([
    Product.find({ $or: [{ imageUrl: { $in: urls } }, { images: { $in: urls } }] }).select("imageUrl images").lean(),
    Order.distinct("items.imageUrl", { "items.imageUrl": { $in: urls } }),
    BlogPost.distinct("featuredImageUrl", { featuredImageUrl: { $in: urls } }),
  ]);
  const inUse = new Set<string>([...orders, ...posts].map(String));
  for (const p of products) {
    if (p.imageUrl) inUse.add(p.imageUrl);
    for (const url of p.images ?? []) inUse.add(url);
  }
  await destroyProductImages(urls.filter((url) => !inUse.has(url)));
}

/** The price, unit, minimum and stock fields as stored; tracked stock that can't fill a minimum order forces out of stock. */
function pricingFields(values: z.infer<typeof productInput>) {
  const soldOut = values.stock != null && isSoldOut(values.stock, values.minimumOrderQuantity);
  const availability = soldOut ? "out_of_stock" : values.availability;
  return {
    price: values.price,
    priceUnit: values.priceUnit,
    minimumOrderQuantity: values.minimumOrderQuantity,
    stock: values.stock ?? null,
    availability,
    inStock: availability !== "out_of_stock",
  };
}

export async function getAdminProducts() {
  return adminAction(async () => {
    const rows = await Product.find({}).sort({ createdAt: -1, _id: -1 }).lean();
    return { products: rows.map(toPublicProduct) };
  }, "Could not load products");
}

export async function createProduct(input: unknown) {
  return adminAction(async () => {
    const values = productInput.parse(input);
    await Product.create({
      name: values.name,
      category: values.category,
      ...pricingFields(values),
      description: values.description ?? "",
      ...imageFields(values),
      isFeatured: values.isFeatured,
      isVisible: values.isVisible,
      discountPercent: values.discountPercent ?? null,
    });
    revalidateSite();
    return undefined;
  }, "Could not save product");
}

export async function updateProduct(input: unknown) {
  return adminAction(async () => {
    const values = updateInput.parse(input);
    const prior = await Product.findById(values.id).select("discountPercent imageUrl images").lean();
    if (!prior) throw new UserFacingError("Product not found");

    // The edit dialog / quick toggles don't send `discountPercent`; keep any
    // running promotion unless the caller explicitly sends null to clear it.
    const discount =
      values.discountPercent === undefined ? (prior.discountPercent ?? null) : values.discountPercent;
    const pricing = pricingFields(values);

    await Product.updateOne(
      { _id: values.id },
      {
        $set: {
          name: values.name,
          category: values.category,
          ...pricing,
          description: values.description ?? "",
          ...imageFields(values),
          isFeatured: values.isFeatured,
          isVisible: values.isVisible,
          discountPercent: discount,
        },
      },
    );
    // Photos removed in the form are deleted from Cloudinary too.
    if (values.images !== undefined) {
      const before = prior.images?.length ? prior.images : prior.imageUrl ? [prior.imageUrl] : [];
      await destroyUnusedImages(before.filter((url) => !values.images!.includes(url)));
    }
    // No email when the admin marks something out of stock themselves; only automatic
    // sell-outs after a paid order email the owner (src/server/stock.ts).
    revalidateSite();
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

// New whole-naira unit price, or null when the change would make it ₦0 or less.
function applyPriceChange(current: number, mode: "percent" | "fixed", value: number): number | null {
  const next = Math.round(mode === "percent" ? current * (1 + value / 100) : current + value);
  return next > 0 ? next : null;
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

    const rows = await Product.find(categoryFilter(values.category)).select("price").lean();

    let updated = 0;
    let skipped = 0;
    for (const row of rows) {
      const next = row.price ? applyPriceChange(row.price, values.mode, values.value) : null;
      if (!next || next === row.price) {
        skipped += 1;
        continue;
      }
      // Promotions are worked out from the current price, so they follow the new price by themselves.
      try {
        await Product.updateOne({ _id: row._id }, { $set: { price: next } });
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
// Discounts now live in Promotions (src/actions/promotions.ts). This only clears the
// older per-product "% off" left by the previous tool.

export async function clearDiscounts(input: unknown) {
  return adminAction(async () => {
    const values = z.object({ category: z.string().max(60) }).parse(input);
    await Product.updateMany(categoryFilter(values.category), {
      $set: { discountPercent: null },
    });
    revalidateSite();
    return undefined;
  }, "Could not clear discounts");
}
