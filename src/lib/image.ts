// next/image can only optimise local files and hosts listed in
// next.config.ts `images.remotePatterns` (Cloudinary). Anything else (e.g. a
// legacy URL typed into the DB by hand) is rendered unoptimised instead of
// crashing the page.
export function canOptimize(src: string | null | undefined): boolean {
  if (!src) return false;
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    return new URL(src).hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
}
