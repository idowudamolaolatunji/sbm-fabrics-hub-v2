import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const AVAILABILITY_VALUES = ["in_stock", "out_of_stock", "made_to_order"] as const;

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    // Category *name* (matches Category.name). Renaming a category re-syncs this.
    category: { type: String, required: true, trim: true, maxlength: 60 },
    priceText: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, default: "" },
    // Public Cloudinary secure_url (or null when no photo yet).
    imageUrl: { type: String, default: null },
    inStock: { type: Boolean, required: true, default: true },
    availability: { type: String, enum: AVAILABILITY_VALUES, required: true, default: "in_stock" },
    isFeatured: { type: Boolean, required: true, default: false },
    isVisible: { type: Boolean, required: true, default: true },
    sortOrder: { type: Number, required: true, default: 0 },
    discountPercent: { type: Number, default: null, min: 1, max: 99 },
    salePriceText: { type: String, default: null },
    legacyId: { type: String, default: null, index: { unique: true, sparse: true } },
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
