// Server-only email sending via the Resend API (https://resend.com).
// Every send attempt (sent or failed) is logged to the EmailLog collection.
import "server-only";
import { connectDB } from "@/server/db";
import { EmailLog } from "@/server/models/EmailLog";

const RESEND_URL = "https://api.resend.com";

// ── Central, easy-to-update sender identity ────────────────────────────────
// Sends from the root domain `sbmfabricshub.com` (verify SPF/DKIM in Resend for delivery).
export const EMAIL_CONFIG = {
  fromName: "SBM Fabrics Hub",
  fromAddress: "hello@sbmfabricshub.com",
  replyTo: "hello@sbmfabricshub.com",
  ownerInbox: "hello@sbmfabricshub.com",
  whatsappNumber: "2347034501419",
  instagramHandle: "de_sbm_fabrics_hub",
  instagramUrl: "https://instagram.com/de_sbm_fabrics_hub",
} as const;

// ── Brand palette ──────────────────────────────────────────────────────────
const NAVY = "#1E2A78";
const ORANGE = "#E8762C";
const CREAM = "#F7F1E8";
const INK = "#2A2A2A";
const MUTED = "#6B6256";

function esc(s: string) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function whatsappLink(number: string, text: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

type BrandCtx = { whatsappNumber: string; instagramHandle: string; instagramUrl: string };

function shell(innerHtml: string, ctx: BrandCtx, preheader = "") {
  const waHref = whatsappLink(ctx.whatsappNumber, "Hi SBM Fabrics Hub, I'd like to make an enquiry.");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${CREAM};">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;color:${CREAM};">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #ece3d3;">
  <tr><td style="background:${NAVY};padding:22px 28px;">
    <span style="font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:700;color:#ffffff;letter-spacing:.3px;">SBM <span style="color:${ORANGE};">Fabrics Hub</span></span>
  </td></tr>
  <tr><td style="padding:28px;font-family:Arial,Helvetica,sans-serif;color:${INK};font-size:15px;line-height:1.6;">
    ${innerHtml}
  </td></tr>
  <tr><td style="background:${CREAM};padding:20px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:${MUTED};border-top:1px solid #ece3d3;">
    <strong style="color:${NAVY};">SBM Fabrics Hub</strong><br>
    <a href="${waHref}" style="color:${ORANGE};text-decoration:none;font-weight:700;">Chat with us on WhatsApp</a>
    &nbsp;·&nbsp;
    <a href="${esc(ctx.instagramUrl)}" style="color:${NAVY};text-decoration:none;">@${esc(ctx.instagramHandle)}</a>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

const btn = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:${ORANGE};color:#ffffff;text-decoration:none;font-weight:700;font-family:Arial,sans-serif;font-size:14px;padding:11px 22px;border-radius:8px;">${esc(label)}</a>`;

const detailRow = (label: string, value: string) =>
  `<tr><td style="padding:8px 0;border-bottom:1px solid #efe9dd;font-size:13px;color:${MUTED};width:120px;vertical-align:top;">${esc(label)}</td><td style="padding:8px 0;border-bottom:1px solid #efe9dd;font-size:14px;color:${INK};">${value}</td></tr>`;

// ── Templates ──────────────────────────────────────────────────────────────

export function contactInternalEmail(p: { name: string; email: string; message: string }, ctx: BrandCtx) {
  const inner = `
    <h1 style="margin:0 0 4px;font-family:Georgia,serif;font-size:20px;color:${NAVY};">New contact enquiry</h1>
    <p style="margin:0 0 18px;color:${MUTED};font-size:13px;">A visitor just submitted the contact form.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${detailRow("Name", esc(p.name))}
      ${detailRow("Email", `<a href="mailto:${esc(p.email)}" style="color:${ORANGE};">${esc(p.email)}</a>`)}
      ${detailRow("Message", esc(p.message).replace(/\n/g, "<br>"))}
    </table>
    <p style="margin:20px 0 0;">${btn(`mailto:${esc(p.email)}`, "Reply to enquiry")}</p>`;
  return { subject: `New enquiry from ${p.name}`, html: shell(inner, ctx, `Enquiry from ${p.name}`) };
}

export function contactConfirmationEmail(p: { name: string }, ctx: BrandCtx) {
  const waHref = whatsappLink(ctx.whatsappNumber, "Hi SBM Fabrics Hub, I just sent an enquiry through your website.");
  const inner = `
    <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:20px;color:${NAVY};">Thank you, ${esc(p.name)} — your message is with us</h1>
    <p style="margin:0 0 14px;">We've received your enquiry and a member of the SBM Fabrics Hub team will get back to you very shortly. We take real pride in helping you find the perfect fabric for every occasion.</p>
    <p style="margin:0 0 18px;">Need a faster response? Reach us straight away on WhatsApp — it's the quickest way to chat about availability, pricing and bulk orders.</p>
    <p style="margin:0 0 6px;">${btn(waHref, "Chat on WhatsApp")}</p>
    <p style="margin:18px 0 0;color:${MUTED};font-size:13px;">Warm regards,<br>The SBM Fabrics Hub team</p>`;
  return { subject: "We've received your message — SBM Fabrics Hub", html: shell(inner, ctx, "Thanks for reaching out to SBM Fabrics Hub") };
}

export function wholesaleInternalEmail(
  p: { name: string; email: string; phone?: string; products?: string; quantity?: string; notes?: string },
  ctx: BrandCtx,
) {
  const inner = `
    <h1 style="margin:0 0 4px;font-family:Georgia,serif;font-size:20px;color:${NAVY};">New wholesale enquiry</h1>
    <p style="margin:0 0 18px;color:${MUTED};font-size:13px;">A buyer is requesting wholesale pricing/availability.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${detailRow("Name", esc(p.name))}
      ${detailRow("Email", `<a href="mailto:${esc(p.email)}" style="color:${ORANGE};">${esc(p.email)}</a>`)}
      ${p.phone ? detailRow("Phone", esc(p.phone)) : ""}
      ${p.products ? detailRow("Products", esc(p.products)) : ""}
      ${p.quantity ? detailRow("Quantity", esc(p.quantity)) : ""}
      ${p.notes ? detailRow("Notes", esc(p.notes).replace(/\n/g, "<br>")) : ""}
    </table>`;
  return { subject: `Wholesale enquiry from ${p.name}`, html: shell(inner, ctx, `Wholesale enquiry from ${p.name}`) };
}

export function wholesaleConfirmationEmail(p: { name: string }, ctx: BrandCtx) {
  const waHref = whatsappLink(ctx.whatsappNumber, "Hi SBM Fabrics Hub, I just sent a wholesale enquiry through your website.");
  const inner = `
    <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:20px;color:${NAVY};">Your wholesale enquiry is in, ${esc(p.name)}</h1>
    <p style="margin:0 0 14px;">Thank you for considering SBM Fabrics Hub for your wholesale needs. Our team will review your request and follow up shortly with pricing and availability tailored to your order.</p>
    <p style="margin:0 0 18px;">For the fastest turnaround on bulk quotes, message us directly on WhatsApp.</p>
    <p style="margin:0 0 6px;">${btn(waHref, "Chat on WhatsApp")}</p>
    <p style="margin:18px 0 0;color:${MUTED};font-size:13px;">Warm regards,<br>The SBM Fabrics Hub team</p>`;
  return { subject: "Your wholesale enquiry — SBM Fabrics Hub", html: shell(inner, ctx, "We've received your wholesale enquiry") };
}

export function stockAlertEmail(p: { productName: string; status: string }, ctx: BrandCtx) {
  const inner = `
    <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:20px;color:${NAVY};">Stock status updated</h1>
    <p style="margin:0 0 14px;">This is a confirmation that a product's availability was changed in your admin dashboard.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${detailRow("Product", esc(p.productName))}
      ${detailRow("New status", `<strong style="color:${ORANGE};">${esc(p.status)}</strong>`)}
    </table>
    <p style="margin:18px 0 0;color:${MUTED};font-size:13px;">No action needed — this email is a lightweight activity log.</p>`;
  return { subject: `Stock updated: ${p.productName} → ${p.status}`, html: shell(inner, ctx, `Stock updated for ${p.productName}`) };
}

// ── SBM Circle (early-access membership) ─────────────────────────────────────
export function circleWelcomeEmail(_p: Record<string, never>, ctx: BrandCtx) {
  const shopHref = "https://sbmfabricshub.com/shop";
  const inner = `
    <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:${ORANGE};font-weight:700;">The Inner Circle</p>
    <h1 style="margin:0 0 6px;font-family:Georgia,serif;font-style:italic;font-size:26px;color:${NAVY};">You're in the Circle.</h1>
    <p style="margin:0 0 18px;font-family:Georgia,serif;font-size:17px;color:${NAVY};opacity:.7;">Fabric before the world sees it.</p>
    <p style="margin:0 0 14px;">Welcome to the SBM Circle. You now get early access to:</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;">
      <tr><td style="padding:6px 0;font-size:14px;color:${INK};"><span style="color:${ORANGE};">◆</span>&nbsp; Exclusive Ankara collections — before they reach the shop</td></tr>
      <tr><td style="padding:6px 0;font-size:14px;color:${INK};"><span style="color:${ORANGE};">◆</span>&nbsp; Limited Austrian Lace arrivals — first pick, always</td></tr>
      <tr><td style="padding:6px 0;font-size:14px;color:${INK};"><span style="color:${ORANGE};">◆</span>&nbsp; Wholesale offers and Aso-ebi coordination notices</td></tr>
    </table>
    <p style="margin:0 0 6px;">${btn(shopHref, "Browse the Collection →")}</p>
    <p style="margin:22px 0 0;color:${MUTED};font-size:12px;line-height:1.6;">You're receiving this because you joined the SBM Circle at sbmfabricshub.com. Questions? Reply to this email or chat with us on WhatsApp. No spam, ever.</p>`;
  return {
    subject: "You're in the Circle. 🧵",
    html: shell(inner, ctx, "Fabric before the world sees it — welcome to the SBM Circle."),
  };
}

export function circleInternalEmail(
  p: { contact: string; source: string; time: string },
  ctx: BrandCtx,
) {
  const inner = `
    <h1 style="margin:0 0 4px;font-family:Georgia,serif;font-size:20px;color:${NAVY};">New SBM Circle member</h1>
    <p style="margin:0 0 18px;color:${MUTED};font-size:13px;">A new visitor joined the SBM Circle.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${detailRow("Contact", esc(p.contact))}
      ${detailRow("Source", esc(p.source))}
      ${detailRow("Time", esc(p.time))}
    </table>
    <p style="margin:20px 0 0;color:${MUTED};font-size:13px;">Log in to your site admin to view all subscribers.</p>`;
  return {
    subject: `New Circle member: ${p.contact}`,
    html: shell(inner, ctx, `New Circle member: ${p.contact}`),
  };
}

// ── Send + log ─────────────────────────────────────────────────────────────
export async function sendBrandedEmail(opts: {
  to: string;
  subject: string;
  html: string;
  template: string;
  replyTo?: string;
}): Promise<{ ok: boolean; id: string | null; error: string | null }> {
  let status: "sent" | "failed" = "sent";
  let providerId: string | null = null;
  let errorMsg: string | null = null;

  try {
    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey) throw new Error("Email service is not configured (missing RESEND_API_KEY)");

    const res = await fetch(`${RESEND_URL}/emails`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendKey}`,
      },
      body: JSON.stringify({
        from: `${EMAIL_CONFIG.fromName} <${EMAIL_CONFIG.fromAddress}>`,
        to: [opts.to],
        reply_to: opts.replyTo ?? EMAIL_CONFIG.replyTo,
        subject: opts.subject,
        html: opts.html,
      }),
    });
    const json: { id?: string; message?: string } = await res.json().catch(() => ({}));
    if (!res.ok) {
      status = "failed";
      errorMsg = json?.message || `Resend returned HTTP ${res.status}`;
    } else {
      providerId = json?.id ?? null;
    }
  } catch (e) {
    status = "failed";
    errorMsg = e instanceof Error ? e.message : "Unknown email error";
  }

  try {
    await connectDB();
    await EmailLog.create({
      toEmail: opts.to,
      template: opts.template,
      subject: opts.subject,
      status,
      providerId,
      error: errorMsg,
    });
  } catch {
    // Never let logging failures break the request flow.
  }

  return { ok: status === "sent", id: providerId, error: errorMsg };
}