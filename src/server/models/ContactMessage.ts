import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const ENQUIRY_STATUS_VALUES = ["new", "replied", "closed"] as const;

const ContactMessageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, maxlength: 255 },
    message: { type: String, required: true, maxlength: 1000 },
    status: { type: String, enum: ENQUIRY_STATUS_VALUES, required: true, default: "new" },
    adminNotes: { type: String, default: "" },
    legacyId: { type: String, default: null, index: { unique: true, sparse: true } },
  },
  { timestamps: true },
);

export type ContactMessageDoc = InferSchemaType<typeof ContactMessageSchema>;

export const ContactMessage: Model<ContactMessageDoc> =
  (models.ContactMessage as Model<ContactMessageDoc>) ||
  model<ContactMessageDoc>("ContactMessage", ContactMessageSchema);
