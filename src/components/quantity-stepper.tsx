"use client";

import { Minus, Plus } from "lucide-react";
import { MAX_QUANTITY } from "@/lib/cart";
import { cn } from "@/lib/utils";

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
  const top = Math.max(min, Math.min(MAX_QUANTITY, max));
  const set = (n: number) => onChange(Math.min(top, Math.max(min, Math.floor(n) || min)));
  const button =
    "inline-flex h-11 w-11 items-center justify-center text-foreground transition-colors hover:bg-secondary disabled:opacity-40";

  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      className={cn("inline-flex items-center overflow-hidden rounded-xl border border-border bg-card", className)}
    >
      <button type="button" className={button} onClick={() => set(value - 1)} disabled={value <= min} aria-label="Decrease quantity">
        <Minus className="h-4 w-4" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={top}
        value={value}
        onChange={(e) => set(Number(e.target.value))}
        aria-label="Quantity"
        className="h-11 w-14 border-x border-border bg-transparent text-center text-sm font-semibold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className={button} onClick={() => set(value + 1)} disabled={value >= top} aria-label="Increase quantity">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
