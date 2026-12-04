"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export { inputClass, primaryButton, secondaryButton } from "./styles";

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
        selected
          ? "border-brand bg-brand-soft text-brand"
          : "border-line bg-surface text-ink hover:border-muted"
      }`}
    >
      {selected && <span aria-hidden>✓</span>}
      {children}
    </button>
  );
}

/** A big tappable tile with an icon, used for the most important choices. */
export function OptionCard({
  selected,
  onClick,
  icon,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  icon: string;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 px-2 py-3 text-center text-sm font-medium transition ${
        selected ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface hover:border-muted"
      }`}
    >
      <span className="text-3xl leading-none" aria-hidden>{icon}</span>
      <span className="leading-tight">{label}</span>
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-semibold">{label}</span>
      {hint && <span className="-mt-1.5 text-sm text-muted">{hint}</span>}
      {children}
    </div>
  );
}

export function StyleSlider({
  left,
  right,
  value,
  onChange,
}: {
  left: string;
  right: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-line bg-surface p-4">
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={`${left} to ${right}`}
        className="w-full accent-brand"
      />
      <div className="flex justify-between text-sm font-medium">
        <span>{left}</span>
        <span>{right}</span>
      </div>
    </div>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-base text-brand-ink" aria-hidden>
        🎁
      </span>
      GiftMatch
    </Link>
  );
}

/** Top bar shown on every page, like a shop header. */
export function SiteHeader({ right }: { right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Logo />
        {right}
      </div>
    </header>
  );
}
