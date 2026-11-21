import type { Metadata, Viewport } from "next";
import Script from "next/script";
import type { ReactNode } from "react";

import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@/styles.css";

import NextTopLoader from "nextjs-toploader";
import { Providers } from "@/app/providers";
import { GA_MEASUREMENT_ID, GSC_VERIFICATION, isValidGaId } from "@/lib/analytics";
import { SITE_URL } from "@/lib/site-url";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";

const TITLE = "SBM Fabrics Hub | Premium Ankara, Silk & Aso-ebi Fabrics";
const DESCRIPTION =
  "SBM Fabrics Hub: exclusive Ankara, Aso-ebi, silk & linen fabric for every occasion. Shop quality wholesale & retail fabrics in Nigeria today.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  authors: [{ name: "SBM Fabrics Hub" }],
  openGraph: { ...baseOpenGraph, title: TITLE, description: DESCRIPTION },
  twitter: { ...baseTwitter, title: TITLE, description: DESCRIPTION },
  // Google Search Console — HTML tag verification (only when configured).
  ...(GSC_VERIFICATION ? { verification: { google: GSC_VERIFICATION } } : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

const STORE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Store",
  name: "SBM Fabrics Hub",
  description:
    "Exclusive Ankara, Aso-ebi, Men's fabric, silk, linen and Austrian lace. Wholesale and retail in Nigeria.",
  sameAs: ["https://instagram.com/de_sbm_fabrics_hub"],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const gaEnabled = isValidGaId(GA_MEASUREMENT_ID);
  return (
    <html lang="en">
      <body>
        <NextTopLoader color="var(--orange)" height={3} showSpinner={false} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STORE_JSON_LD) }}
        />
        <Providers>{children}</Providers>
        {/* Google Analytics 4 — injected only when a valid Measurement ID is set. */}
        {gaEnabled && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}',{anonymize_ip:true,send_page_view:false});`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
