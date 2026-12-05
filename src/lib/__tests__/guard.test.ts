import { describe, expect, it, vi } from "vitest";
import { FallbackStore, MemoryStore, RedisRestStore, type CounterStore } from "@/lib/guard/store";
import { decideSearch, recordAiCost, visitorId, type Limits } from "@/lib/guard/limits";
import { isCrossSite, readJsonLimited } from "@/lib/guard/request";

const limits: Limits = { searchesPer10Min: 5, aiPerVisitorPerHour: 3, aiPerVisitorPerDay: 4, aiSearchesPerDay: 6, aiBudgetEurPerDay: 1 };
const now = new Date("2026-12-05T12:00:00Z");

describe("decideSearch", () => {
  it("allows AI until the visitor's hourly limit, then falls back to demo", async () => {
    const store = new MemoryStore(() => now.getTime());
    const out = [];
    for (let i = 0; i < 4; i++) out.push((await decideSearch(store, "v1", true, limits, now)).action);
    expect(out).toEqual(["ai", "ai", "ai", "demo"]);
    // Another visitor is not affected.
    expect((await decideSearch(store, "v2", true, limits, now)).action).toBe("ai");
  });

  it("blocks with 'too many searches' over the 10-minute limit", async () => {
    const store = new MemoryStore(() => now.getTime());
    let last;
    for (let i = 0; i < 6; i++) last = await decideSearch(store, "v1", false, limits, now);
    expect(last).toMatchObject({ action: "block", reason: "too_many_searches" });
    expect(last && "retryAfterSec" in last && last.retryAfterSec).toBeGreaterThan(0);
  });

  it("switches everyone to demo when the daily budget is spent", async () => {
    const store = new MemoryStore(() => now.getTime());
    await recordAiCost(store, 0.6, now);
    expect((await decideSearch(store, "a", true, limits, now)).action).toBe("ai");
    await recordAiCost(store, 0.5, now);
    expect(await decideSearch(store, "b", true, limits, now)).toEqual({ action: "demo", reason: "daily_budget" });
    // Next day the budget is fresh.
    const tomorrow = new Date("2026-12-06T12:00:00Z");
    expect((await decideSearch(store, "b", true, limits, tomorrow)).action).toBe("ai");
  });

  it("caps the number of AI searches per day for the whole site", async () => {
    const store = new MemoryStore(() => now.getTime());
    const actions = [];
    for (let i = 0; i < 8; i++) actions.push((await decideSearch(store, `visitor-${i}`, true, limits, now)).action);
    expect(actions.filter((a) => a === "ai")).toHaveLength(6);
  });

  it("reports no_api_key in demo mode and never uses AI", async () => {
    const store = new MemoryStore(() => now.getTime());
    expect(await decideSearch(store, "v", false, limits, now)).toEqual({ action: "demo", reason: "no_api_key" });
  });

  it("turns AI off when the counter store is broken", async () => {
    const broken: CounterStore = { kind: "redis", incr: () => Promise.reject(new Error("down")), get: () => Promise.reject(new Error("down")) };
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await decideSearch(broken, "v", true, limits, now)).toEqual({ action: "demo", reason: "limits_unavailable" });
  });
});

describe("stores", () => {
  it("memory counters expire", async () => {
    let t = 0;
    const store = new MemoryStore(() => t);
    expect(await store.incr("k", 1, 10)).toBe(1);
    expect(await store.incr("k", 2, 10)).toBe(3);
    t = 11_000;
    expect(await store.get("k")).toBe(0);
  });

  it("redis store sends INCRBYFLOAT + EXPIRE NX to the REST pipeline", async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify([{ result: "2.5" }, { result: 1 }])));
    const store = new RedisRestStore("https://example.upstash.io/", "tok", fetchFn as unknown as typeof fetch);
    expect(await store.incr("k", 0.5, 60)).toBe(2.5);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://example.upstash.io/pipeline");
    expect(JSON.parse(init.body as string)).toEqual([["INCRBYFLOAT", "k", 0.5], ["EXPIRE", "k", 60, "NX"]]);
  });

  it("falls back to memory when Redis is down", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const down: CounterStore = { kind: "redis", incr: () => Promise.reject(new Error("x")), get: () => Promise.reject(new Error("x")) };
    const store = new FallbackStore(down);
    expect(await store.incr("k", 1, 60)).toBe(1);
    expect(await store.incr("k", 1, 60)).toBe(2);
    expect(await store.get("k")).toBe(2);
  });
});

describe("request checks", () => {
  it("hashes the IP instead of storing it", () => {
    const id = visitorId(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }));
    expect(id).toMatch(/^[0-9a-f]{24}$/);
    expect(id).not.toContain("1.2.3.4");
    expect(visitorId(new Headers({ "x-forwarded-for": "1.2.3.4" }))).toBe(id);
    expect(visitorId(new Headers({ "x-forwarded-for": "5.6.7.8" }))).not.toBe(id);
  });

  it("refuses requests from other websites", () => {
    const mk = (origin?: string) =>
      new Request("https://giftmatch.example/api/recommend", { method: "POST", headers: { host: "giftmatch.example", ...(origin ? { origin } : {}) } });
    expect(isCrossSite(mk("https://giftmatch.example"))).toBe(false);
    expect(isCrossSite(mk("https://evil.example"))).toBe(true);
    expect(isCrossSite(mk())).toBe(false);
  });

  it("rejects bodies that are too large", async () => {
    const big = new Request("https://x.example", { method: "POST", body: JSON.stringify({ a: "x".repeat(20_000) }) });
    expect(await readJsonLimited(big)).toBe("too_large");
    const ok = new Request("https://x.example", { method: "POST", body: JSON.stringify({ a: 1 }) });
    expect(await readJsonLimited(ok)).toEqual({ a: 1 });
    const bad = new Request("https://x.example", { method: "POST", body: "{nope" });
    expect(await readJsonLimited(bad)).toBeNull();
  });
});
