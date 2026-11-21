import type { Metadata } from "next";
import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { ShopView } from "@/components/views/shop-view";
import { getServerQueryClient } from "@/lib/query-client.server";
import { productsQuery } from "@/lib/queries";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop Fabric Online in Nigeria — Ankara, Aso-ebi, Silk & Lace | SBM Fabrics Hub",
  description:
    "Browse and buy fabric online in Nigeria: Ankara, Men's fabric, Aso-ebi wholesale, silk and linen fabric in Lagos, and Austrian lace. Enquire on WhatsApp.",
  openGraph: {
    ...baseOpenGraph,
    title: "Shop Premium Fabric — SBM Fabrics Hub",
    description:
      "Ankara, Aso-ebi, Men's fabric, silk, linen and Austrian lace. Wholesale & retail in Nigeria.",
    url: "/shop",
  },
  twitter: baseTwitter,
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const queryClient = getServerQueryClient();
  await queryClient.prefetchQuery(productsQuery);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ShopView />
    </HydrationBoundary>
  );
}
