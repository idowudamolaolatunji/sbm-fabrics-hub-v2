import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const ADMIN_ROLE_VALUES = ["admin"] as const;
export type AdminRole = (typeof ADMIN_ROLE_VALUES)[number];

const AdminUserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // bcrypt hash — never store or log the plain password.
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ADMIN_ROLE_VALUES, required: true, default: "admin" },
  },
  { timestamps: true },
);

export type AdminUserDoc = InferSchemaType<typeof AdminUserSchema>;

export const AdminUser: Model<AdminUserDoc> =
  (models.AdminUser as Model<AdminUserDoc>) || model<AdminUserDoc>("AdminUser", AdminUserSchema);
