import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const CategorySchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
    sortOrder: { type: Number, required: true, default: 0 },
    // Sub-collections (e.g. "Ankara Signature" under "Ankara"). Deleting a
    // parent sets its children's parent back to null (Supabase: ON DELETE SET NULL).
    parent: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    legacyId: { type: String, default: null, index: { unique: true, sparse: true } },
  },
  { timestamps: true },
);

CategorySchema.index({ sortOrder: 1, name: 1 });

export type CategoryDoc = InferSchemaType<typeof CategorySchema>;

export const Category: Model<CategoryDoc> =
  (models.Category as Model<CategoryDoc>) || model<CategoryDoc>("Category", CategorySchema);
