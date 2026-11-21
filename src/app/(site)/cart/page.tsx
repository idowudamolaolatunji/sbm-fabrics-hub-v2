import type { Metadata } from "next";
import { CartView } from "@/components/views/cart-view";

export const metadata: Metadata = {
  title: "Your Cart — SBM Fabrics Hub",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return <CartView />;
}
