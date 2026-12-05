import Link from "next/link";

/**
 * GiftMatch logos. Each one has a matching colour theme in globals.css.
 * While we choose, all three are rendered and CSS shows the one for the active theme.
 */

/** Pine: a gift tag with a tick, "the gift that matches". */
export function PineMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <g transform="rotate(-14 20 20)">
        <path d="M13 8h19a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H13L4 20z" fill="var(--brand)" />
        <circle cx="11.5" cy="20" r="2.6" fill="var(--page)" />
        <path d="M18 20.5l4.5 4.5 8.5-10" fill="none" stroke="var(--accent)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Berry: a ribbon bow whose loops form a heart. */
export function BerryMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <path d="M20 17C14 5 2 9 6.5 19 9 24.5 16 23 20 17z" fill="var(--brand)" />
      <path d="M20 17C26 5 38 9 33.5 19 31 24.5 24 23 20 17z" fill="var(--brand)" />
      <path d="M20 18l-7 15M20 18l7 15" stroke="var(--brand)" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="20" cy="17.5" r="3.6" fill="var(--accent)" />
    </svg>
  );
}

/** Cobalt: a square gift box with a sunny ribbon. */
export function CobaltMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect x="6" y="15" width="28" height="20" rx="2.5" fill="var(--brand)" />
      <rect x="4" y="10" width="32" height="7" rx="2" fill="var(--brand-hover)" />
      <rect x="17.5" y="10" width="5" height="25" fill="var(--accent)" />
      <path d="M20 10c-3-6-10-6-8-1.5C13 10.5 17 10.5 20 10zM20 10c3-6 10-6 8-1.5C27 10.5 23 10.5 20 10z" fill="var(--accent)" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="GiftMatch home">
      <span className="logo-pine flex items-center gap-1.5">
        <PineMark />
        <span className="font-display text-xl font-extrabold tracking-tight">
          gift<span className="text-brand">match</span>
        </span>
      </span>
      <span className="logo-berry flex items-center gap-1.5">
        <BerryMark />
        <span className="font-display text-xl font-bold">
          Gift<span className="italic text-brand">Match</span>
        </span>
      </span>
      <span className="logo-cobalt flex items-center gap-2">
        <CobaltMark />
        <span className="font-display text-lg font-black uppercase tracking-wide">
          Gift<span className="text-brand">Match</span>
        </span>
      </span>
    </Link>
  );
}
