import { cn } from "@/lib/utils";
import Image from "next/image";
import { ASSETS } from "@/lib/assets";

// Official SBM Fabrics Hub woven emblem (transparent, trimmed to the artwork).
export function BrandMark({ className }: { className?: string }) {
  return (
    <Image
      src={ASSETS.logo}
      alt="SBM Fabrics Hub logo — Ankara, Aso-ebi and premium fabric store in Nigeria"
      className={cn("h-9 w-9 object-contain", className)}
      width={64}
      height={64}
      loading="eager"
      decoding="async"
    />
  );
}