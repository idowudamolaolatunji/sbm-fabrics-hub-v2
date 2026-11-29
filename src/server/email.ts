// Server-only email sending via Mailtrap's sending API (https://mailtrap.io).
// Every send attempt (sent or failed) is logged to the EmailLog collection.
import "server-only";
import { MailtrapClient } from "mailtrap";
import { connectDB } from "@/server/db";
import { EmailLog } from "@/server/models/EmailLog";

// One client, created on first send, so a missing key only fails the send (and is logged), never the import.
let mailtrap: MailtrapClient | null = null;
function mailtrapClient(): MailtrapClient {
  const token = process.env.MAILTRAP_API_KEY;
  if (!token) throw new Error("Email service is not configured (missing MAILTRAP_API_KEY)");
  mailtrap ??= new MailtrapClient({ token });
  return mailtrap;
}

// ── Central, easy-to-update sender identity ────────────────────────────────
// Sends from the root domain `sbmfabricshub.com` (verify it as a sending domain in Mailtrap).
// EMAIL_FROM / EMAIL_FROM_NAME in .env override the sender without a code change.
export const EMAIL_CONFIG = {
  fromName: process.env.EMAIL_FROM_NAME || "SBM Fabrics Hub",
  fromAddress: process.env.EMAIL_FROM || "hello@sbmfabricshub.com",
  replyTo: "hello@sbmfabricshub.com",
  ownerInbox: "hello@sbmfabricshub.com",
  // Paid-order and stock emails go to the owner's Gmail (the boss's call, 29 Nov 2026).
  ordersInbox: process.env.ORDERS_INBOX || "saadat.muhammed29@gmail.com",
  whatsappNumber: "2347034501419",
  instagramHandle: "sbmfabricshub",
  instagramUrl: "https://instagram.com/sbmfabricshub",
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

export function lowStockEmail(p: { productName: string; stockLabel: string; soldOut: boolean }, ctx: BrandCtx) {
  const heading = p.soldOut ? "A product just sold out" : "A product is running out of stock";
  const inner = `
    <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:20px;color:${NAVY};">${heading}</h1>
    <p style="margin:0 0 14px;">${
      p.soldOut
        ? "It now shows as out of stock on the website, so customers can't order it."
        : "Customers can still order it, but only what's left."
    }</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${detailRow("Product", esc(p.productName))}
      ${detailRow("Left in stock", `<strong style="color:${ORANGE};">${esc(p.stockLabel)}</strong>`)}
    </table>
    <p style="margin:18px 0 0;color:${MUTED};font-size:13px;">To restock, edit the product under Products in your admin dashboard and update its stock.</p>`;
  return {
    subject: p.soldOut ? `Sold out: ${p.productName}` : `Running low: ${p.productName} (${p.stockLabel} left)`,
    html: shell(inner, ctx, `${p.productName}: ${p.stockLabel} left`),
  };
}

// ── Admin: forgot password ───────────────────────────────────────────────────
export function passwordResetEmail(p: { resetUrl: string; expiresInMinutes: number }, ctx: BrandCtx) {
  const inner = `
    <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:20px;color:${NAVY};">Reset your admin password</h1>
    <p style="margin:0 0 18px;">Someone (hopefully you) asked to reset the password for your SBM Fabrics Hub admin account. Use the button below to choose a new one.</p>
    <p style="margin:0 0 18px;">${btn(esc(p.resetUrl), "Choose a new password")}</p>
    <p style="margin:0 0 14px;color:${MUTED};font-size:13px;">This link works once and expires in ${p.expiresInMinutes} minutes. If you didn't ask for this, you can safely ignore this email; your password won't change.</p>
    <p style="margin:0;color:${MUTED};font-size:12px;word-break:break-all;">Button not working? Paste this into your browser:<br>${esc(p.resetUrl)}</p>`;
  return { subject: "Reset your SBM Fabrics Hub admin password", html: shell(inner, ctx, "Your password reset link") };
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

// ── Orders: owner alert, sent once when Paystack confirms payment ───────────
export type OrderEmailData = {
  reference: string;
  items: { name: string; quantityLabel: string; lineTotal: string }[];
  delivery: { title: string; fee: string } | null;
  total: string;
  paidAt: string;
  customer: { name: string; email: string; phone: string; address: string; note: string };
};

function orderItemsTable(o: OrderEmailData) {
  const rows = o.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #efe9dd;font-size:14px;color:${INK};">${esc(i.name)}<br><span style="font-size:12px;color:${MUTED};">${esc(i.quantityLabel)}</span></td><td align="right" style="padding:8px 0;border-bottom:1px solid #efe9dd;font-size:14px;color:${INK};white-space:nowrap;">${esc(i.lineTotal)}</td></tr>`,
    )
    .join("");
  const delivery = o.delivery
    ? `<tr><td style="padding:8px 0;border-bottom:1px solid #efe9dd;font-size:14px;color:${INK};">Delivery<br><span style="font-size:12px;color:${MUTED};">${esc(o.delivery.title)}</span></td><td align="right" style="padding:8px 0;border-bottom:1px solid #efe9dd;font-size:14px;color:${INK};white-space:nowrap;">${esc(o.delivery.fee)}</td></tr>`
    : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 6px;">
      ${rows}
      ${delivery}
      <tr><td style="padding:10px 0;font-size:15px;font-weight:700;color:${NAVY};">Total paid</td><td align="right" style="padding:10px 0;font-size:15px;font-weight:700;color:${NAVY};white-space:nowrap;">${esc(o.total)}</td></tr>
    </table>`;
}

export function orderPaidInternalEmail(o: OrderEmailData, ctx: BrandCtx) {
  const c = o.customer;
  // wa.me needs the international number: "0803 123 4567" -> "2348031234567"
  const waNumber = c.phone.replace(/\D/g, "").replace(/^0(?=\d{10}$)/, "234");
  const waHref = whatsappLink(waNumber, `Hi ${c.name}, this is SBM Fabrics Hub about your order ${o.reference}.`);
  const inner = `
    <h1 style="margin:0 0 4px;font-family:Georgia,serif;font-size:20px;color:${NAVY};">New paid order — ${esc(o.total)}</h1>
    <p style="margin:0 0 18px;color:${MUTED};font-size:13px;">Payment confirmed by Paystack on ${esc(o.paidAt)}. Please arrange delivery.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;">
      ${detailRow("Order", esc(o.reference))}
      ${detailRow("Customer", esc(c.name))}
      ${detailRow("Phone", `<a href="tel:${esc(c.phone)}" style="color:${ORANGE};">${esc(c.phone)}</a>`)}
      ${detailRow("Email", `<a href="mailto:${esc(c.email)}" style="color:${ORANGE};">${esc(c.email)}</a>`)}
      ${detailRow("Deliver to", esc(c.address).replace(/\n/g, "<br>"))}
      ${c.note ? detailRow("Note", esc(c.note).replace(/\n/g, "<br>")) : ""}
    </table>
    ${orderItemsTable(o)}
    <p style="margin:20px 0 0;">${btn(waHref, "Message customer on WhatsApp")}</p>
    <p style="margin:14px 0 0;color:${MUTED};font-size:12px;">You'll also find this order under Orders in your admin dashboard.</p>`;
  return { subject: `New paid order ${o.reference} — ${o.total}`, html: shell(inner, ctx, `${c.name} paid ${o.total}`) };
}

/*
 * Customer receipt: switched off (the boss, 22 Nov 2026), because Paystack already emails the
 * customer a receipt. Kept so it can come back: uncomment this and the matching send in
 * src/server/order-notifications.ts.
 *
export function orderReceiptEmail(o: OrderEmailData, ctx: BrandCtx) {
  const waHref = whatsappLink(ctx.whatsappNumber, `Hi SBM Fabrics Hub, I'm asking about my order ${o.reference}.`);
  const inner = `
    <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:20px;color:${NAVY};">Thank you, ${esc(o.customer.name)} — your order is confirmed</h1>
    <p style="margin:0 0 18px;">We've received your payment. We'll contact you on ${esc(o.customer.phone)} shortly to arrange delivery.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;">
      ${detailRow("Order", esc(o.reference))}
      ${detailRow("Paid on", esc(o.paidAt))}
      ${detailRow("Deliver to", esc(o.customer.address).replace(/\n/g, "<br>"))}
    </table>
    ${orderItemsTable(o)}
    <p style="margin:20px 0 6px;">${btn(waHref, "Questions? Chat on WhatsApp")}</p>
    <p style="margin:18px 0 0;color:${MUTED};font-size:13px;">Please keep this email as your receipt.<br>Warm regards,<br>The SBM Fabrics Hub team</p>`;
  return { subject: `Your SBM Fabrics Hub order ${o.reference} is confirmed`, html: shell(inner, ctx, "Payment received — here's your receipt") };
}
*/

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
    const res = await mailtrapClient().send({
      from: { name: EMAIL_CONFIG.fromName, email: EMAIL_CONFIG.fromAddress },
      to: [{ email: opts.to }],
      reply_to: { email: opts.replyTo ?? EMAIL_CONFIG.replyTo },
      subject: opts.subject,
      html: opts.html,
      category: opts.template,
    });
    providerId = res.message_ids?.[0] ?? null;
  } catch (e) {
    // The SDK throws on any non-2xx (bad key, unverified domain, rate limit…) with Mailtrap's message.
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