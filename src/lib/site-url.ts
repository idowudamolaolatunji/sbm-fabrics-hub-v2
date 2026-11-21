// Canonical public origin for metadata, sitemap and robots.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://sbmfabricshub.com").replace(
  /\/$/,
  "",
);

/** Make a site-relative path (e.g. "/assets/blog/x.webp") absolute. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}
