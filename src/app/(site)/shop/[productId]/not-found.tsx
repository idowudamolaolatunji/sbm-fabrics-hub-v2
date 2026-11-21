import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-serif text-3xl font-bold text-foreground">Fabric not found</h1>
      <p className="mt-3 text-muted-foreground">
        This fabric may have sold out or moved. Browse the full collection instead.
      </p>
      <Button asChild variant="default" size="lg" className="mt-6">
        <Link href="/shop">Back to shop</Link>
      </Button>
    </div>
  );
}
