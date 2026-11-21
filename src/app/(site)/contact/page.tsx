import type { Metadata } from "next";
import { ContactView } from "@/components/views/contact-view";
import { baseOpenGraph, baseTwitter } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact SBM Fabrics Hub — Buy Fabric Online in Nigeria",
  description:
    "Contact SBM Fabrics Hub to buy Ankara, Aso-ebi, Men's fabric, silk, linen and Austrian lace in Nigeria. Message us on WhatsApp, Instagram or email.",
  openGraph: {
    ...baseOpenGraph,
    title: "Contact SBM Fabrics Hub",
    description:
      "Reach us on WhatsApp, Instagram or email for wholesale and retail fabric enquiries.",
    url: "/contact",
  },
  twitter: baseTwitter,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return <ContactView />;
}
