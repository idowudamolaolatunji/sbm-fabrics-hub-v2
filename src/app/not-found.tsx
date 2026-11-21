import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="max-w-md">
        <Link href="/" className="mb-8 inline-flex items-center gap-2.5">
          <BrandMark className="h-11 w-11" />
          <span className="font-serif text-lg font-bold text-foreground">SBM Fabrics Hub</span>
        </Link>
        <p className="font-serif text-7xl font-bold text-primary">404</p>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-foreground">
          This page isn't in our collection
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          The page you're looking for may have moved or sold out. Let's get you back to the fabric.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:w-auto"
          >
            Back to home
          </Link>
          <Link
            href="/shop"
            className="inline-flex w-full items-center justify-center rounded-md border border-input bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent sm:w-auto"
          >
            Browse the shop
          </Link>
        </div>
      </div>
    </div>
  );
}
