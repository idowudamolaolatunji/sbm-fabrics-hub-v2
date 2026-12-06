import "server-only";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

// Folder layout on Cloudinary. Product photos migrated from Supabase land in
// the same products folder as new admin uploads.
export const CLOUDINARY_FOLDERS = {
  products: "sbm-fabrics/products",
  blog: "sbm-fabrics/blog",
} as const;

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

function configure() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

/**
 * The public id of one of our product photos from its secure_url, or null when
 * the URL isn't a product photo on our own Cloudinary account (never touched).
 */
export function productImagePublicId(url: string): string | null {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const m = url.match(/^https:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
  if (!m || m[1] !== cloud || !m[2].startsWith(`${CLOUDINARY_FOLDERS.products}/`)) return null;
  return m[2];
}

/** Deletes product photos from Cloudinary (best effort: a failure only logs). */
export async function destroyProductImages(urls: string[]): Promise<void> {
  if (!isCloudinaryConfigured() || urls.length === 0) return;
  configure();
  await Promise.all(
    urls.map(async (url) => {
      const publicId = productImagePublicId(url);
      if (!publicId) return;
      try {
        await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
      } catch (error) {
        console.error(`[cloudinary] could not delete ${publicId}`, error);
      }
    }),
  );
}

export async function uploadImageBuffer(
  buffer: Buffer,
  opts: { folder: string; publicId: string },
): Promise<UploadApiResponse> {
  if (!isCloudinaryConfigured()) {
    throw new Error("Image uploads are not configured yet (Cloudinary keys are missing).");
  }
  configure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: opts.folder,
        public_id: opts.publicId,
        resource_type: "image",
        overwrite: false,
        unique_filename: false,
      },
      (error, result) => {
        if (error || !result) reject(error ?? new Error("Cloudinary upload failed"));
        else resolve(result);
      },
    );
    stream.end(buffer);
  });
}
