// Shared metadata pieces. Next.js replaces (rather than merges) nested
// `openGraph` / `twitter` objects, so pages spread these defaults to keep the
// site-wide tags the original root route provided.
import type { Metadata } from "next";

export const OG_IMAGE = {
  url: "/og-image.jpg",
  width: 1216,
  height: 640,
  alt: "SBM Fabrics Hub — premium Ankara, silk, aso-ebi and wool fabrics in Nigeria",
};

export const baseOpenGraph = {
  siteName: "SBM Fabrics Hub",
  type: "website",
  images: [OG_IMAGE],
} satisfies NonNullable<Metadata["openGraph"]>;

export const baseTwitter = {
  card: "summary_large_image",
  images: [OG_IMAGE.url],
} satisfies NonNullable<Metadata["twitter"]>;
