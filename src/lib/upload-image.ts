// Client helper: send an (already optimised) image to the admin upload route.
export async function uploadAdminImage(
  file: File,
  opts: { kind: "products" | "blog"; fileName: string },
): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  body.append("kind", opts.kind === "blog" ? "blog" : "products");
  body.append("fileName", opts.fileName);
  const res = await fetch("/api/admin/upload", { method: "POST", body });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error || "Image upload failed");
  return json.url;
}
