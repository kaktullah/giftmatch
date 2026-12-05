import Link from "next/link";

/** GiftMatch logo. The site's colours in globals.css come from it. */

/** A gift tag with a tick: "the gift that matches". */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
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

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-1.5" aria-label="GiftMatch home">
      <LogoMark />
      <span className="font-display text-xl font-extrabold tracking-tight">
        gift<span className="text-brand">match</span>
      </span>
    </Link>
  );
}
