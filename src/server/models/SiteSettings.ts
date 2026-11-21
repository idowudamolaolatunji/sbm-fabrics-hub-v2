import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

// Single-document collection: `singleton: true` is unique, so there can only be one.
const SiteSettingsSchema = new Schema(
  {
    singleton: { type: Boolean, required: true, default: true, unique: true },
    bannerHeadline: { type: String, default: "" },
    bannerSubheading: { type: String, default: "" },
    bannerPromo: { type: String, default: "" },
    whatsappNumber: { type: String, default: "" },
    contactEmail: { type: String, default: "" },
    businessAddress: { type: String, default: "" },
    legacyId: { type: String, default: null, index: { unique: true, sparse: true } },
  },
  { timestamps: true, collection: "sitesettings" },
);

export type SiteSettingsDoc = InferSchemaType<typeof SiteSettingsSchema>;

export const SiteSettings: Model<SiteSettingsDoc> =
  (models.SiteSettings as Model<SiteSettingsDoc>) ||
  model<SiteSettingsDoc>("SiteSettings", SiteSettingsSchema);
