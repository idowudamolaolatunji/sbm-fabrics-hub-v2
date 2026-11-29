import "server-only";
import { connectDB } from "@/server/db";
import { Order } from "@/server/models/Order";
import { SiteSettings } from "@/server/models/SiteSettings";
import { formatNaira, quantityLabel } from "@/lib/price";

/**
 * Emails the shop owner's Gmail (EMAIL_CONFIG.ordersInbox) the new paid order and delivery details. Customers get no email
 * from us: Paystack already sends them a receipt (the boss's call, 22 Nov 2026). Only called by the request that actually flipped the order to "paid", so a retried
 * Paystack webhook or a refreshed callback page never sends twice. Best-effort: a failed
 * email is logged to EmailLog and never undoes or blocks the payment.
 */
export async function sendOrderPaidEmails(orderId: string): Promise<void> {
  try {
    await connectDB();
    const order = await Order.findById(orderId).lean();
    if (!order || order.status !== "paid" || !order.customer) return;

    const { sendBrandedEmail, orderPaidInternalEmail, EMAIL_CONFIG } = await import("@/server/email");
    const settings = await SiteSettings.findOne({ singleton: true })
      .select("contactEmail whatsappNumber")
      .lean<{ contactEmail?: string | null; whatsappNumber?: string | null }>()
      .catch(() => null);

    const ctx = {
      whatsappNumber: settings?.whatsappNumber || EMAIL_CONFIG.whatsappNumber,
      instagramHandle: EMAIL_CONFIG.instagramHandle,
      instagramUrl: EMAIL_CONFIG.instagramUrl,
    };
    const data = {
      reference: order.reference,
      items: order.items.map((i) => ({
        name: i.name,
        quantityLabel: `${quantityLabel(i.quantity, i.unit ?? null)} × ${formatNaira(i.unitPrice)}`,
        lineTotal: formatNaira(i.lineTotal),
      })),
      delivery: order.delivery?.title
        ? { title: order.delivery.title, fee: order.delivery.fee ? formatNaira(order.delivery.fee) : "Free" }
        : null,
      total: formatNaira(order.subtotal + (order.delivery?.fee ?? 0)),
      paidAt: (order.paidAt ?? new Date()).toLocaleString("en-NG", {
        timeZone: "Africa/Lagos",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
      customer: {
        name: order.customer.name,
        email: order.customer.email,
        phone: order.customer.phone,
        address: order.customer.address,
        note: order.customer.note ?? "",
      },
    };

    const internal = orderPaidInternalEmail(data, ctx);
    await sendBrandedEmail({
      to: EMAIL_CONFIG.ordersInbox,
      replyTo: data.customer.email,
      template: "order-paid-internal",
      ...internal,
    });

    // Customer receipt: off for now (Paystack already sends one). To switch it back on, uncomment
    // orderReceiptEmail in src/server/email.ts, add it to the import above, and uncomment this:
    // const receipt = orderReceiptEmail(data, ctx);
    // await sendBrandedEmail({ to: data.customer.email, template: "order-receipt", ...receipt });
  } catch (error) {
    console.error("[orders] paid-order emails failed", error);
  }
}
