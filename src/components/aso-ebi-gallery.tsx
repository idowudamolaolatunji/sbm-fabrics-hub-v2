// Cinematic, editorial Aso-ebi gallery shown at the top of the Aso-ebi shop tab.
// A compact, fashion-spread grid on desktop and a single stacked column on
// mobile, using real coordinated-group styling photos (WebP).
import Image from "next/image";
import { ASSETS } from "@/lib/assets";

type GallerySlot = {
  src: string;
  alt: string;
  /** Tailwind grid placement for the desktop editorial layout. */
  area: string;
};

const SLOTS: GallerySlot[] = [
  { src: ASSETS.asoPurpleTrio, alt: "Family in coordinated purple Ankara Aso-ebi", area: "md:col-span-2 md:row-span-2" },
  { src: ASSETS.asoFloralTrio, alt: "Three women in matching floral lace Aso-ebi", area: "md:col-span-2 md:row-span-1" },
  { src: ASSETS.asoBrownMen, alt: "Three men in coordinated brown agbada Aso-ebi", area: "md:col-span-1 md:row-span-1" },
  { src: ASSETS.asoPurpleCouple, alt: "Couple in coordinated purple Aso-ebi outfits", area: "md:col-span-1 md:row-span-1" },
  { src: ASSETS.asoFloralDuo, alt: "Two women in matching floral Aso-ebi lace", area: "md:col-span-2 md:row-span-1" },
  { src: ASSETS.asoPurpleCandid, alt: "Family celebrating in purple Ankara Aso-ebi", area: "md:col-span-2 md:row-span-1" },
];

export function AsoEbiGallery() {
  return (
    <section className="mt-8" aria-labelledby="aso-ebi-experience-heading">
      {/* Heading block */}
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-primary/55">
          The Aso-ebi Experience
        </p>
        <h2
          id="aso-ebi-experience-heading"
          className="mx-auto mt-3 max-w-[16ch] font-serif text-[28px] font-medium italic leading-[1.15] text-primary md:text-[42px]"
        >
          One fabric. One occasion. One unforgettable celebration.
        </h2>
        <p className="mx-auto mt-4 max-w-[540px] text-[15px] leading-[1.75] text-muted-foreground">
          Aso-ebi is more than a dress code — it is a declaration that you arrived
          together. At SBM Fabrics Hub, we coordinate your group's fabric from
          choice to delivery, personally, on WhatsApp.
        </p>
      </div>

      {/* Editorial asymmetric gallery — compact cards */}
      <div className="mt-6 grid grid-cols-2 gap-2 md:mt-8 md:auto-rows-[130px] md:grid-cols-4 md:gap-3">
        {SLOTS.map((slot, i) => (
          <div
            key={i}
            className={`aso-fade-up ${slot.area} relative aspect-[3/4] overflow-hidden rounded-xl bg-secondary md:aspect-auto`}
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <Image
              src={slot.src}
              alt={slot.alt}
              fill
              sizes="(min-width: 768px) 50vw, 50vw"
              className="h-full w-full object-cover object-top"
            />
          </div>
        ))}
      </div>
    </section>
  );
}