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
