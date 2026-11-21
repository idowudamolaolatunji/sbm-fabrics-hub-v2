"use server";

import { z } from "zod";
import { SiteSettings } from "@/server/models/SiteSettings";
import * as data from "@/server/data/settings";
import { adminAction, revalidateSite } from "@/server/admin-action";

export async function getSiteSettings() {
  return data.getSiteSettings();
}

const settingsInput = z.object({
  bannerHeadline: z.string().trim().max(120),
  bannerSubheading: z.string().trim().max(240),
  bannerPromo: z.string().trim().max(120),
  whatsappNumber: z.string().trim().max(20),
  contactEmail: z.string().trim().max(255),
  businessAddress: z.string().trim().max(300),
});

export async function updateSiteSettings(input: unknown) {
  return adminAction(async () => {
    const values = settingsInput.parse(input);
    await SiteSettings.updateOne(
      { singleton: true },
      { $set: values, $setOnInsert: { singleton: true } },
      { upsert: true },
    );
    revalidateSite();
    return undefined;
  }, "Could not save");
}
