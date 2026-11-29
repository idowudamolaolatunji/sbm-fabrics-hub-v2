"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Lock, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { QuantityStepper } from "@/components/quantity-stepper";
import { useCart } from "@/lib/cart";
import { formatNaira, lineTotal, quantityLabel, unitLabel } from "@/lib/price";
import { canOptimize } from "@/lib/image";
import { startCheckout } from "@/actions/checkout";
import { getDeliveryRates } from "@/actions/delivery";
import { cn } from "@/lib/utils";

const EMPTY_DETAILS = { name: "", email: "", phone: "", address: "", note: "" };

export function CartView() {
  const { items, subtotal, ready, setQuantity, remove } = useCart();
  const [details, setDetails] = useState(EMPTY_DETAILS);
  const [pending, startTransition] = useTransition();
  const deliveryRates = useQuery({ queryKey: ["delivery-rates"], queryFn: () => getDeliveryRates() });
  const rates = deliveryRates.data?.rates ?? [];
  const [deliveryRateId, setDeliveryRateId] = useState<string | null>(null);
  const rate = rates.find((r) => r.id === deliveryRateId) ?? null;
  const total = subtotal + (rate?.fee ?? 0);

  const field = (key: keyof typeof EMPTY_DETAILS) => ({
    id: `checkout-${key}`,
    value: details[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDetails((d) => ({ ...d, [key]: e.target.value })),
  });

  function pay(e: React.FormEvent) {
    e.preventDefault();
    if (rates.length && !rate) {
      toast.error("Please choose a delivery option");
      return;
    }
    startTransition(async () => {
      const result = await startCheckout({
        customer: details,
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        deliveryRateId: rate?.id ?? null,
      });
      if (result.ok) {
        window.location.assign(result.data.authorizationUrl);
        return;
      }
      result.unavailable?.forEach(remove);
      toast.error(result.error);
    });
  }

  if (!ready) return <div className="mx-auto min-h-[50vh] max-w-6xl px-4 py-10 sm:px-6" />;

  if (items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-6xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <ShoppingBag className="h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-serif text-2xl font-bold text-foreground">Your cart is empty</h1>
        <p className="mt-2 text-sm text-muted-foreground">Browse the shop and add the fabrics you love.</p>
        <Button asChild variant="accent" className="mt-6">
          <Link href="/shop">Go to the shop</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/shop" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Continue shopping
      </Link>
      <h1 className="mt-4 font-serif text-3xl font-bold text-foreground">Your cart</h1>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {items.map((item) => (
            <li key={item.productId} className="flex gap-4 p-4">
              <Link href={`/shop/${item.productId}`} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-[var(--indigo-deep)]">
                {item.imageUrl && (
                  <Image src={item.imageUrl} alt={item.name} fill sizes="80px" unoptimized={!canOptimize(item.imageUrl)} className="object-cover" />
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/shop/${item.productId}`} className="font-serif text-base font-semibold leading-snug text-foreground hover:text-primary">
                    {item.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => remove(item.productId)}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-destructive"
                    aria-label={`Remove ${item.name} from cart`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <span className="text-sm text-muted-foreground">
                  {formatNaira(item.unitPrice)} {unitLabel(item.unit)}
                  {item.minimumOrderQuantity > 1 &&
                    `, ${formatNaira(lineTotal(item.unitPrice, item.minimumOrderQuantity))} per ${quantityLabel(item.minimumOrderQuantity, item.unit)}`}
                </span>
                <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                  <QuantityStepper
                    value={item.quantity}
                    min={item.minimumOrderQuantity}
                    max={item.stock ?? undefined}
                    onChange={(q) => setQuantity(item.productId, q)}
                  />
                  <span className="font-semibold text-foreground">{formatNaira(lineTotal(item.unitPrice, item.quantity))}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <form onSubmit={pay} className="h-fit rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-card)] lg:sticky lg:top-24">
          <h2 className="font-serif text-xl font-bold text-foreground">Your details</h2>
          <div className="mt-4 space-y-3">
            <div>
              <Label htmlFor="checkout-name">Full name</Label>
              <Input {...field("name")} autoComplete="name" required className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="checkout-email">Email</Label>
              <Input {...field("email")} type="email" autoComplete="email" required className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="checkout-phone">Phone number</Label>
              <Input {...field("phone")} type="tel" autoComplete="tel" required className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="checkout-address">Delivery address</Label>
              <Textarea {...field("address")} autoComplete="street-address" required rows={3} className="mt-1.5" />
            </div>
            <div>
              <Label htmlFor="checkout-note">Note (optional)</Label>
              <Textarea {...field("note")} rows={2} className="mt-1.5" />
            </div>
          </div>

          {rates.length > 0 && (
            <fieldset className="mt-5">
              <legend className="text-sm font-medium text-foreground">Delivery</legend>
              <div className="mt-2 space-y-2">
                {rates.map((r) => (
                  <label
                    key={r.id}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm transition-colors",
                      deliveryRateId === r.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted",
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="delivery-rate"
                        value={r.id}
                        checked={deliveryRateId === r.id}
                        onChange={() => setDeliveryRateId(r.id)}
                        required
                        className="h-4 w-4 accent-[var(--primary)]"
                      />
                      <span className="text-foreground">{r.title}</span>
                    </span>
                    <span className="shrink-0 font-medium text-foreground">{r.fee ? formatNaira(r.fee) : "Free"}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-5 space-y-1 border-t border-border pt-4 text-sm">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span>{formatNaira(subtotal)}</span>
            </div>
            {rates.length > 0 && (
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Delivery</span>
                <span>{rate ? (rate.fee ? formatNaira(rate.fee) : "Free") : "Choose an option"}</span>
              </div>
            )}
            <div className="flex items-center justify-between pt-1">
              <span className="font-medium text-foreground">Total</span>
              <span className="font-serif text-2xl font-bold text-primary">{formatNaira(total)}</span>
            </div>
          </div>
          {rates.length === 0 && !deliveryRates.isLoading && (
            <p className="mt-1 text-xs text-muted-foreground">
              Delivery isn&apos;t included. We&apos;ll contact you after payment to arrange it.
            </p>
          )}
          <Button type="submit" variant="hero" size="lg" disabled={pending || deliveryRates.isLoading} className="mt-4 h-12 w-full">
            <Lock className="h-4 w-4" /> {pending ? "Starting payment…" : `Pay ${formatNaira(total)}`}
          </Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">Secure payment by Paystack</p>
        </form>
      </div>
    </div>
  );
}

/** Empties the cart once — used on the payment-confirmed page. */
export function ClearCartOnMount() {
  const { clear, ready } = useCart();
  useEffect(() => {
    if (ready) clear();
  }, [ready, clear]);
  return null;
}
