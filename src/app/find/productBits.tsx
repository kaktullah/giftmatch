"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { CATEGORY_EMOJI, CATEGORY_TINT, TAG_EMOJI } from "./labels";

export function sendFeedback(requestId: string | null, productId: string, type: "click" | "more_like_this" | "not_this") {
  if (!requestId) return;
  // keepalive lets the request finish even when the user leaves for the shop.
  fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId, productId, type }),
    keepalive: true,
  }).catch(() => {});
}

export function formatPrice(eur: number): { whole: string; cents: string } {
  const [whole, cents] = eur.toFixed(2).split(".");
  return { whole, cents };
}

export function Price({ p, large, className = "" }: { p: Product; large?: boolean; className?: string }) {
  const price = formatPrice(p.priceEur);
  return (
    <div className={`flex items-baseline gap-2 ${className}`}>
      <span className={`font-extrabold tracking-tight ${large ? "text-3xl" : "text-2xl"}`}>
        {p.priceIsApproximate && <span className="mr-0.5 text-base font-semibold text-muted">≈</span>}€{price.whole}
        <sup className="text-xs font-bold">{price.cents === "00" ? "" : `,${price.cents}`}</sup>
      </span>
      <span className="text-sm text-muted">at {p.store}</span>
    </div>
  );
}

/** Picture for a product without a photo: a specific icon from its tags, else its category icon. */
export function productEmoji(p: Product): string {
  for (const t of p.tags) if (TAG_EMOJI[t]) return TAG_EMOJI[t];
  return CATEGORY_EMOJI[p.category] ?? "🎁";
}

export function ProductImage({ p, size }: { p: Product; size: "large" | "card" | "thumb" | "mini" }) {
  const large = size === "large";
  const [broken, setBroken] = useState(false);
  const photo = p.imageUrl && !broken ? p.imageUrl : null;
  const box = {
    large: "aspect-[4/3] md:aspect-auto md:h-full md:min-h-80",
    card: "hidden aspect-[4/3] sm:flex",
    thumb: "h-24 w-24 shrink-0 rounded-btn border border-line sm:hidden",
    mini: "h-16 w-16 shrink-0 rounded-btn border border-line",
  }[size];
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${
        photo ? "bg-white" : `bg-gradient-to-br ${CATEGORY_TINT[p.category] ?? "from-neutral-100 to-neutral-200"}`
      } ${box}`}
      aria-hidden
    >
      {photo ? (
        // Shown straight from the shop's own image server; we never copy the photo.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className={`absolute inset-0 h-full w-full object-contain ${size === "thumb" || size === "mini" ? "p-1.5" : "p-6"}`}
        />
      ) : (
        <span className={`drop-shadow-md ${large ? "text-8xl" : size === "mini" ? "text-3xl" : size === "thumb" ? "text-5xl" : "text-6xl"}`}>{productEmoji(p)}</span>
      )}
    </div>
  );
}

