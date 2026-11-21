import { NextResponse } from "next/server";
import { ForbiddenError, requireAdmin } from "@/server/require-admin";
import {
  CLOUDINARY_FOLDERS,
  isCloudinaryConfigured,
  uploadImageBuffer,
} from "@/server/cloudinary";
import { slugify } from "@/lib/site";

// Admin-only image upload (product photos + blog covers) -> Cloudinary.
// Replaces the Supabase "product-images" storage bucket. Images are optimised
// (resized + WebP) in the browser before they're sent here.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    const status = error instanceof ForbiddenError ? 403 : 500;
    return NextResponse.json({ error: "Forbidden: admin access required" }, { status });
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      { error: "Image uploads aren't set up yet (Cloudinary keys are missing)." },
      { status: 503 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
  }

  const file = form.get("file");
  const kind = form.get("kind") === "blog" ? "blog" : "products";
  const requestedName = String(form.get("fileName") ?? "");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image received" }, { status: 400 });
  }
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    return NextResponse.json({ error: "Please choose an image file" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Image must be under 10MB" }, { status: 400 });
  }

  // SEO-friendly public id from the client-provided file name (sans extension).
  const base = slugify(requestedName.replace(/\.[^.]+$/, "")) || `${kind}-${Date.now()}`;
  const publicId = base.slice(0, 120);

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await uploadImageBuffer(buffer, {
      folder: CLOUDINARY_FOLDERS[kind],
      publicId,
    });
    return NextResponse.json({ url: result.secure_url, publicId: result.public_id });
  } catch (error) {
    console.error("[upload] Cloudinary upload failed", error);
    return NextResponse.json({ error: "Image upload failed" }, { status: 502 });
  }
}
