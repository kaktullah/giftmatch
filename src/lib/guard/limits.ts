import { createHash } from "node:crypto";
import type { CounterStore } from "./store";

/**
 * Abuse limits for the search endpoint. Defaults are deliberately small and
 * can be changed with environment variables on Vercel without a code change.
 */
export interface Limits {
  /** Any search (AI or demo) per visitor per 10 minutes. Above this: "slow down" error. */
  searchesPer10Min: number;
  /** AI searches per visitor per hour. Above this: simple (demo) results. */
  aiPerVisitorPerHour: number;
  /** AI searches per visitor per day. Above this: simple (demo) results. */
  aiPerVisitorPerDay: number;
  /** AI searches per day for the whole site. Above this: everyone gets demo results until tomorrow. */
  aiSearchesPerDay: number;
  /** Euros of AI cost per day for the whole site. Above this: demo results until tomorrow. */
  aiBudgetEurPerDay: number;
}

function num(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v >= 0 && process.env[name]?.trim() ? v : fallback;
}

export function limitsFromEnv(): Limits {
  return {
    searchesPer10Min: num("LIMIT_SEARCHES_PER_10_MIN", 20),
    aiPerVisitorPerHour: num("LIMIT_AI_PER_VISITOR_PER_HOUR", 12),
    aiPerVisitorPerDay: num("LIMIT_AI_PER_VISITOR_PER_DAY", 30),
    aiSearchesPerDay: num("LIMIT_AI_SEARCHES_PER_DAY", 300),
    aiBudgetEurPerDay: num("LIMIT_AI_BUDGET_EUR_PER_DAY", 3),
  };
}

/** The visitor's IP address as Vercel reports it. Never stored. */
export function clientIp(headers: Headers): string | undefined {
  return (
    headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    undefined
  );
}

/**
 * Anonymous visitor id: a hash of the IP address, so raw IPs are never stored.
 * On Vercel the first x-forwarded-for entry is set by Vercel itself and can't be spoofed.
 */
export function visitorId(headers: Headers): string {
  const ip = clientIp(headers) ?? "unknown";
  const salt = process.env.VISITOR_SALT ?? "giftmatch";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 24);
}

export type Decision =
  | { action: "block"; reason: "too_many_searches"; retryAfterSec: number }
  | { action: "ai" }
  | { action: "demo"; reason: "no_api_key" | "visitor_ai_limit" | "daily_ai_limit" | "daily_budget" | "limits_unavailable" };

function day(now: Date) {
  return now.toISOString().slice(0, 10);
}

/**
 * Decides what one search may do. Counts the search as it goes, so call it
 * exactly once per request. If the store fails we stay safe: no AI.
 */
export async function decideSearch(
  store: CounterStore,
  visitor: string,
  wantsAi: boolean,
  limits: Limits,
  now = new Date(),
): Promise<Decision> {
  const t = now.getTime();
  const tenMin = Math.floor(t / 600_000);
  try {
    const recent = await store.incr(`rl:any:${visitor}:${tenMin}`, 1, 660);
    if (recent > limits.searchesPer10Min) {
      return { action: "block", reason: "too_many_searches", retryAfterSec: Math.ceil((600_000 - (t % 600_000)) / 1000) };
    }
    if (!wantsAi) return { action: "demo", reason: "no_api_key" };

    const d = day(now);
    const [spent, globalCount] = await Promise.all([store.get(`rl:cost:${d}`), store.get(`rl:ai:${d}`)]);
    if (spent >= limits.aiBudgetEurPerDay) return { action: "demo", reason: "daily_budget" };
    if (globalCount >= limits.aiSearchesPerDay) return { action: "demo", reason: "daily_ai_limit" };

    const hour = Math.floor(t / 3_600_000);
    const [perHour, perDay] = await Promise.all([
      store.incr(`rl:aih:${visitor}:${hour}`, 1, 3700),
      store.incr(`rl:aid:${visitor}:${d}`, 1, 90_000),
    ]);
    if (perHour > limits.aiPerVisitorPerHour || perDay > limits.aiPerVisitorPerDay) {
      return { action: "demo", reason: "visitor_ai_limit" };
    }
    await store.incr(`rl:ai:${d}`, 1, 90_000);
    return { action: "ai" };
  } catch (err) {
    console.warn("[limits] counter store failed; AI switched off for this request", err);
    return { action: "demo", reason: "limits_unavailable" };
  }
}

/** Adds the real cost of an AI search to today's total. Never throws. */
export async function recordAiCost(store: CounterStore, eur: number, now = new Date()): Promise<void> {
  if (!(eur > 0)) return;
  try {
    await store.incr(`rl:cost:${day(now)}`, Number(eur.toFixed(6)), 90_000);
  } catch (err) {
    console.warn("[limits] could not record AI cost", err);
  }
}
