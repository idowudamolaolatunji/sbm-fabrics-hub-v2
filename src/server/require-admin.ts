import "server-only";
import { isValidObjectId } from "mongoose";
import { auth } from "@/auth";
import { connectDB } from "@/server/db";
import { AdminUser } from "@/server/models/AdminUser";

export class ForbiddenError extends Error {
  constructor() {
    super("Forbidden: admin access required");
    this.name = "ForbiddenError";
  }
}

/**
 * Replacement for Supabase RLS + has_role(): every admin page, action and
 * route handler calls this. It verifies the Auth.js session AND re-checks the
 * AdminUser record in MongoDB (so a deleted/demoted admin loses access even if
 * their JWT hasn't expired yet).
 */
export async function requireAdmin() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId || !isValidObjectId(userId)) throw new ForbiddenError();

  await connectDB();
  const user = await AdminUser.findById(userId).select("email role").lean();
  if (!user || user.role !== "admin") throw new ForbiddenError();
  return { id: String(user._id), email: user.email };
}

/** Non-throwing variant for pages: returns null instead of throwing. */
export async function getAdminOrNull() {
  try {
    return await requireAdmin();
  } catch {
    return null;
  }
}
