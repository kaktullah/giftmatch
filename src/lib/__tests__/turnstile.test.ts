import { describe, expect, it, vi } from "vitest";
import { SITEVERIFY_URL, verifyCaptcha } from "@/lib/guard/turnstile";

function fakeFetch(body: unknown, status = 200) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
}

describe("verifyCaptcha", () => {
  it("is switched off without a secret key", async () => {
    const f = fakeFetch({ success: true });
    expect(await verifyCaptcha("tok", "1.2.3.4", "", f)).toBe("disabled");
    expect(f).not.toHaveBeenCalled();
  });

  it("fails without asking Cloudflare when the token is missing or too long", async () => {
    const f = fakeFetch({ success: true });
    expect(await verifyCaptcha(undefined, undefined, "secret", f)).toBe("failed");
    expect(await verifyCaptcha("x".repeat(3000), undefined, "secret", f)).toBe("failed");
    expect(f).not.toHaveBeenCalled();
  });

  it("sends secret, token and IP to siteverify and accepts a valid token", async () => {
    const f = fakeFetch({ success: true });
    expect(await verifyCaptcha("tok", "1.2.3.4", "secret", f)).toBe("ok");
    const [url, init] = (f as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0];
    expect(url).toBe(SITEVERIFY_URL);
    const sent = new URLSearchParams(init.body as URLSearchParams);
    expect(sent.get("secret")).toBe("secret");
    expect(sent.get("response")).toBe("tok");
    expect(sent.get("remoteip")).toBe("1.2.3.4");
  });

  it("fails on a fake, expired or reused token", async () => {
    expect(await verifyCaptcha("tok", undefined, "secret", fakeFetch({ success: false, "error-codes": ["timeout-or-duplicate"] }))).toBe("failed");
    expect(await verifyCaptcha("tok", undefined, "secret", fakeFetch({ success: false, "error-codes": ["invalid-input-response"] }))).toBe("failed");
  });

  it("does not punish visitors when our secret is wrong or Cloudflare is down", async () => {
    expect(await verifyCaptcha("tok", undefined, "bad", fakeFetch({ success: false, "error-codes": ["invalid-input-secret"] }))).toBe("unavailable");
    expect(await verifyCaptcha("tok", undefined, "secret", fakeFetch({}, 500))).toBe("unavailable");
    const throwing = vi.fn(async () => { throw new Error("network"); }) as unknown as typeof fetch;
    expect(await verifyCaptcha("tok", undefined, "secret", throwing)).toBe("unavailable");
  });
});
