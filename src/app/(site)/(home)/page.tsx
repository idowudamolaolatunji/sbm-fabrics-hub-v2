import type { Metadata } from "next";
import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { HomeView } from "@/components/views/home-view";
import { getServerQueryClient } from "@/lib/query-client.server";
import { featuredQuery, postsQuery, showcaseQuery, testimonialsQuery } from "@/lib/queries";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SBM Fabrics Hub — Buy Ankara, Aso-ebi & Premium Fabric in Nigeria",
  description:
    "Shop exclusive Ankara fabric, Aso-ebi sets, Men's fabric, silk, linen and Austrian lace online in Nigeria. Wholesale and retail — enquire on WhatsApp.",
  openGraph: {
    ...baseOpenGraph,
    title: "SBM Fabrics Hub — Exclusive Fabric for All Occasions",
    description:
      "Buy premium Ankara, Aso-ebi, Men's fabric, silk and Austrian lace online in Nigeria. Wholesale and retail.",
    url: "/",
  },
  twitter: baseTwitter,
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const queryClient = getServerQueryClient();
  await Promise.all([
    queryClient.prefetchQuery(featuredQuery),
    queryClient.prefetchQuery(showcaseQuery),
    queryClient.prefetchQuery(testimonialsQuery),
    queryClient.prefetchQuery(postsQuery),
  ]);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <HomeView />
    </HydrationBoundary>
  );
}
