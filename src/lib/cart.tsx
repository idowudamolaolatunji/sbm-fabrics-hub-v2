"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { PublicProduct } from "@/lib/types";
import { discountedPrice, lineTotal } from "@/lib/price";
import { isSoldOut } from "@/lib/stock";

// Client-side cart, kept in localStorage. Prices here are for display only:
// checkout re-reads every product from the database and charges from that.

export type CartItem = {
  productId: string;
  name: string;
  imageUrl: string | null;
  unit: string | null;
  unitPrice: number; // naira for one unit, after any discount (unrounded)
  minimumOrderQuantity: number;
  /** Units left when added; null = not tracked. Checkout re-checks the real figure. */
  stock: number | null;
  quantity: number;
};

export const MAX_QUANTITY = 999;
const STORAGE_KEY = "sbm-cart-v1";

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (product: PublicProduct, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

// Quantities come in multiples of the minimum order (min 5 → 5, 10, 15…), capped by stock.
export const clampQuantity = (n: number, min = 1, stock: number | null = null) => {
  const top = Math.max(min, Math.floor(Math.min(MAX_QUANTITY, stock ?? MAX_QUANTITY) / min) * min);
  const snapped = Math.round((Math.floor(n) || min) / min) * min;
  return Math.min(top, Math.max(min, snapped));
};

export function canBuyOnline(
  product: Pick<PublicProduct, "price" | "availability" | "stock" | "minimumOrderQuantity">,
): boolean {
  if (product.price === null || product.availability === "out_of_stock") return false;
  return product.stock === null || !isSoldOut(product.stock, product.minimumOrderQuantity);
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  // Load after mount so the server render and first client render match.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) {
        setItems(
          saved
            .filter((i) => i && typeof i.productId === "string")
            .map((i) => {
              const min = i.minimumOrderQuantity ?? 1;
              const stock = i.stock ?? null;
              // Older carts may hold amounts that aren't a multiple of the minimum.
              return { ...i, minimumOrderQuantity: min, stock, quantity: clampQuantity(i.quantity, min, stock) };
            }),
        );
      }
    } catch {
      // A corrupt cart just starts empty.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, ready]);

  // quantity defaults to the product's minimum order.
  const add = useCallback((product: PublicProduct, quantity?: number) => {
    if (!canBuyOnline(product)) return;
    const unitPrice = discountedPrice(product.price!, product.discount);
    const min = product.minimumOrderQuantity;
    const stock = product.stock;
    setItems((current) => {
      const existing = current.find((i) => i.productId === product.id);
      if (existing) {
        return current.map((i) =>
          i.productId === product.id
            ? { ...i, unitPrice, minimumOrderQuantity: min, stock, quantity: clampQuantity(i.quantity + (quantity ?? min), min, stock) }
            : i,
        );
      }
      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          imageUrl: product.imageUrl,
          unit: product.priceUnit,
          unitPrice,
          minimumOrderQuantity: min,
          stock,
          quantity: clampQuantity(quantity ?? min, min, stock),
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((current) =>
      current.map((i) =>
        i.productId === productId ? { ...i, quantity: clampQuantity(quantity, i.minimumOrderQuantity, i.stock) } : i,
      ),
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setItems((current) => current.filter((i) => i.productId !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.length, // distinct products; 5 yards of one fabric is one line
      subtotal: items.reduce((n, i) => n + lineTotal(i.unitPrice, i.quantity), 0),
      ready,
      add,
      setQuantity,
      remove,
      clear,
    }),
    [items, ready, add, setQuantity, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
