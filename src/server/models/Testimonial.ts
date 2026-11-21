import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const TestimonialSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, default: "" },
    quote: { type: String, required: true, maxlength: 600 },
    rating: { type: Number, required: true, default: 5, min: 1, max: 5 },
    sortOrder: { type: Number, required: true, default: 0 },
    isPublished: { type: Boolean, required: true, default: true },
    legacyId: { type: String, default: null, index: { unique: true, sparse: true } },
  },
  { timestamps: true },
);

export type TestimonialDoc = InferSchemaType<typeof TestimonialSchema>;

export const Testimonial: Model<TestimonialDoc> =
  (models.Testimonial as Model<TestimonialDoc>) ||
  model<TestimonialDoc>("Testimonial", TestimonialSchema);
