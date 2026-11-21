import type { ReactNode } from "react";
import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { SiteLayout } from "@/components/site-layout";
import { getServerQueryClient } from "@/lib/query-client.server";
import { categoriesQuery, siteSettingsQuery } from "@/lib/queries";

// Every public page reads live data from MongoDB at request time. Nothing
// under this group is prerendered at build, so `next build` never needs a DB.
export const dynamic = "force-dynamic";

export default async function PublicSiteLayout({ children }: { children: ReactNode }) {
  const queryClient = getServerQueryClient();
  // Header/footer/WhatsApp links + shop filters. Failures fall back to the
  // static SITE defaults inside the data functions.
  await Promise.all([
    queryClient.prefetchQuery(siteSettingsQuery),
    queryClient.prefetchQuery(categoriesQuery),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SiteLayout>{children}</SiteLayout>
    </HydrationBoundary>
  );
}
