"use client";

export default function BlogPostError() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-serif text-3xl font-bold text-foreground">Something went wrong</h1>
      <p className="mt-3 text-muted-foreground">We couldn't load this article.</p>
    </div>
  );
}
