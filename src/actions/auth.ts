"use server";

import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { connectDB } from "@/server/db";
import { AdminUser } from "@/server/models/AdminUser";
import { adminAction, UserFacingError } from "@/server/admin-action";
import { requireAdmin } from "@/server/require-admin";
import { SITE_URL } from "@/lib/site-url";

const RESET_TTL_MINUTES = 30;
// One email per minute per account, so the form can't be used to flood the inbox.
const RESET_RESEND_MS = 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function login(input: { email: string; password: string }) {
  try {
    await signIn("credentials", {
      email: String(input?.email ?? ""),
      password: String(input?.password ?? ""),
      redirect: false,
    });
    return { ok: true as const };
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        ok: false as const,
        error:
          error.type === "CredentialsSignin" ? "Invalid email or password" : "Sign in failed",
      };
    }
    console.error("[auth] sign in failed", error);
    return { ok: false as const, error: "Sign in failed" };
  }
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}

/* ----------------------------- Forgot password ----------------------------- */

const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email().max(255) });

// Always answers the same way, so the form never reveals which emails are admins.
export async function requestPasswordReset(input: unknown) {
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Please enter a valid email address" };

  try {
    await connectDB();
    const now = new Date();
    const token = randomBytes(32).toString("base64url");
    // Claim the send atomically: only matches an admin who hasn't requested in the last minute.
    const user = await AdminUser.findOneAndUpdate(
      {
        email: parsed.data.email,
        $or: [
          { resetRequestedAt: null },
          { resetRequestedAt: { $lt: new Date(now.getTime() - RESET_RESEND_MS) } },
        ],
      },
      {
        $set: {
          resetTokenHash: hashToken(token),
          resetTokenExpiresAt: new Date(now.getTime() + RESET_TTL_MINUTES * 60 * 1000),
          resetRequestedAt: now,
        },
      },
    ).lean();

    if (user) {
      const { sendBrandedEmail, passwordResetEmail, EMAIL_CONFIG } = await import("@/server/email");
      const resetUrl = `${SITE_URL}/reset-password?token=${encodeURIComponent(token)}`;
      const email = passwordResetEmail({ resetUrl, expiresInMinutes: RESET_TTL_MINUTES }, EMAIL_CONFIG);
      const sent = await sendBrandedEmail({ to: user.email, template: "password-reset", ...email });
      if (!sent.ok) console.error("[auth] password reset email failed:", sent.error);
    }
  } catch (error) {
    console.error("[auth] password reset request failed", error);
  }

  return { ok: true as const };
}

const resetSchema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(10, "Please use a password of at least 10 characters").max(200),
});

export async function resetPassword(input: unknown) {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid request" };
  }

  try {
    await connectDB();
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    // Matching and clearing the token in one update means a link can only ever be used once.
    const user = await AdminUser.findOneAndUpdate(
      { resetTokenHash: hashToken(parsed.data.token), resetTokenExpiresAt: { $gt: new Date() } },
      { $set: { passwordHash, resetTokenHash: null, resetTokenExpiresAt: null, resetRequestedAt: null } },
    ).lean();
    if (!user) {
      return { ok: false as const, error: "This reset link is invalid or has expired. Please request a new one." };
    }
    return { ok: true as const };
  } catch (error) {
    console.error("[auth] password reset failed", error);
    return { ok: false as const, error: "Could not reset your password. Please try again." };
  }
}

/* ----------------------------- Change password ----------------------------- */

const changeSchema = z.object({
  currentPassword: z.string().min(1, "Please enter your current password").max(200),
  newPassword: z.string().min(10, "Please use a password of at least 10 characters").max(200),
});

// For a signed-in admin (Settings): the current password must be right before it's replaced.
export async function changePassword(input: unknown) {
  return adminAction(async () => {
    const { currentPassword, newPassword } = changeSchema.parse(input);
    const { id } = await requireAdmin();
    const user = await AdminUser.findById(id).select("passwordHash").lean();
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new UserFacingError("Your current password is incorrect");
    }
    if (await bcrypt.compare(newPassword, user.passwordHash)) {
      throw new UserFacingError("Please choose a different password from your current one");
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    // Also cancels any reset link still waiting in the inbox.
    await AdminUser.updateOne(
      { _id: id },
      { $set: { passwordHash, resetTokenHash: null, resetTokenExpiresAt: null, resetRequestedAt: null } },
    );
    return undefined;
  }, "Could not change your password. Please try again.");
}
