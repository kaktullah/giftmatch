import { checkBotId } from "botid/server";

/**
 * Vercel BotID (free "basic" check). Only runs on Vercel; locally and in
 * tests everyone is treated as human. If the check itself breaks we let the
 * request through: rate limits and the daily budget still protect the costs.
 */
export async function isLikelyBot(): Promise<boolean> {
  if (!process.env.VERCEL || process.env.BOTID_DISABLED === "1") return false;
  try {
    const result = await checkBotId();
    return result.isBot && !result.isVerifiedBot;
  } catch (err) {
    console.warn("[botid] check failed, allowing request", err);
    return false;
  }
}
