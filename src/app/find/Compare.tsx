"use client";

import { useEffect, useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { ProductImage, sendFeedback } from "./productBits";

interface Alternative {
  product: Product;
  similarity: number;
}

type SortKey = "similar" | "price" | "rating";

function euro(n: number): string {
  return `€${Math.round(n)}`;
}

/** "€40 cheaper" / "€20 more" / "Same price", next to the product the user liked. */
function PriceDiff({ price, liked }: { price: number; liked: number }) {
  const diff = Math.round(price - liked);
  if (Math.abs(diff) < 1) return <span className="text-xs font-semibold text-muted">Same price</span>;
  return diff < 0 ? (
    <span className="rounded-btn bg-success-soft px-1.5 py-0.5 text-xs font-bold text-success">{euro(-diff)} cheaper</span>
  ) : (
    <span className="text-xs font-semibold text-muted">{euro(diff)} more</span>
  );
}

/** Real review score when a store feed gave one; otherwise an honest link to the store's reviews. */
function Reviews({ p }: { p: Product }) {
  if (p.rating && p.rating.count > 0) {
    const full = Math.round(p.rating.stars);
    return (
      <span className="text-sm">
        <span className="text-accent" aria-hidden>
          {"★".repeat(full)}
          <span className="text-line">{"★".repeat(5 - full)}</span>
        </span>{" "}
        <span className="font-semibold">{p.rating.stars.toFixed(1)}</span>{" "}
        <span className="text-muted">
          ({p.rating.count.toLocaleString("en-GB")} reviews at {p.rating.source})
        </span>
      </span>
    );
  }
  return (
    <span className="text-sm text-muted">
      No review score yet ·{" "}
      <a href={p.url} target="_blank" rel="noopener noreferrer" className="font-medium text-brand underline underline-offset-2">
        read reviews at {p.store}
      </a>
    </span>
  );
}

function Row({
  p,
  liked,
  badges,
  overBudget,
  requestId,
}: {
  p: Product;
  liked: Product;
  badges: string[];
  overBudget: boolean;
  requestId: string | null;
}) {
  const isLiked = p.id === liked.id;
  return (
    <li className={`flex gap-3 rounded-card border p-3 ${isLiked ? "border-2 border-brand bg-brand-soft" : "border-line bg-surface"}`}>
      <ProductImage p={p} size="mini" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap gap-1">
          {isLiked && <span className="rounded-btn bg-brand px-2 py-0.5 text-[11px] font-bold uppercase text-brand-ink">👍 You liked</span>}
          {badges.map((b) => (
            <span key={b} className="rounded-btn bg-accent-soft px-2 py-0.5 text-[11px] font-bold uppercase text-accent-ink">
              {b}
            </span>
          ))}
        </div>
        <p className="line-clamp-2 font-semibold leading-snug">{p.title}</p>
        <p className="text-xs text-muted">
          {p.brand} · {p.store}
        </p>
        <Reviews p={p} />
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 text-right">
        <span className="text-lg font-extrabold">
          {p.priceIsApproximate && <span className="text-sm font-semibold text-muted">≈</span>}
          {euro(p.priceEur)}
        </span>
        {!isLiked && <PriceDiff price={p.priceEur} liked={liked.priceEur} />}
        {overBudget && <span className="text-xs font-semibold text-muted">Over your budget</span>}
        <a
          href={p.url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={() => sendFeedback(requestId, p.id, "click")}
          className="mt-auto rounded-btn border border-brand px-3 py-1 text-sm font-semibold text-brand hover:bg-brand-soft"
        >
          View →
        </a>
      </div>
    </li>
  );
}

/**
 * Side-by-side view of the product the user liked and other products of the
 * same kind, compared on price and, when a store feed provides them, reviews.
 */
export function CompareSheet({
  product,
  country,
  budgetMaxEur,
  requestId,
  onClose,
}: {
  product: Product;
  country: string;
  budgetMaxEur: number;
  requestId: string | null;
  onClose: () => void;
}) {
  const [alts, setAlts] = useState<Alternative[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [sort, setSort] = useState<SortKey>("similar");

  useEffect(() => {
    let live = true;
    setAlts(null);
    setFailed(false);
    fetch(`/api/similar?id=${encodeURIComponent(product.id)}&country=${country}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: { alternatives: Alternative[] }) => live && setAlts(data.alternatives))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [product.id, country]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const rows = useMemo(() => {
    const all = [product, ...(alts ?? []).map((a) => a.product)];
    const order = new Map(all.map((p, i) => [p.id, i]));
    if (sort === "price") return [...all].sort((a, b) => a.priceEur - b.priceEur);
    if (sort === "rating")
      return [...all].sort((a, b) => (b.rating?.stars ?? -1) - (a.rating?.stars ?? -1) || order.get(a.id)! - order.get(b.id)!);
    return all;
  }, [product, alts, sort]);

  const cheapest = rows.length > 1 ? rows.reduce((m, p) => (p.priceEur < m.priceEur ? p : m)) : null;
  const rated = rows.filter((p) => p.rating && p.rating.count > 0);
  const bestRated = rated.length > 1 ? rated.reduce((m, p) => (p.rating!.stars > m.rating!.stars ? p : m)) : null;
  const sorts: [SortKey, string][] = [
    ["similar", "Most similar"],
    ["price", "Lowest price"],
    ...(rated.length > 0 ? ([["rating", "Best reviews"]] as [SortKey, string][]) : []),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-card bg-page shadow-xl sm:rounded-card"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line bg-surface px-4 py-3">
          <div>
            <h2 id="compare-title" className="text-lg font-extrabold">
              ⚖️ Compare similar options
            </h2>
            <p className="text-sm text-muted">Other products of the same kind, by price and reviews.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-btn border border-line px-3 py-1 text-sm font-medium">
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-3 overflow-y-auto p-4">
          {alts && alts.length > 0 && (
            <div className="flex flex-wrap gap-2 text-sm" role="group" aria-label="Sort">
              {sorts.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSort(key)}
                  aria-pressed={sort === key}
                  className={`rounded-btn border px-3 py-1 font-medium ${
                    sort === key ? "border-brand bg-brand text-brand-ink" : "border-line bg-surface hover:border-muted"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <ul className="flex flex-col gap-2">
            {rows.map((p) => {
              const badges: string[] = [];
              if (cheapest && p.id === cheapest.id) badges.push("Lowest price");
              if (bestRated && p.id === bestRated.id) badges.push("Best reviews");
              return (
                <Row key={p.id} p={p} liked={product} badges={badges} overBudget={p.priceEur > budgetMaxEur} requestId={requestId} />
              );
            })}
          </ul>

          {!alts && !failed && <p className="py-4 text-center text-sm text-muted">Looking for similar products…</p>}
          {failed && <p className="py-4 text-center text-sm text-muted">Couldn’t load similar products. Please try again.</p>}
          {alts && alts.length === 0 && (
            <p className="rounded-btn border border-line bg-surface px-3 py-3 text-center text-sm text-muted">
              We don’t have other products of this kind yet.
            </p>
          )}

          <p className="text-xs text-muted">
            Prices are approximate, check the price at the store. Review scores appear only when a store shares them with us. We never make
            them up.
          </p>
        </div>
      </div>
    </div>
  );
}
