"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bulkUpdatePrices } from "@/actions/products";
import { categoriesQuery } from "@/lib/queries";
import { unwrap } from "@/lib/action-result";

export function BulkPricePanel() {
  const qc = useQueryClient();
  const { data } = useQuery(categoriesQuery);
  const categories = ["All", ...(data?.categories ?? []).map((c) => c.name)];

  const [category, setCategory] = useState("All");
  const [mode, setMode] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("");

  const run = useMutation({
    mutationFn: async () => unwrap(await bulkUpdatePrices({ category, mode, value: Number(value) })),
    onSuccess: (res) => {
      toast.success(`Updated ${res.updated} product${res.updated === 1 ? "" : "s"}${res.skipped ? ` · ${res.skipped} skipped` : ""}`);
      setValue("");
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      qc.invalidateQueries({ queryKey: ["public-products"] });
      qc.invalidateQueries({ queryKey: ["featured-products"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update prices"),
  });

  const num = Number(value);
  const valid = value.trim() !== "" && Number.isFinite(num) && num !== 0;

  return (
    <div className="max-w-xl">
      <h2 className="mb-1 font-serif text-xl font-bold text-foreground">Bulk price update</h2>
      <p className="mb-5 text-sm text-muted-foreground">
        Apply a percentage or fixed change across a category at once. Prices are stored as text — the numeric
        amount is detected and rewritten, keeping the currency symbol and units. Prices that can't be parsed are skipped.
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
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Change type</Label>
            <Select value={mode} onValueChange={(v) => setMode(v as "percent" | "fixed")}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="percent">Percentage (%)</SelectItem>
                <SelectItem value="fixed">Fixed amount</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="bulk-value">{mode === "percent" ? "Percent (e.g. 10 or -5)" : "Amount (e.g. 500 or -500)"}</Label>
            <Input id="bulk-value" type="number" value={value} placeholder={mode === "percent" ? "10" : "500"}
              onChange={(e) => setValue(e.target.value)} className="mt-1.5" />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {valid
            ? mode === "percent"
              ? `Will ${num > 0 ? "increase" : "decrease"} ${category === "All" ? "all" : category} prices by ${Math.abs(num)}%.`
              : `Will ${num > 0 ? "add" : "subtract"} ₦${Math.abs(num).toLocaleString()} ${num > 0 ? "to" : "from"} ${category === "All" ? "all" : category} prices.`
            : "Enter a non-zero value to preview."}
        </p>
        <Button onClick={() => run.mutate()} disabled={!valid || run.isPending}>
          <TrendingUp className="h-4 w-4" /> {run.isPending ? "Applying…" : "Apply price change"}
        </Button>
      </div>
    </div>
  );
}
