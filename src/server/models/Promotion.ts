import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const DISCOUNT_TYPE_VALUES = ["percent", "fixed"] as const;
export const PROMOTION_SCOPE_VALUES = ["all", "categories", "products"] as const;

// An automatic discount (admin → Promotions). Live while switched on and between its
// dates; prices and checkout work it out on every read (src/server/promotions.ts).
const PromotionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    type: { type: String, enum: DISCOUNT_TYPE_VALUES, required: true },
    // Percent (1–99), or whole naira off each unit.
    value: { type: Number, required: true, min: 1 },
    scope: { type: String, enum: PROMOTION_SCOPE_VALUES, required: true, default: "all" },
    categories: { type: [String], default: [] },
    products: { type: [Schema.Types.ObjectId], ref: "Product", default: [] },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true },
);

PromotionSchema.index({ isActive: 1, endsAt: 1 });

export type PromotionDoc = InferSchemaType<typeof PromotionSchema>;

export const Promotion: Model<PromotionDoc> =
  (models.Promotion as Model<PromotionDoc>) || model<PromotionDoc>("Promotion", PromotionSchema);
