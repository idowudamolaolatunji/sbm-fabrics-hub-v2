"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { MAX_QUANTITY, clampQuantity } from "@/lib/cart";
import { cn } from "@/lib/utils";

/** Steps in multiples of `min` (the minimum order), so min 5 goes 5, 10, 15… */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = MAX_QUANTITY,
  labelledBy,
  className,
}: {
  value: number;
  min?: number;
  /** e.g. what's left in stock; never below `min`. */
  max?: number;
  onChange: (next: number) => void;
  labelledBy?: string;
  className?: string;
}) {
  // What's being typed; snapped to a multiple only on blur/Enter so typing "15" isn't cut off at "1".
  const [draft, setDraft] = useState<string | null>(null);
  const top = clampQuantity(MAX_QUANTITY, min, max);
  const set = (n: number) => onChange(clampQuantity(n, min, max));
  const commit = () => {
    if (draft === null) return;
    set(Number(draft));
    setDraft(null);
  };
  const button =
    "inline-flex h-11 w-11 items-center justify-center text-foreground transition-colors hover:bg-secondary disabled:opacity-40";

  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      className={cn("inline-flex items-center overflow-hidden rounded-xl border border-border bg-card", className)}
    >
      <button type="button" className={button} onClick={() => set(value - min)} disabled={value <= min} aria-label="Decrease quantity">
        <Minus className="h-4 w-4" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={top}
        step={min}
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        }}
        aria-label="Quantity"
        className="h-11 w-14 border-x border-border bg-transparent text-center text-sm font-semibold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className={button} onClick={() => set(value + min)} disabled={value >= top} aria-label="Increase quantity">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
