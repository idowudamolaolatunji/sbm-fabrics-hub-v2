"use client";

import Link from "next/link";
import { Instagram, MessageCircle, Mail, MapPin } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { SITE, buildWhatsAppLink } from "@/lib/site";
import { useSiteSettings } from "@/lib/use-site-data";
import { POLICIES } from "@/lib/policies";

export function SiteFooter() {
  const { whatsappNumber, contactEmail, businessAddress } = useSiteSettings();
  return (
    <footer className="relative mt-20 overflow-hidden bg-[var(--indigo-deep)] text-primary-foreground">
      <div className="weave-texture-light absolute inset-0 opacity-60" aria-hidden />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark className="h-9 w-9" />
            <span className="font-serif text-xl font-bold">SBM Fabrics Hub</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-primary-foreground/75">
            {SITE.tagline}. Exclusive Ankara, Aso-ebi, Senator, silk, linen and Austrian lace —
            for the moments that matter, wholesale and retail.
          </p>
        </div>

        <nav className="text-sm">
          <h3 className="font-serif text-base font-semibold text-primary-foreground">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-primary-foreground/75">
            <li><Link href="/" className="hover:text-accent">Home</Link></li>
            <li><Link href="/shop" className="hover:text-accent">Shop Fabrics</Link></li>
            <li><Link href="/blog" className="hover:text-accent">The Journal</Link></li>
            <li><Link href="/about" className="hover:text-accent">Our Story</Link></li>
            <li><Link href="/contact" className="hover:text-accent">Contact</Link></li>
          </ul>
        </nav>

        <div className="text-sm">
          <h3 className="font-serif text-base font-semibold text-primary-foreground">Connect</h3>
          <ul className="mt-4 space-y-3 text-primary-foreground/75">
            <li>
              <a
                href={buildWhatsAppLink(`Hi ${SITE.name}, I'd like to enquire about your fabrics.`, whatsappNumber)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 hover:text-accent"
              >
                <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
              </a>
            </li>
            <li>
              <a
                href={SITE.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 hover:text-accent"
              >
                <Instagram className="h-4 w-4" /> @{SITE.instagramHandle}
              </a>
            </li>
            <li>
              <a href={`mailto:${contactEmail}`} className="flex items-center gap-2 hover:text-accent">
                <Mail className="h-4 w-4" /> {contactEmail}
              </a>
            </li>
            {businessAddress && (
              <li className="flex items-start gap-2 text-primary-foreground/75">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" /> <span>{businessAddress}</span>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="relative border-t border-primary-foreground/15">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-primary-foreground/60 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} SBM Fabrics Hub. All rights reserved.</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {POLICIES.map((p) => (
              <li key={p.slug}>
                <Link href={`/${p.slug}`} className="hover:text-accent">
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}