"use client";

import { useState } from "react";
import type { Recommendation } from "@/lib/demoRecommend";
import type { Product } from "@/lib/types";
import type { Intake } from "@/lib/intake";
import { SiteHeader } from "@/components/ui";
import { buyOptions } from "@/lib/filters";
import { findStoreUrl } from "@/lib/stores";
import type { ApiResult } from "./Wizard";
import { CATEGORY_EMOJI, CATEGORY_LABELS, TAG_EMOJI, CATEGORY_TINT, OCCASION_ICONS, OCCASION_LABELS, RELATIONSHIP_LABELS } from "./labels";

function sendFeedback(requestId: string | null, productId: string, type: "click" | "more_like_this" | "not_this") {
  if (!requestId) return;
  // keepalive lets the request finish even when the user leaves for the shop.
  fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId, productId, type }),
    keepalive: true,
  }).catch(() => {});
}

/** Rough arrival date from the store's usual delivery time. */
function expectedArrival(deliveryDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + deliveryDays);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1); // no Sunday delivery
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

function formatPrice(eur: number): { whole: string; cents: string } {
  const [whole, cents] = eur.toFixed(2).split(".");
  return { whole, cents };
}

function Price({ p, large, className = "" }: { p: Product; large?: boolean; className?: string }) {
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
function productEmoji(p: Product): string {
  for (const t of p.tags) if (TAG_EMOJI[t]) return TAG_EMOJI[t];
  return CATEGORY_EMOJI[p.category] ?? "🎁";
}

function ProductImage({ rec, size }: { rec: Recommendation; size: "large" | "card" | "thumb" }) {
  const p = rec.product;
  const large = size === "large";
  const [broken, setBroken] = useState(false);
  const photo = p.imageUrl && !broken ? p.imageUrl : null;
  const box = {
    large: "aspect-[4/3] md:aspect-auto md:h-full md:min-h-80",
    card: "hidden aspect-[4/3] sm:flex",
    thumb: "h-24 w-24 shrink-0 rounded-btn border border-line sm:hidden",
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
          className={`absolute inset-0 h-full w-full object-contain ${size === "thumb" ? "p-1.5" : "p-6"}`}
        />
      ) : (
        <span className={`drop-shadow-md ${large ? "text-8xl" : size === "thumb" ? "text-5xl" : "text-6xl"}`}>{productEmoji(p)}</span>
      )}
    </div>
  );
}

function ProductCard({
  rec,
  requestId,
  onMore,
  onNot,
  disabled,
  badge,
  large,
  how,
}: {
  how: { online: boolean; inStore: boolean };
  rec: Recommendation;
  requestId: string | null;
  onMore: () => void;
  onNot: () => void;
  disabled: boolean;
  badge?: { text: string; className: string };
  large?: boolean;
}) {
  const p = rec.product;
  return (
    <article
      className={`relative flex overflow-hidden rounded-card border bg-surface shadow-sm transition hover:shadow-md ${
        large ? "flex-col border-2 border-brand md:grid md:grid-cols-2" : "flex-col border-line"
      }`}
    >
      {badge && (
        <span className={`absolute left-3 top-3 z-10 rounded-btn px-3 py-1 text-xs font-bold uppercase tracking-wide shadow ${badge.className}`}>
          {badge.text}
        </span>
      )}
      <ProductImage rec={rec} size={large ? "large" : "card"} />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex gap-3">
          {!large && <ProductImage rec={rec} size="thumb" />}
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">
              {CATEGORY_LABELS[p.category] ?? p.category} · {p.brand}
            </span>
            <h3 className={`font-bold leading-snug ${large ? "text-xl" : "line-clamp-2"}`}>{p.title}</h3>
            {!large && <Price p={p} className="sm:hidden" />}
          </div>
        </div>

        <Price p={p} large={large} className={large ? "" : "hidden sm:flex"} />
        <p className="rounded-btn bg-brand-soft px-3 py-2 text-sm">
          <span className="font-semibold text-brand">Why it fits: </span>
          {rec.reason}
        </p>

        <div className="flex flex-col gap-1 text-sm font-medium">
          {how.inStore && <p className="text-success">🏬 Available in {p.store} shops</p>}
          {how.online ? (
            <p className="text-success">🚚 Delivered around {expectedArrival(p.deliveryDays)}</p>
          ) : (
            <p className="text-muted">🚚 Delivery would be too late, so buy it in a shop</p>
          )}
        </div>

        <div className="mt-auto flex flex-col gap-2 pt-1">
          {how.inStore && (
            <a
              href={findStoreUrl(p.store)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => sendFeedback(requestId, p.id, "click")}
              className={`rounded-btn px-4 py-3 text-center font-semibold transition ${
                how.online ? "border border-brand text-brand hover:bg-brand-soft" : "bg-brand text-brand-ink hover:bg-brand-hover"
              }`}
            >
              📍 Find a shop nearby
            </a>
          )}
          <a
            href={p.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={() => sendFeedback(requestId, p.id, "click")}
            className={
              how.online
                ? "rounded-btn bg-brand px-4 py-3 text-center font-semibold text-brand-ink transition hover:bg-brand-hover"
                : "text-center text-sm font-medium text-muted underline underline-offset-4"
            }
          >
            {how.online ? `Order at ${p.store} →` : `See it on ${p.store}'s website`}
          </a>
          <div className="flex gap-2 text-sm">
            <button
              type="button"
              disabled={disabled}
              onClick={onMore}
              className="flex-1 rounded-btn border border-line px-3 py-2 font-medium transition hover:border-muted disabled:opacity-50"
            >
              👍 More like this
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onNot}
              className="flex-1 rounded-btn border border-line px-3 py-2 font-medium transition hover:border-muted disabled:opacity-50"
            >
              👎 Not this
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function Results({
  result,
  intake,
  loading,
  error,
  onFeedback,
  onRestart,
}: {
  result: ApiResult;
  intake: Intake;
  loading: boolean;
  error?: string | null;
  onFeedback: (f: { liked: string[]; disliked: string[] }) => void;
  onRestart: () => void;
}) {
  const [liked, setLiked] = useState<string[]>([]);
  const [disliked, setDisliked] = useState<string[]>([]);

  const more = (id: string) => {
    sendFeedback(result.requestId, id, "more_like_this");
    const next = [...new Set([...liked, id])];
    setLiked(next);
    onFeedback({ liked: next, disliked });
  };
  const not = (id: string) => {
    sendFeedback(result.requestId, id, "not_this");
    const next = [...new Set([...disliked, id])];
    setDisliked(next);
    onFeedback({ liked: liked.filter((x) => x !== id), disliked: next });
  };

  const [top, ...rest] = result.items;
  const how = (rec: Recommendation) => buyOptions(rec.product, intake.country, intake.neededBy);
  const inShops = rest.filter((rec) => how(rec).inStore);
  const onlineOnly = rest.filter((rec) => !how(rec).inStore);
  const who = (RELATIONSHIP_LABELS[intake.relationship] ?? "them").toLowerCase();
  const neededBy = new Date(intake.neededBy).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const count = result.items.length + (result.wildcard ? 1 : 0);

  const card = (rec: Recommendation, extra?: { badge?: { text: string; className: string }; large?: boolean }) => (
    <ProductCard
      key={rec.product.id}
      rec={rec}
      requestId={result.requestId}
      disabled={loading}
      onMore={() => more(rec.product.id)}
      onNot={() => not(rec.product.id)}
      how={how(rec)}
      {...extra}
    />
  );

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        right={
          <button type="button" onClick={onRestart} className="rounded-btn border border-line px-4 py-1.5 text-sm font-medium hover:border-muted">
            ↺ Start over
          </button>
        }
      />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            {count} gift ideas for your {who}
          </h1>
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="rounded-btn border border-line bg-surface px-3 py-1">
              {OCCASION_ICONS[intake.occasion]} {OCCASION_LABELS[intake.occasion]}
            </span>
            <span className="rounded-btn border border-line bg-surface px-3 py-1">
              💶 {intake.budgetMinEur > 0 ? `€${intake.budgetMinEur} – ` : "up to "}€{intake.budgetMaxEur}
            </span>
            <span className="rounded-btn border border-line bg-surface px-3 py-1">📅 needed by {neededBy}</span>
          </div>
          <p className="text-xs text-muted">
            {result.mode === "ai"
              ? ""
              : result.limited
                ? "Our AI is taking a short break, so these ideas are matched by simple rules. "
                : "Demo mode: ideas are matched by simple rules, without AI. "}
            Prices are approximate, check the price at the store.
          </p>
          {error && (
            <p role="alert" className="rounded-btn border border-line bg-surface px-3 py-2 text-sm font-semibold">
              {error}
            </p>
          )}
        </div>

        {!top ? (
          <div className="flex flex-col items-center gap-3 rounded-card border border-line bg-surface p-8 text-center">
            <span className="text-5xl" aria-hidden>🤔</span>
            <p className="font-semibold">No gifts match all your answers yet.</p>
            <p className="text-sm text-muted">Try a wider budget, a later date or fewer things to avoid.</p>
            <button type="button" onClick={onRestart} className="rounded-btn bg-brand px-6 py-3 font-semibold text-brand-ink">
              Change my answers
            </button>
          </div>
        ) : (
          <div className={`flex flex-col gap-6 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
            {card(top, { large: true, badge: { text: "★ Top pick", className: "bg-accent text-accent-ink" } })}

            {inShops.length > 0 && (
              <section className="flex flex-col gap-3">
                <div>
                  <h2 className="text-xl font-bold">🏬 Buy it in a shop</h2>
                  <p className="text-sm text-muted">See it in person and take it home the same day. Most can be ordered online too.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{inShops.map((rec) => card(rec))}</div>
              </section>
            )}

            {onlineOnly.length > 0 && (
              <section className="flex flex-col gap-3">
                <div>
                  <h2 className="text-xl font-bold">📦 Order online</h2>
                  <p className="text-sm text-muted">Only sold online. Delivered before your date.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{onlineOnly.map((rec) => card(rec))}</div>
              </section>
            )}

            {result.wildcard && (
              <section className="flex flex-col gap-3">
                <h2 className="text-xl font-bold">🎲 Feeling adventurous?</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {card(result.wildcard, { badge: { text: "Surprise pick", className: "bg-accent-soft text-accent-ink border border-accent" } })}
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
