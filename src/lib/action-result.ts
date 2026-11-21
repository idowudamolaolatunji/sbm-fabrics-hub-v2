// Admin server actions return a result object instead of throwing, because
// Next.js masks thrown error messages in production. `unwrap` turns a failed
// result back into an Error on the client so TanStack Query `onError` handlers
// (and their toast messages) work exactly as before.

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

export function unwrap<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
