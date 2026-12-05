import { initBotId } from "botid/client/core";

// Adds Vercel BotID's invisible check to the gift search request.
// The server side is in src/lib/guard/botcheck.ts.
initBotId({
  protect: [{ path: "/api/recommend", method: "POST" }],
});
