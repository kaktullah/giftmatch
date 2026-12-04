/** Hero illustration: a gift box with a few example "match" cards around it. No product photos. */
export function HeroArt() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[340px]" aria-hidden>
      <div className="absolute inset-6 rounded-full bg-brand-soft" />
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full drop-shadow-xl">
        {/* box */}
        <rect x="45" y="92" width="110" height="80" rx="8" fill="var(--brand)" />
        <rect x="38" y="72" width="124" height="28" rx="7" fill="var(--brand-hover)" />
        {/* ribbon */}
        <rect x="92" y="72" width="16" height="100" fill="#ffd166" />
        <rect x="45" y="118" width="110" height="12" fill="#ffd166" opacity="0.9" />
        {/* bow */}
        <path d="M100 72 C 80 40, 52 52, 66 70 C 74 80, 92 76, 100 72 Z" fill="#ffd166" />
        <path d="M100 72 C 120 40, 148 52, 134 70 C 126 80, 108 76, 100 72 Z" fill="#ffd166" />
        <circle cx="100" cy="72" r="8" fill="#f4b400" />
        {/* sparkles */}
        <path d="M30 40 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z" fill="#ffd166" />
        <path d="M170 30 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z" fill="var(--brand)" />
        <path d="M172 150 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" fill="#ffd166" />
      </svg>
      <MiniCard className="left-0 top-[18%] -rotate-6" icon="☕" title="Coffee grinder" price="€70" />
      <MiniCard className="right-0 top-[44%] rotate-3" icon="🎾" title="Padel bag" price="€60" />
      <MiniCard className="bottom-[4%] left-[8%] -rotate-2" icon="📚" title="Cookbook" price="€25" />
    </div>
  );
}

function MiniCard({ className, icon, title, price }: { className: string; icon: string; title: string; price: string }) {
  return (
    <div className={`absolute flex items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 shadow-lg ${className}`}>
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-xl">{icon}</span>
      <span className="flex flex-col leading-tight">
        <span className="text-xs font-semibold">{title}</span>
        <span className="text-xs">
          <span className="font-bold text-brand">{price}</span>
          <span className="text-success"> · 9/10 fit</span>
        </span>
      </span>
    </div>
  );
}
