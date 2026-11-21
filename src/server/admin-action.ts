import "server-only";
import { revalidatePath } from "next/cache";
import { ZodError, z } from "zod";
import { ForbiddenError, requireAdmin } from "@/server/require-admin";
import type { ActionResult } from "@/lib/action-result";

/** Errors whose message is safe and useful to show the admin in a toast. */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i, "Invalid id");
export const idInput = z.object({ id: objectIdSchema });

/**
 * Every admin server action runs through here: the session + admin role is
 * verified first (replacing Supabase RLS/has_role), then the handler runs.
 * Failures come back as `{ ok: false, error }` so the message survives
 * production error masking.
 */
export async function adminAction<T>(
  handler: () => Promise<T>,
  fallbackError = "Something went wrong. Please try again.",
): Promise<ActionResult<T>> {
  try {
    await requireAdmin();
  } catch (error) {
    if (!(error instanceof ForbiddenError)) console.error("[admin] auth check failed", error);
    return { ok: false, error: new ForbiddenError().message };
  }
  try {
    const data = await handler();
    return { ok: true, data };
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, error: error.issues[0]?.message ?? "Invalid input" };
    }
    if (error instanceof UserFacingError) return { ok: false, error: error.message };
    console.error("[admin] action failed", error);
    return { ok: false, error: fallbackError };
  }
}

/**
 * Public pages render dynamically, but this also clears Next's client-side
 * router cache so the shop reflects admin edits immediately.
 */
export function revalidateSite() {
  revalidatePath("/", "layout");
}

export function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
}
