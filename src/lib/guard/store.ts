/**
 * Tiny counter store for abuse limits.
 *
 * On Vercel every request may run on a different server and nothing on disk
 * survives, so counters that must hold across servers live in Redis
 * (Upstash, free tier, added from the Vercel Marketplace). Without Redis the
 * counters live in this server's memory: still a useful brake, but each
 * server keeps its own count and a restart resets it.
 */
export interface CounterStore {
  /** Adds `by` to `key` and returns the new total. The key expires `ttlSec` after it was first created. */
  incr(key: string, by: number, ttlSec: number): Promise<number>;
  /** Current total, 0 when missing. */
  get(key: string): Promise<number>;
  readonly kind: "redis" | "memory";
}

export class MemoryStore implements CounterStore {
  readonly kind = "memory" as const;
  private readonly data = new Map<string, { value: number; expiresAt: number }>();
  constructor(private readonly now: () => number = Date.now) {}

  private live(key: string) {
    const entry = this.data.get(key);
    if (entry && entry.expiresAt <= this.now()) {
      this.data.delete(key);
      return undefined;
    }
    return entry;
  }

  async incr(key: string, by: number, ttlSec: number): Promise<number> {
    const entry = this.live(key) ?? { value: 0, expiresAt: this.now() + ttlSec * 1000 };
    entry.value += by;
    this.data.set(key, entry);
    // Keep memory bounded if someone sprays many different keys.
    if (this.data.size > 50_000) {
      for (const k of this.data.keys()) if (!this.live(k)) this.data.delete(k);
      if (this.data.size > 50_000) this.data.clear();
    }
    return entry.value;
  }

  async get(key: string): Promise<number> {
    return this.live(key)?.value ?? 0;
  }
}

/** Upstash Redis over its REST API (plain fetch, no extra package). */
export class RedisRestStore implements CounterStore {
  readonly kind = "redis" as const;
  constructor(
    private readonly url: string,
    private readonly token: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  private async pipeline(commands: (string | number)[][]): Promise<unknown[]> {
    const res = await this.fetchFn(`${this.url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Redis HTTP ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const failed = out.find((r) => r.error);
    if (failed) throw new Error(`Redis error: ${failed.error}`);
    return out.map((r) => r.result);
  }

  async incr(key: string, by: number, ttlSec: number): Promise<number> {
    const [value] = await this.pipeline([
      ["INCRBYFLOAT", key, by],
      // NX: only set the expiry when the key is new, so the window does not keep sliding.
      ["EXPIRE", key, ttlSec, "NX"],
    ]);
    return Number(value);
  }

  async get(key: string): Promise<number> {
    const [value] = await this.pipeline([["GET", key]]);
    return value == null ? 0 : Number(value);
  }
}

/** Uses Redis, but keeps counting in memory if Redis is briefly unreachable. */
export class FallbackStore implements CounterStore {
  constructor(private readonly primary: CounterStore, private readonly backup: CounterStore = new MemoryStore()) {}
  get kind() {
    return this.primary.kind;
  }
  async incr(key: string, by: number, ttlSec: number) {
    try {
      return await this.primary.incr(key, by, ttlSec);
    } catch (err) {
      console.warn("[limits] Redis unreachable, counting in memory", err);
      return this.backup.incr(key, by, ttlSec);
    }
  }
  async get(key: string) {
    try {
      return await this.primary.get(key);
    } catch (err) {
      console.warn("[limits] Redis unreachable, reading memory", err);
      return this.backup.get(key);
    }
  }
}

let shared: CounterStore | undefined;

/** Redis when configured (Vercel's Upstash integration sets KV_REST_API_*), otherwise memory. */
export function getCounterStore(): CounterStore {
  if (shared) return shared;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  shared = url && token ? new FallbackStore(new RedisRestStore(url, token)) : new MemoryStore();
  return shared;
}
