import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const CIRCLE_SOURCE_VALUES = ["popup", "inline"] as const;

const CircleSubscriberSchema = new Schema(
  {
    contact: { type: String, required: true, trim: true, maxlength: 160 },
    source: { type: String, enum: CIRCLE_SOURCE_VALUES, required: true, default: "popup" },
    legacyId: { type: String, default: null, index: { unique: true, sparse: true } },
  },
  { timestamps: true },
);

export type CircleSubscriberDoc = InferSchemaType<typeof CircleSubscriberSchema>;

export const CircleSubscriber: Model<CircleSubscriberDoc> =
  (models.CircleSubscriber as Model<CircleSubscriberDoc>) ||
  model<CircleSubscriberDoc>("CircleSubscriber", CircleSubscriberSchema);
