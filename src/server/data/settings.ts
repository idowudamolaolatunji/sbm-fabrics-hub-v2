import "server-only";
import { connectDB } from "@/server/db";
import { SiteSettings } from "@/server/models/SiteSettings";
import { toSiteSettings } from "@/server/mappers";
import type { SiteSettings as SiteSettingsDto } from "@/lib/types";

/** Returns empty strings on failure; the UI falls back to the static SITE config. */
export async function getSiteSettings(): Promise<{ settings: SiteSettingsDto }> {
  try {
    await connectDB();
    const row = await SiteSettings.findOne({ singleton: true }).lean();
    return { settings: toSiteSettings(row) };
  } catch (error) {
    console.error("[getSiteSettings]", (error as Error).message);
    return { settings: toSiteSettings(null) };
  }
}
