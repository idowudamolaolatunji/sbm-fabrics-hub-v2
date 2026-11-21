"use client";

import { useQuery } from "@tanstack/react-query";
import { ImageOff, CheckCircle2, AlertTriangle } from "lucide-react";
import { getAdminProducts } from "@/actions/products";
import { unwrap } from "@/lib/action-result";
import { productImageAlt } from "@/lib/site";

// Alt-text coverage checker. Alt text is generated automatically from each
// product's name + category, so coverage really tracks whether products have
// both an image and a meaningful name. Flags anything that needs attention.
export function AltTextPanel() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => unwrap(await getAdminProducts()),
  });
  const products = data?.products ?? [];

  const withImage = products.filter((p) => p.imageUrl);
  const missingImage = products.filter((p) => !p.imageUrl);
  const weakName = withImage.filter((p) => p.name.trim().length < 4);
  const covered = withImage.length - weakName.length;
  const coverage = withImage.length === 0 ? 0 : Math.round((covered / withImage.length) * 100);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading coverage…</p>;
  }

  return (
    <div className="max-w-3xl">
      <h2 className="mb-1 font-serif text-xl font-bold text-foreground">Alt-text coverage</h2>
      <p className="mb-5 text-sm text-muted-foreground">
        Descriptive alt text is generated for every product image from its name and category to help SEO and
        accessibility. This report highlights products that can’t produce strong alt text yet.
      </p>

      <div className="mb-6 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-2xl font-bold text-foreground">{coverage}%</p>
          <p className="text-xs text-muted-foreground">Alt-text coverage</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-2xl font-bold text-foreground">{withImage.length}</p>
          <p className="text-xs text-muted-foreground">Images with alt text</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-2xl font-bold text-foreground">{missingImage.length + weakName.length}</p>
          <p className="text-xs text-muted-foreground">Need attention</p>
        </div>
      </div>

      {missingImage.length === 0 && weakName.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-4 text-sm text-foreground">
          <CheckCircle2 className="h-5 w-5 text-green-600" /> Every product image has descriptive alt text. 🎉
        </div>
      ) : (
        <div className="space-y-2">
          {missingImage.map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-sm">
              <ImageOff className="h-4 w-4 shrink-0 text-destructive" />
              <span className="font-medium text-foreground">{p.name || "Untitled product"}</span>
              <span className="ml-auto text-xs text-muted-foreground">No image uploaded</span>
            </div>
          ))}
          {weakName.map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
              <span className="font-medium text-foreground">{p.name || "Untitled product"}</span>
              <span className="ml-auto text-xs text-muted-foreground">Name too short for strong alt text</span>
            </div>
          ))}
        </div>
      )}

      {withImage.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 text-sm font-semibold text-foreground">Example generated alt text</h3>
          <ul className="space-y-1.5">
            {withImage.slice(0, 5).map((p) => (
              <li key={p.id} className="rounded-lg border border-border bg-muted/30 p-2.5 text-xs text-muted-foreground">
                “{productImageAlt(p.name, p.category)}”
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
