import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const AVAILABILITY_VALUES = ["in_stock", "out_of_stock"] as const;

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    // Category *name* (matches Category.name). Renaming a category re-syncs this.
    category: { type: String, required: true, trim: true, maxlength: 60 },
    // What checkout charges, all set in the admin: naira for one unit, the unit
    // ("yard", "set"…; null = per item) and the fewest units that can be ordered.
    price: { type: Number, default: null, min: 0 },
    priceUnit: { type: String, default: null, trim: true, maxlength: 30 },
    minimumOrderQuantity: { type: Number, default: 1, min: 1 },
    // Units left (yards, sets…); null = not tracked. Paid orders take from it, and at 0
    // the product turns out of stock by itself (see src/server/stock.ts).
    stock: { type: Number, default: null, min: 0 },
    description: { type: String, default: "" },
    // Public Cloudinary secure_url of the main photo (or null when no photo yet).
    // Always images[0] when images is set; cards, orders and SEO read this one.
    imageUrl: { type: String, default: null },
    // Every photo in order (up to MAX_PRODUCT_IMAGES), the main one first. Older
    // products only have imageUrl (see toPublicProduct).
    images: { type: [String], default: undefined },
    inStock: { type: Boolean, required: true, default: true },
    availability: { type: String, enum: AVAILABILITY_VALUES, required: true, default: "in_stock" },
    isFeatured: { type: Boolean, required: true, default: false },
    isVisible: { type: Boolean, required: true, default: true },
    sortOrder: { type: Number, required: true, default: 0 },
    discountPercent: { type: Number, default: null, min: 1, max: 99 },
    // No default: a sparse unique index still counts null, so new products must leave it out.
    legacyId: { type: String, index: { unique: true, sparse: true } },
    // Original Supabase storage path — kept for traceability of migrated photos.
    legacyImagePath: { type: String, default: null },
  },
  { timestamps: true },
);

ProductSchema.index({ isVisible: 1, sortOrder: 1, createdAt: 1 });
ProductSchema.index({ category: 1 });

export type ProductDoc = InferSchemaType<typeof ProductSchema>;

export const Product: Model<ProductDoc> =
  (models.Product as Model<ProductDoc>) || model<ProductDoc>("Product", ProductSchema);
