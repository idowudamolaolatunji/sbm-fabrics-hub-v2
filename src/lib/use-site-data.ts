import { useQuery } from "@tanstack/react-query";
import { categoriesQuery, siteSettingsQuery } from "@/lib/queries";
import { SITE, CATEGORIES } from "@/lib/site";
import type { PublicCategory, SiteSettings } from "@/lib/types";

// Defaults fall back to the static SITE config so the site renders before/without DB data.
const DEFAULT_SETTINGS: SiteSettings = {
  bannerHeadline: SITE.name,
  bannerSubheading: SITE.tagline,
  bannerPromo: "Nigerian fabric, beautifully sourced",
  whatsappNumber: SITE.whatsappNumber,
  contactEmail: SITE.email,
  businessAddress: "",
};

export function useSiteSettings(): SiteSettings {
  const { data } = useQuery(siteSettingsQuery);
  const s = data?.settings;
  if (!s) return DEFAULT_SETTINGS;
  return {
    bannerHeadline: s.bannerHeadline || DEFAULT_SETTINGS.bannerHeadline,
    bannerSubheading: s.bannerSubheading || DEFAULT_SETTINGS.bannerSubheading,
    bannerPromo: s.bannerPromo || DEFAULT_SETTINGS.bannerPromo,
    whatsappNumber: s.whatsappNumber || DEFAULT_SETTINGS.whatsappNumber,
    contactEmail: s.contactEmail || DEFAULT_SETTINGS.contactEmail,
    businessAddress: s.businessAddress || DEFAULT_SETTINGS.businessAddress,
  };
}

export function useCategoryNames(): string[] {
  const { data } = useQuery(categoriesQuery);
  const names = (data?.categories ?? []).map((c: PublicCategory) => c.name);
  return names.length > 0 ? names : [...CATEGORIES];
}

// Full category records (with parent links) for building subcategory views.
export function useCategories(): PublicCategory[] {
  const { data } = useQuery(categoriesQuery);
  return data?.categories ?? [];
}
