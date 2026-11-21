"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BadgePercent, Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { applyBulkDiscount, clearDiscounts } from "@/actions/products";
import { categoriesQuery } from "@/lib/queries";
import { unwrap } from "@/lib/action-result";

// Sales-promo tool: apply a "% off" across a category (or everything). The
// original price is kept and shown struck-through with the discounted price.
export function PromotionsPanel() {
  const qc = useQueryClient();
  const { data } = useQuery(categoriesQuery);
  const categories = ["All", ...(data?.categories ?? []).map((c) => c.name)];

  const [category, setCategory] = useState("All");
  const [percent, setPercent] = useState("");


  function invalidate() {
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["public-products"] });
    qc.invalidateQueries({ queryKey: ["featured-products"] });
  }

  const apply = useMutation({
    mutationFn: async () => unwrap(await applyBulkDiscount({ category, percent: Number(percent) })),
    onSuccess: (res) => {
      toast.success(`Discount applied to ${res.updated} product${res.updated === 1 ? "" : "s"}${res.skipped ? ` · ${res.skipped} skipped` : ""}`);
      setPercent("");
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not apply discount"),
  });

  const clear = useMutation({
    mutationFn: async () => unwrap(await clearDiscounts({ category })),
    onSuccess: () => {
      toast.success(`Discounts cleared for ${category === "All" ? "all products" : category}`);
      invalidate();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not clear discounts"),
  });

  const num = Number(percent);
  const valid = percent.trim() !== "" && Number.isInteger(num) && num >= 1 && num <= 99;

  return (
    <div className="max-w-xl">
      <h2 className="mb-1 font-serif text-xl font-bold text-foreground">Promotions & discounts</h2>
      <p className="mb-5 text-sm text-muted-foreground">
        Run a sales promo by taking a percentage off a category (or everything). The original price stays
        visible with a strike-through, the new price shows beside it, and a “–X% OFF” badge appears on the product.
      </p>

      <div className="space-y-4 rounded-xl border border-border bg-card p-5">
        <div>
          <Label>Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="promo-percent">Percent off (1–99)</Label>
          <Input id="promo-percent" type="number" min={1} max={99} value={percent} placeholder="20"
            onChange={(e) => setPercent(e.target.value)} className="mt-1.5" />
        </div>
        <p className="text-xs text-muted-foreground">
          {valid
            ? `Will take ${num}% off ${category === "All" ? "all" : category} prices.`
            : "Enter a whole number between 1 and 99 to preview."}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => apply.mutate()} disabled={!valid || apply.isPending}>
            <BadgePercent className="h-4 w-4" /> {apply.isPending ? "Applying…" : "Apply discount"}
          </Button>
          <Button variant="outline" onClick={() => clear.mutate()} disabled={clear.isPending}>
            <Eraser className="h-4 w-4" /> {clear.isPending ? "Clearing…" : "Clear discounts"}
          </Button>
        </div>
      </div>
    </div>
  );
}
