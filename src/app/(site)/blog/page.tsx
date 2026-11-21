import type { Metadata } from "next";
import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { BlogIndexView } from "@/components/views/blog-index-view";
import { getServerQueryClient } from "@/lib/query-client.server";
import { postsQuery } from "@/lib/queries";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Fabric Journal — SBM Fabrics Hub",
  description:
    "Guides, style notes and care tips on Ankara, Aso-ebi, Men's fabric, silk, linen and lace — from SBM Fabrics Hub.",
  openGraph: {
    ...baseOpenGraph,
    title: "The Fabric Journal — SBM Fabrics Hub",
    description: "Style, sourcing and care advice for the fabrics we sell.",
    type: "website",
    url: "/blog",
  },
  twitter: { ...baseTwitter, card: "summary_large_image" },
  alternates: { canonical: "/blog" },
};

export default async function BlogIndexPage() {
  const queryClient = getServerQueryClient();
  await queryClient.prefetchQuery(postsQuery);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <BlogIndexView />
    </HydrationBoundary>
  );
}
