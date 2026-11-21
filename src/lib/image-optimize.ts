// Client-side image optimization so the shop owner never has to think about
// file format or size. Any uploaded image is resized and re-encoded to WebP
// (with a JPEG fallback) before it ever reaches storage.

const MAX_DIMENSION = 1600; // longest edge — plenty for product photos
const WEBP_QUALITY = 0.82;

export type OptimizedImage = {
  file: File;
  width: number;
  height: number;
  /** Human-readable before/after for a friendly toast. */
  savedLabel: string;
};

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read this image"));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), type, quality),
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Resize + re-encode an uploaded image. SVGs are passed through untouched
 * (vector, already tiny). Everything else becomes a compressed WebP.
 */
export async function optimizeImage(file: File): Promise<OptimizedImage> {
  if (file.type === "image/svg+xml") {
    return { file, width: 0, height: 0, savedLabel: "" };
  }

  const img = await loadImage(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { file, width: img.width, height: img.height, savedLabel: "" };
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);

  // Prefer WebP; fall back to JPEG if the browser can't encode WebP.
  let blob = await canvasToBlob(canvas, "image/webp", WEBP_QUALITY);
  let ext = "webp";
  let type = "image/webp";
  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, "image/jpeg", 0.85);
    ext = "jpg";
    type = "image/jpeg";
  }
  if (!blob) {
    // Encoding failed entirely — keep the original rather than blocking upload.
    return { file, width: img.width, height: img.height, savedLabel: "" };
  }

  // If somehow the re-encode is larger than the source, keep the original.
  if (blob.size >= file.size && /image\/(jpe?g|webp)/.test(file.type)) {
    return { file, width: img.width, height: img.height, savedLabel: "" };
  }

  const baseName = file.name.replace(/\.[^.]+$/, "") || "product";
  const optimized = new File([blob], `${baseName}.${ext}`, { type });
  const savedLabel = `${formatBytes(file.size)} → ${formatBytes(blob.size)}`;

  return { file: optimized, width, height, savedLabel };
}
