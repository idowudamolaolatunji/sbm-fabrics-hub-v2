import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function BlogPostNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-serif text-3xl font-bold text-foreground">Article not found</h1>
      <p className="mt-3 text-muted-foreground">This post may have been unpublished.</p>
      <Button asChild className="mt-6">
        <Link href="/blog">Back to the Journal</Link>
      </Button>
    </div>
  );
}
