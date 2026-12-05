import type { Product } from "@/lib/types";

const HERO_IDS = [
  "catalog-fujifilm-instax-mini-12",
  "catalog-hario-v60-ceramic-dripper-size-02",
  "catalog-wilson-pro-staff-padel-racket",
  "catalog-lego-botanicals-tiny-plants-10329",
];
const FOR = ["For the friend who films everything", "For the coffee nerd", "For the padel addict", "For the plant lover"];
const TILT = ["-rotate-3", "rotate-2 translate-y-6", "rotate-2 -translate-y-2", "-rotate-2 translate-y-4"];

/** Hero: four real products from the catalog, shown like a pinboard of matches. */
export function HeroArt({ products }: { products: Product[] }) {
  const picks = HERO_IDS.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p?.imageUrl);
  return (
    <div className="relative mx-auto w-full max-w-[420px]" aria-hidden>
      <div className="absolute inset-4 -z-10 rounded-card bg-brand-soft" />
      <div className="grid grid-cols-2 gap-4 p-2">
        {picks.map((p, i) => (
          <figure key={p.id} className={`flex flex-col overflow-hidden rounded-card border border-line bg-surface shadow-lg ${TILT[i]}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.imageUrl!} alt="" referrerPolicy="no-referrer" className="aspect-square w-full bg-white object-contain p-3" />
            <figcaption className="flex flex-col gap-0.5 border-t border-line px-3 py-2">
              <span className="text-[11px] font-medium leading-tight text-muted">{FOR[i]}</span>
              <span className="flex items-center justify-between text-sm font-bold">
                €{p.priceEur}
                <span className="rounded-btn bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent-ink">match</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
