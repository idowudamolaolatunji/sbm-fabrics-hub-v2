import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const ADMIN_ROLE_VALUES = ["admin"] as const;
export type AdminRole = (typeof ADMIN_ROLE_VALUES)[number];

const AdminUserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // bcrypt hash — never store or log the plain password.
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ADMIN_ROLE_VALUES, required: true, default: "admin" },
    // Forgot-password: SHA-256 of the emailed one-time token (never the token itself).
    resetTokenHash: { type: String, default: null, index: { sparse: true } },
    resetTokenExpiresAt: { type: Date, default: null },
    resetRequestedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export type AdminUserDoc = InferSchemaType<typeof AdminUserSchema>;

export const AdminUser: Model<AdminUserDoc> =
  (models.AdminUser as Model<AdminUserDoc>) || model<AdminUserDoc>("AdminUser", AdminUserSchema);
