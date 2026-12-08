/**
 * Cloudflare Turnstile: a free, mostly invisible "are you human?" check.
 *
 * The browser gets a one-time token from Cloudflare (src/app/find/useTurnstile.ts)
 * and sends it with the search. Here we ask Cloudflare whether that token is
 * real before any paid AI call is made. A token works only once and only for
 * 5 minutes, so a bot cannot reuse one token for many searches.
 *
 * Turned off until TURNSTILE_SECRET_KEY is set, so the site keeps working
 * before the keys are added.
 */

export const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Turnstile tokens are at most 2048 characters. */
export const MAX_TOKEN_LENGTH = 2048;

export type CaptchaResult =
  /** No secret key configured: captcha is switched off. */
  | "disabled"
  /** Cloudflare confirmed the visitor. */
  | "ok"
  /** Missing, fake, expired or already used token. */
  | "failed"
  /** Cloudflare could not be reached; the other limits still protect costs. */
  | "unavailable";

export function captchaSecret(): string {
  return process.env.TURNSTILE_SECRET_KEY?.trim() ?? "";
}

export async function verifyCaptcha(
  token: string | undefined,
  ip: string | undefined,
  secret = captchaSecret(),
  fetchFn: typeof fetch = fetch,
): Promise<CaptchaResult> {
  if (!secret) return "disabled";
  if (!token || token.length > MAX_TOKEN_LENGTH) return "failed";
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set("remoteip", ip);
  try {
    const res = await fetchFn(SITEVERIFY_URL, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`siteverify HTTP ${res.status}`);
    const out = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (out.success === true) return "ok";
    const codes = out["error-codes"] ?? [];
    // Our own setup is wrong (bad secret key): don't punish visitors for it.
    if (codes.some((c) => c.includes("secret"))) {
      console.error("[captcha] Turnstile secret key is invalid", codes);
      return "unavailable";
    }
    console.info("[captcha] token rejected", codes);
    return "failed";
  } catch (err) {
    console.warn("[captcha] could not reach Cloudflare, allowing request", err);
    return "unavailable";
  }
}
