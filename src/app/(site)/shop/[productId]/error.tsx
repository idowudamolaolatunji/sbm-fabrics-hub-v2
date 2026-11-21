"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ProductError() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-serif text-3xl font-bold text-foreground">Something went wrong</h1>
      <p className="mt-3 text-muted-foreground">We couldn't load this fabric right now.</p>
      <Button asChild variant="default" size="lg" className="mt-6">
        <Link href="/shop">Back to shop</Link>
      </Button>
    </div>
  );
}
