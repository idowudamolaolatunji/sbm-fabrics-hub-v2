import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Delivery options the customer picks from at checkout; the fee is added to what they pay.
const DeliveryRateSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 }, // "Lagos Mainland"
    fee: { type: Number, required: true, default: 0, min: 0 }, // naira; 0 = free delivery
    isVisible: { type: Boolean, required: true, default: true }, // shown at checkout
    sortOrder: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

DeliveryRateSchema.index({ isVisible: 1, sortOrder: 1 });

export type DeliveryRateDoc = InferSchemaType<typeof DeliveryRateSchema>;

export const DeliveryRate: Model<DeliveryRateDoc> =
  (models.DeliveryRate as Model<DeliveryRateDoc>) || model<DeliveryRateDoc>("DeliveryRate", DeliveryRateSchema);
