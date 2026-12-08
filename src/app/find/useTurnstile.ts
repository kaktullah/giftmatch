"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Cloudflare Turnstile in the browser. Mostly invisible: Cloudflare checks the
 * visitor quietly in the background and only shows a small checkbox when it
 * is unsure. The token goes with the search; the server checks it
 * (src/lib/guard/turnstile.ts) before any AI call.
 *
 * Switched off (returns no token) until NEXT_PUBLIC_TURNSTILE_SITE_KEY is set.
 */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/** How long a search waits for Cloudflare before going ahead without a token (free results then). */
const WAIT_MS = 12_000;

interface TurnstileApi {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
  getResponse(widgetId: string): string | undefined;
}
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_URL;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile script failed to load"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export const captchaEnabled = SITE_KEY !== "";

/**
 * Returns a ref for the widget's container and getToken(). getToken() waits
 * for a fresh token (or gives up after WAIT_MS and returns null), then starts
 * a new check so the next search has its own token ready.
 */
export function useTurnstile() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetId = useRef<string | null>(null);
  const token = useRef<string | null>(null);
  const waiters = useRef<((t: string | null) => void)[]>([]);

  const settle = useCallback((t: string | null) => {
    token.current = t;
    if (t) {
      for (const w of waiters.current.splice(0)) w(t);
    }
  }, []);

  useEffect(() => {
    if (!captchaEnabled) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile || widgetId.current) return;
        widgetId.current = window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          action: "gift-search",
          // Invisible unless Cloudflare needs the visitor to tick a box.
          appearance: "interaction-only",
          theme: "light",
          size: "flexible",
          "refresh-expired": "auto",
          callback: (t: string) => settle(t),
          "expired-callback": () => settle(null),
          "error-callback": () => {
            settle(null);
            // Returning true tells Turnstile we handled the error (no console noise); it retries itself.
            return true;
          },
        });
      })
      .catch((err) => console.warn("[captcha]", err));
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [settle]);

  const getToken = useCallback(async (): Promise<string | null> => {
    if (!captchaEnabled) return null;
    const t =
      token.current ??
      (await new Promise<string | null>((resolve) => {
        const timer = setTimeout(() => {
          waiters.current = waiters.current.filter((w) => w !== done);
          resolve(null);
        }, WAIT_MS);
        const done = (value: string | null) => {
          clearTimeout(timer);
          resolve(value);
        };
        waiters.current.push(done);
      }));
    // A token works only once: start a new check for the next search.
    token.current = null;
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    return t;
  }, []);

  return { containerRef, getToken };
}
