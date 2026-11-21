"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { canBuyOnline, useCart } from "@/lib/cart";
import type { PublicProduct } from "@/lib/types";
import { cn } from "@/lib/utils";

export function AddToCartButton({
  product,
  quantity,
  size = "default",
  className,
}: {
  product: PublicProduct;
  quantity?: number;
  size?: "default" | "lg";
  className?: string;
}) {
  const { add } = useCart();
  const router = useRouter();
  const soldOut = product.availability === "out_of_stock";
  const buyable = canBuyOnline(product);

  return (
    <Button
      type="button"
      variant="accent"
      size={size}
      disabled={!buyable}
      className={cn("w-full", className)}
      aria-label={buyable ? `Add ${product.name} to cart` : undefined}
      onClick={() => {
        add(product, quantity);
        toast.success(`${product.name} added to your cart`, {
          action: { label: "View cart", onClick: () => router.push("/cart") },
        });
      }}
    >
      <ShoppingBag className="h-4 w-4" />
      {soldOut ? "Sold out" : buyable ? "Add to Cart" : "Price on request"}
    </Button>
  );
}

export function CartLink({ className, onClick }: { className?: string; onClick?: () => void }) {
  const { count, ready } = useCart();
  return (
    <Link
      href="/cart"
      onClick={onClick}
      className={cn(
        "relative inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground hover:text-primary",
        className,
      )}
      aria-label={ready && count > 0 ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart"}
    >
      <ShoppingBag className="h-5 w-5" />
      {ready && count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
