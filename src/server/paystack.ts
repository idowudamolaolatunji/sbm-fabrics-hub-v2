import "server-only";
import { connectDB } from "@/server/db";
import { Order } from "@/server/models/Order";
import { sendOrderPaidEmails } from "@/server/order-notifications";
import { takeFromStock } from "@/server/stock";

const PAYSTACK_API = "https://api.paystack.co";

function secretKey(): string {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not set");
  return key;
}

type PaystackResponse<T> = { status: boolean; message: string; data: T };

async function paystack<T>(path: string, init?: RequestInit): Promise<PaystackResponse<T>> {
  const res = await fetch(`${PAYSTACK_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey()}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const body = (await res.json().catch(() => null)) as PaystackResponse<T> | null;
  if (!res.ok || !body?.status) {
    throw new Error(`Paystack ${path} failed: ${body?.message ?? res.status}`);
  }
  return body;
}

export async function initializeTransaction(params: {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
}): Promise<{ authorizationUrl: string }> {
  const { data } = await paystack<{ authorization_url: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: params.email,
      amount: params.amountKobo,
      currency: "NGN",
      reference: params.reference,
      callback_url: params.callbackUrl,
      metadata: params.metadata,
    }),
  });
  return { authorizationUrl: data.authorization_url };
}

export type PaymentOutcome = "paid" | "pending" | "failed" | "not_found";

/**
 * Ask Paystack (never the browser) whether this order was paid, and mark it
 * paid only if the amount and currency match what we asked for. Called from
 * both the callback page and the webhook, so it must be safe to run twice.
 */
export async function confirmOrderPayment(reference: string): Promise<PaymentOutcome> {
  await connectDB();
  const order = await Order.findOne({ reference }).lean();
  if (!order) return "not_found";
  if (order.status === "paid") return "paid";

  const { data } = await paystack<{
    id: number;
    status: string;
    reference: string;
    amount: number;
    currency: string;
    channel: string;
    paid_at: string | null;
  }>(`/transaction/verify/${encodeURIComponent(reference)}`);

  if (data.status === "success") {
    if (data.reference !== order.reference || data.amount !== order.amountKobo || data.currency !== order.currency) {
      console.error("[paystack] amount/currency mismatch, not marking paid", {
        reference,
        expected: order.amountKobo,
        got: data.amount,
        currency: data.currency,
      });
      return "failed";
    }
    const marked = await Order.updateOne(
      { _id: order._id, status: { $ne: "paid" } },
      {
        $set: {
          status: "paid",
          paidAt: data.paid_at ? new Date(data.paid_at) : new Date(),
          paystackTransactionId: data.id,
          paymentChannel: data.channel,
        },
      },
    );
    // Only the call that actually flipped it to paid sends the emails and takes from stock:
    // the webhook and the callback page can both get here, and Paystack retries webhooks.
    if (marked.modifiedCount === 1) {
      await sendOrderPaidEmails(String(order._id));
      await takeFromStock(order.items);
    }
    return "paid";
  }

  if (data.status === "failed") {
    await Order.updateOne({ _id: order._id, status: "pending" }, { $set: { status: "failed" } });
    return "failed";
  }
  // "abandoned", "ongoing", "pending"… the customer may still finish paying.
  return "pending";
}
