// ---------------------------------------------------------------------------
// Analytics & search-engine verification configuration.
//
// These are PUBLIC identifiers (safe to ship in the client bundle). Set them
// as environment variables — locally in `.env.local`, and in your hosting
// project settings for production:
//
//   NEXT_PUBLIC_GA_MEASUREMENT_ID   Google Analytics 4 Measurement ID (G-XXXXXXXXXX)
//   NEXT_PUBLIC_GSC_VERIFICATION    Google Search Console HTML-tag token (content value)
//
// Leave them empty to disable — nothing is injected when a value is missing.
// ---------------------------------------------------------------------------

export const GA_MEASUREMENT_ID = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "").trim();

export const GSC_VERIFICATION = (process.env.NEXT_PUBLIC_GSC_VERIFICATION ?? "").trim();

export const isValidGaId = (id: string) => /^G-[A-Z0-9]{6,}$/i.test(id);

// Resolve the injected gtag function, or null when GA isn't ready/configured
// (invalid or missing ID, SSR, or gtag not yet loaded).
const resolveGtag = (): ((...args: unknown[]) => void) | null => {
  if (typeof window === "undefined") return null;
  if (!isValidGaId(GA_MEASUREMENT_ID)) return null;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  return typeof gtag === "function" ? gtag : null;
};

// Fire an arbitrary GA4 event. Safe no-op when GA isn't loaded.
export const trackEvent = (name: string, params: Record<string, unknown> = {}) => {
  const gtag = resolveGtag();
  if (!gtag) return;
  try {
    gtag("event", name, params);
  } catch (error) {
    console.error(`[analytics] event "${name}" failed`, error);
  }
};

// -------------------------------------------------------------------------
// Conversion events. Mark these as "Key events" in GA4
// (Admin → Events → toggle "Mark as key event") to track them as
// conversions and measure performance in real time.
//
//   enquiry_submitted   Contact form successfully sent (server-confirmed)
//   whatsapp_order      Order/enquiry click-through to WhatsApp
//   circle_subscribe    SBM Circle signup completed
// -------------------------------------------------------------------------

// Contact form submitted and confirmed by the server.
export const trackEnquirySubmitted = (
  params: { method?: string } & Record<string, unknown> = {},
) => trackEvent("enquiry_submitted", { method: "contact_form", ...params });

export type WhatsAppOrderKind =
  | "standard"
  | "aso_ebi"
  | "group_pricing"
  | "waitlist"
  | "general";

// Click-through to WhatsApp to place an order or enquiry. `location` is where
// the click happened; product context is included when available.
export const trackWhatsAppOrder = (params: {
  location: string;
  kind?: WhatsAppOrderKind;
  productName?: string;
  category?: string;
}) =>
  trackEvent("whatsapp_order", {
    kind: "general",
    ...params,
  });

// SBM Circle subscription completed.
export const trackCircleSubscribe = (source: "popup" | "inline") =>
  trackEvent("circle_subscribe", { source });

// Send a GA4 page_view for the current path. Safe no-op when GA isn't loaded
// (invalid/missing ID, SSR, or gtag not yet injected).
export const trackPageView = (path?: string) => {
  const gtag = resolveGtag();
  if (!gtag) return;

  const pagePath = path || `${window.location.pathname}${window.location.search}`;

  try {
    gtag("event", "page_view", {
      page_path: pagePath,
      page_location: window.location.href,
      page_title: document.title,
    });
  } catch (error) {
    console.error("[analytics] page_view tracking failed", error);
  }
};
