"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const PAGE_SIZE = 20;

/** Client-side paging for admin lists. Goes back to page 1 whenever `resetKey` changes (e.g. a filter). */
export function usePaged<T>(items: T[], resetKey?: unknown, pageSize = PAGE_SIZE) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [resetKey]);

  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pages); // stays valid after deletes shrink the list
  const start = (current - 1) * pageSize;
  return { page: current, pages, setPage, start, total: items.length, pageSize, items: items.slice(start, start + pageSize) };
}

export function Pager({
  page, pages, setPage, start, total, pageSize,
}: Pick<ReturnType<typeof usePaged>, "page" | "pages" | "setPage" | "start" | "total" | "pageSize">) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>
        Showing {start + 1}–{Math.min(start + pageSize, total)} of {total}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" className="min-h-11 sm:min-h-9" onClick={() => setPage(page - 1)} disabled={page <= 1}>
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>
        <span className="px-1 tabular-nums">Page {page} of {pages}</span>
        <Button variant="outline" size="sm" className="min-h-11 sm:min-h-9" onClick={() => setPage(page + 1)} disabled={page >= pages}>
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}

/** List thumbnail with a "no image" fallback. */
export function Thumb({ src, alt = "", className }: { src: string | null | undefined; alt?: string; className?: string }) {
  return (
    <div className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
      ) : (
        <span role="img" className="flex flex-col items-center gap-0.5 text-muted-foreground" aria-label="No image">
          <ImageOff className="h-4 w-4" aria-hidden />
          <span className="text-[9px] leading-none">No image</span>
        </span>
      )}
    </div>
  );
}
