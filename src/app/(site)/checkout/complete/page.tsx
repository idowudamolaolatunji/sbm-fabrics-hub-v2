import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClearCartOnMount } from "@/components/views/cart-view";
import { confirmOrderPayment, type PaymentOutcome } from "@/server/paystack";

export const metadata: Metadata = {
  title: "Payment — SBM Fabrics Hub",
  robots: { index: false, follow: false },
};

const COPY: Record<PaymentOutcome, { icon: typeof CheckCircle2; title: string; body: string }> = {
  paid: {
    icon: CheckCircle2,
    title: "Payment received — thank you!",
    body: "Your order is confirmed. We'll contact you shortly on the phone number you gave us to arrange delivery.",
  },
  pending: {
    icon: Clock,
    title: "We're waiting for your payment to confirm",
    body: "If you completed payment, it can take a minute to come through. We'll contact you once it's confirmed.",
  },
  failed: {
    icon: XCircle,
    title: "Payment didn't go through",
    body: "You haven't been charged for this order. Your cart is still saved, so you can try again.",
  },
  not_found: {
    icon: XCircle,
    title: "We couldn't find that order",
    body: "If you were charged, please contact us with your payment receipt and we'll sort it out.",
  },
};

export default async function CheckoutCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const params = await searchParams;
  const reference = params.reference ?? params.trxref;

  let outcome: PaymentOutcome = "not_found";
  if (reference) {
    try {
      outcome = await confirmOrderPayment(reference);
    } catch (error) {
      console.error("[checkout] confirm on callback failed", error);
      outcome = "pending";
    }
  }
  const { icon: Icon, title, body } = COPY[outcome];

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      {outcome === "paid" && <ClearCartOnMount />}
      <Icon className={`h-12 w-12 ${outcome === "paid" ? "text-accent" : "text-muted-foreground"}`} />
      <h1 className="mt-4 font-serif text-2xl font-bold text-foreground">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{body}</p>
      {reference && <p className="mt-3 text-xs text-muted-foreground">Order reference: {reference}</p>}
      <Button asChild variant="accent" className="mt-6">
        <Link href={outcome === "failed" ? "/cart" : "/shop"}>{outcome === "failed" ? "Back to cart" : "Continue shopping"}</Link>
      </Button>
    </div>
  );
}
