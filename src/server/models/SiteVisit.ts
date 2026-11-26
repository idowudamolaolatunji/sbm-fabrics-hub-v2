import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// One row per visitor per Lagos day: a site visit when `product` is null, a product page
// view otherwise. The unique index makes each visitor count once a day per page kind.
const SiteVisitSchema = new Schema(
  {
    visitor: { type: String, required: true, maxlength: 64 },
    day: { type: String, required: true }, // YYYY-MM-DD, Lagos time
    product: { type: Schema.Types.ObjectId, ref: "Product", default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

SiteVisitSchema.index({ visitor: 1, day: 1, product: 1 }, { unique: true });
SiteVisitSchema.index({ product: 1, day: 1 });
SiteVisitSchema.index({ day: 1 });

export type SiteVisitDoc = InferSchemaType<typeof SiteVisitSchema>;

export const SiteVisit: Model<SiteVisitDoc> =
  (models.SiteVisit as Model<SiteVisitDoc>) || model<SiteVisitDoc>("SiteVisit", SiteVisitSchema);
