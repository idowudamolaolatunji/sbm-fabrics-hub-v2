"use client";

import { Input } from "@/components/ui/input";
import { formatNairaInput, parseNairaInput } from "@/lib/price";

/** A whole-naira amount box that shows "₦1,500,000" as the admin types. */
export function NairaInput({
  value,
  onValueChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  value: number | null;
  onValueChange: (value: number | null) => void;
}) {
  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={formatNairaInput(value)}
      onChange={(e) => onValueChange(parseNairaInput(e.target.value))}
    />
  );
}
