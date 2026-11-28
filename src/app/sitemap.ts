import type { MetadataRoute } from "next";
import { getPublicProducts } from "@/server/data/products";
import { getPublishedPosts } from "@/server/data/blog";
import { SITE_URL, absoluteUrl } from "@/lib/site-url";

// Generated per request from live data (never at build time).
export const dynamic = "force-dynamic";

const ROUTES = [
  "/",
  "/shop",
  "/blog",
  "/about",
  "/contact",
  "/terms",
  "/privacy",
  "/delivery-policy",
  "/refund-policy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ products }, { posts }] = await Promise.all([getPublicProducts(), getPublishedPosts()]);

  const staticUrls: MetadataRoute.Sitemap = ROUTES.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "weekly",
  }));

  // Product URLs carry an <image:image> entry so search engines can index the
  // fabric photos. (Next's sitemap API emits <image:loc> only; the original's
  // <image:title>/<image:caption> tags were deprecated by Google in 2022.)
  const productUrls: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE_URL}/shop/${p.id}`,
    changeFrequency: "weekly",
    ...(p.imageUrl ? { images: [p.imageUrl] } : {}),
  }));

  const postUrls: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${SITE_URL}/blog/${p.slug}`,
    changeFrequency: "monthly",
    ...(p.featuredImageUrl ? { images: [absoluteUrl(p.featuredImageUrl)] } : {}),
  }));

  return [...staticUrls, ...productUrls, ...postUrls];
}
