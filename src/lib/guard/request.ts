/** Cheap checks on the raw request, before any work is done. */

/** Largest request body we accept. A full questionnaire is about 2 KB. */
export const MAX_BODY_BYTES = 16_000;

/**
 * Reads the body as JSON, refusing anything over MAX_BODY_BYTES.
 * Returns "too_large" or null (unreadable) instead of throwing.
 */
export async function readJsonLimited(req: Request, maxBytes = MAX_BODY_BYTES): Promise<unknown | "too_large" | null> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return "too_large";
  if (!req.body) return null;
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      return "too_large";
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}

/**
 * Browsers always send Origin on a POST. If it names another website, the
 * request came from someone else's page using our search; refuse it.
 * Missing Origin (curl, scripts) is let through here: bot protection and
 * rate limits handle those.
 */
export function isCrossSite(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}
