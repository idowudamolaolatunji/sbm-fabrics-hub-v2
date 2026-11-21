import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { confirmOrderPayment } from "@/server/paystack";

// Paystack calls this on every payment event (set the URL under Settings ->
// API Keys & Webhooks). It confirms orders even when the customer closes the
// tab before the callback page loads.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !signature) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  if (!validSignature(rawBody, request.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (event.event === "charge.success" && event.data?.reference) {
    try {
      // Re-verifies with Paystack's API before marking anything paid.
      await confirmOrderPayment(event.data.reference);
    } catch (error) {
      console.error("[paystack webhook] confirm failed", error);
      // Non-2xx makes Paystack retry later.
      return NextResponse.json({ error: "Retry" }, { status: 500 });
    }
  }
  return NextResponse.json({ received: true });
}
