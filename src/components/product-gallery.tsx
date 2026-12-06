"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Expand } from "lucide-react";
import "photoswipe/style.css";
import { canOptimize } from "@/lib/image";

/** An image's real size; PhotoSwipe needs it to zoom (a portrait guess if it won't load). */
function naturalSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 1200, height: 1500 });
    img.src = src;
  });
}

/**
 * The product page's photos: the selected one large, thumbnails underneath when
 * there's more than one. Tapping the large photo opens PhotoSwipe full screen to
 * swipe between them and pinch or scroll to zoom into the fabric.
 * `overlay` sits on the large photo (the category badge).
 */
export function ProductGallery({ images, alt, overlay }: { images: string[]; alt: string; overlay?: ReactNode }) {
  const [active, setActive] = useState(0);
  const [opening, setOpening] = useState(false);
  const current = images[Math.min(active, images.length - 1)];

  async function openViewer(index: number) {
    if (opening) return;
    setOpening(true);
    try {
      const [{ default: PhotoSwipe }, sizes] = await Promise.all([
        import("photoswipe"),
        Promise.all(images.map(naturalSize)),
      ]);
      const pswp = new PhotoSwipe({
        dataSource: images.map((src, i) => ({ src, ...sizes[i], alt })),
        index,
        bgOpacity: 0.92,
        showHideAnimationType: "fade",
        // Lets the photo zoom to its full resolution, past "fit to screen".
        secondaryZoomLevel: 2,
        maxZoomLevel: 4,
      });
      // Keep the page in step with the photo they swiped to.
      pswp.on("change", () => setActive(pswp.currIndex));
      pswp.init();
    } finally {
      setOpening(false);
    }
  }

  return (
    <div>
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[var(--indigo-deep)] shadow-[var(--shadow-card)]">
        <button
          type="button"
          onClick={() => openViewer(active)}
          aria-label={`View ${alt} full screen${images.length > 1 ? `, photo ${active + 1} of ${images.length}` : ""}`}
          className="group absolute inset-0 cursor-zoom-in"
        >
          <Image
            key={current}
            src={current}
            alt={alt}
            fill
            priority={active === 0}
            sizes="(min-width: 1152px) 540px, (min-width: 768px) 50vw, 100vw"
            unoptimized={!canOptimize(current)}
            className="h-full w-full object-cover"
          />
          <span className="absolute bottom-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-background/90 text-primary shadow-sm transition-transform group-hover:scale-105">
            <Expand className="h-4 w-4" />
          </span>
        </button>
        {overlay}
      </div>

      {images.length > 1 && (
        <div className="mt-3 flex gap-3" role="group" aria-label="Product photos">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1} of ${images.length}`}
              aria-pressed={i === active}
              className={`relative aspect-[4/5] w-20 overflow-hidden rounded-lg bg-[var(--indigo-deep)] ring-offset-2 ring-offset-background transition ${
                i === active ? "ring-2 ring-primary" : "opacity-70 hover:opacity-100"
              }`}
            >
              <Image
                src={src}
                alt=""
                fill
                sizes="80px"
                unoptimized={!canOptimize(src)}
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
