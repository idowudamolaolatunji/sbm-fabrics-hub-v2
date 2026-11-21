"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, MessageCircle } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { CartLink } from "@/components/add-to-cart-button";
import { Button } from "@/components/ui/button";
import { SITE, buildWhatsAppLink } from "@/lib/site";
import { useSiteSettings } from "@/lib/use-site-data";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/blog", label: "Journal" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

// Mirrors TanStack Router's activeProps: the active class is appended to the
// base classes ("/" matches exactly, other links match their sub-paths too).
function isActive(pathname: string, to: string) {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "/";
  const { whatsappNumber } = useSiteSettings();

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2" onClick={() => setOpen(false)}>
          <BrandMark className="h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
          <span className="truncate font-serif text-lg font-bold tracking-tight text-primary sm:text-xl">
            SBM Fabrics Hub
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              href={item.to}
              className={
                "text-sm font-medium text-foreground/75 transition-colors hover:text-primary" +
                (isActive(pathname, item.to) ? " text-primary" : "")
              }
              aria-current={isActive(pathname, item.to) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <CartLink onClick={() => setOpen(false)} />
          <Button asChild variant="accent" size="sm" className="hidden sm:inline-flex">
            <a
              href={buildWhatsAppLink(`Hi ${SITE.name}, I'd like to enquire about your fabrics.`, whatsappNumber)}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          </Button>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div
        className={cn(
          "border-t border-border/60 md:hidden",
          open ? "block" : "hidden",
        )}
      >
        <nav className="mx-auto flex max-w-6xl flex-col px-4 py-2 sm:px-6">
          {NAV.map((item) => (
            <Link
              key={item.to}
              href={item.to}
              className={
                "rounded-md px-2 py-3 text-sm font-medium text-foreground/80 hover:bg-secondary" +
                (isActive(pathname, item.to) ? " text-primary" : "")
              }
              aria-current={isActive(pathname, item.to) ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <a
            href={buildWhatsAppLink(`Hi ${SITE.name}, I'd like to enquire about your fabrics.`, whatsappNumber)}
            target="_blank"
            rel="noreferrer"
            className="mt-1 flex items-center gap-2 rounded-md px-2 py-3 text-sm font-semibold text-accent"
            onClick={() => setOpen(false)}
          >
            <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
          </a>
        </nav>
      </div>
    </header>
  );
}