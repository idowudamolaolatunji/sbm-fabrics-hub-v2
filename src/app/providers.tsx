"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { usePathname, useSearchParams } from "next/navigation";
import { Toaster } from "@/components/ui/sonner";
import { getQueryClient } from "@/lib/query-client";
import { trackPageView } from "@/lib/analytics";
import { CartProvider } from "@/lib/cart";

// GA4 page views across client-side route changes (send_page_view is off in
// the gtag config, so we fire once on mount and again after every navigation).
function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  useEffect(() => {
    const query = searchParams?.toString();
    trackPageView(query ? `${pathname}?${query}` : pathname);
  }, [pathname, searchParams]);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>{children}</CartProvider>
      <Toaster richColors position="top-center" />
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>
    </QueryClientProvider>
  );
}
