"use server";

import { z } from "zod";
import { connectDB } from "@/server/db";
import { CircleSubscriber } from "@/server/models/CircleSubscriber";
import { toCircleSubscriber } from "@/server/mappers";
import { adminAction, idInput } from "@/server/admin-action";

// Public subscribe endpoint for the "SBM Circle" early-access membership.
// No auth — anonymous visitors join from the popup or the inline homepage form.
const subscribeSchema = z.object({
  contact: z.string().trim().min(6, "Please enter a valid email or WhatsApp number").max(160),
  source: z.enum(["popup", "inline"]).default("popup"),
});

export async function subscribeToCircle(input: unknown) {
  const parsed = subscribeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const contact = parsed.data.contact.trim();
  const source = parsed.data.source;
  const isEmail = contact.includes("@");
  const time = new Date().toISOString();

  // 1) Persist the subscriber (independent of Resend availability).
  try {
    await connectDB();
    await CircleSubscriber.create({ contact, source });
  } catch (e) {
    console.error("[circle] failed to persist subscriber:", (e as Error).message);
  }

  // 2) Send emails (best-effort — never block the success response).
  try {
    const { sendBrandedEmail, circleWelcomeEmail, circleInternalEmail, EMAIL_CONFIG } =
      await import("@/server/email");

    const ctx = {
      whatsappNumber: EMAIL_CONFIG.whatsappNumber,
      instagramHandle: EMAIL_CONFIG.instagramHandle,
      instagramUrl: EMAIL_CONFIG.instagramUrl,
    };

    const jobs: Promise<unknown>[] = [];

    // Internal notification — always.
    const internal = circleInternalEmail({ contact, source, time }, ctx);
    jobs.push(sendBrandedEmail({ to: EMAIL_CONFIG.ownerInbox, template: "circle-internal", ...internal }));

    // Welcome email — only when an email address was provided.
    if (isEmail) {
      const welcome = circleWelcomeEmail({}, ctx);
      jobs.push(
        sendBrandedEmail({ to: contact, replyTo: EMAIL_CONFIG.replyTo, template: "circle-welcome", ...welcome }),
      );
    }

    await Promise.allSettled(jobs);
  } catch (e) {
    // Subscribe intent is already captured; swallow email errors.
    console.error("[circle] email dispatch error", e);
  }

  return { ok: true as const };
}

/* --------------------------------- Admin ----------------------------------- */

export async function getCircleSubscribers() {
  return adminAction(async () => {
    const rows = await CircleSubscriber.find({}).sort({ createdAt: -1 }).lean();
    return { subscribers: rows.map(toCircleSubscriber) };
  }, "Could not load subscribers");
}

export async function deleteCircleSubscriber(input: unknown) {
  return adminAction(async () => {
    const { id } = idInput.parse(input);
    await CircleSubscriber.deleteOne({ _id: id });
    return undefined;
  }, "Could not remove subscriber");
}
