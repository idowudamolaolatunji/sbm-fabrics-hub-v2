"use client";

import { MessageCircle } from "lucide-react";
import { SITE, buildWhatsAppLink } from "@/lib/site";
import { useSiteSettings } from "@/lib/use-site-data";
import { trackWhatsAppOrder } from "@/lib/analytics";

// Sticky one-tap WhatsApp enquiry button — present on every page for conversion.
export function FloatingWhatsApp() {
  const { whatsappNumber } = useSiteSettings();
  return (
    <a
      href={buildWhatsAppLink(`Hi ${SITE.name}, I'd like to enquire about your fabrics.`, whatsappNumber)}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with SBM Fabrics Hub on WhatsApp"
      onClick={() => trackWhatsAppOrder({ location: "floating_button", kind: "general" })}
      className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[var(--orange)] px-4 py-3 font-semibold text-accent-foreground shadow-[var(--shadow-elegant)] transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-5"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden text-sm sm:inline">Chat with us</span>
    </a>
  );
}
