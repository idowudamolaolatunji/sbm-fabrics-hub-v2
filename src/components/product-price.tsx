import type { PublicProduct } from "@/lib/types";
import { discountedPrice, formatNaira, lineTotal, priceLabel, quantityLabel } from "@/lib/price";
import { cn } from "@/lib/utils";

/**
 * Price for the minimum order (struck through beside the sale price during a promotion):
 * ₦24,000 a yard with a 5-yard minimum shows "₦120,000 / 5 yards"; a 1-yard minimum, "₦24,000 / yard".
 * Display only — the product still stores the price of one unit.
 */
function minimumOrderLabel(unitPrice: number, unit: string | null, min: number): string {
  return min > 1 ? `${formatNaira(lineTotal(unitPrice, min))} / ${quantityLabel(min, unit)}` : priceLabel(unitPrice, unit);
}

export function ProductPrice({
  product,
  size = "sm",
  className,
}: {
  product: Pick<PublicProduct, "price" | "priceUnit" | "minimumOrderQuantity" | "discountPercent">;
  size?: "sm" | "lg";
  className?: string;
}) {
  if (product.price === null) {
    return <span className={cn("font-sans text-sm font-medium text-muted-foreground", className)}>Price on request</span>;
  }
  const big = size === "lg";
  const min = product.minimumOrderQuantity;
  const regular = minimumOrderLabel(product.price, product.priceUnit, min);

  return product.discountPercent ? (
    <span className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cn("font-sans font-bold text-destructive", big ? "text-xl" : "text-sm")}>
        {minimumOrderLabel(discountedPrice(product.price, product.discountPercent), product.priceUnit, min)}
      </span>
      <span className={cn("font-sans font-medium text-muted-foreground line-through", big ? "text-sm" : "text-xs")}>
        {regular}
      </span>
    </span>
  ) : (
    <span className={cn("font-sans font-bold text-primary", big ? "text-xl" : "text-sm", className)}>{regular}</span>
  );
}
