import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { parsePriceText } from "../../lib/price";

export const AVAILABILITY_VALUES = ["in_stock", "out_of_stock", "made_to_order"] as const;

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    // Category *name* (matches Category.name). Renaming a category re-syncs this.
    category: { type: String, required: true, trim: true, maxlength: 60 },
    priceText: { type: String, required: true, trim: true, maxlength: 60 },
    // What checkout charges, parsed from priceText (see the hooks below):
    // naira for one unit, the unit, and the fewest units that can be ordered.
    price: { type: Number, default: null, min: 0 },
    priceUnit: { type: String, default: null },
    minimumOrderQuantity: { type: Number, default: 1, min: 1 },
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

// Keep price/priceUnit in step with priceText on every write that changes it
// (create, edit dialog, bulk price change).
function parsedPriceFields(priceText: string) {
  const parsed = parsePriceText(priceText);
  return {
    price: parsed?.price ?? null,
    priceUnit: parsed?.unit ?? null,
    minimumOrderQuantity: parsed?.minimumOrderQuantity ?? 1,
  };
}

ProductSchema.pre("save", function () {
  if (this.isModified("priceText")) Object.assign(this, parsedPriceFields(this.priceText));
});

ProductSchema.pre(["updateOne", "updateMany", "findOneAndUpdate"], function () {
  const update = this.getUpdate() as { $set?: Record<string, unknown> } | null;
  const priceText = update?.$set?.priceText;
  if (typeof priceText === "string") Object.assign(update!.$set!, parsedPriceFields(priceText));
});

ProductSchema.index({ isVisible: 1, sortOrder: 1, createdAt: 1 });
ProductSchema.index({ category: 1 });

export type ProductDoc = InferSchemaType<typeof ProductSchema>;

export const Product: Model<ProductDoc> =
  (models.Product as Model<ProductDoc>) || model<ProductDoc>("Product", ProductSchema);
