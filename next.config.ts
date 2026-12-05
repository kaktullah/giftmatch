import type { NextConfig } from "next";
import { withBotId } from "botid/next/config";

const nextConfig: NextConfig = {
  // Prompts are read from /prompts at runtime; make sure they ship with the
  // server bundle on hosts like Vercel.
  outputFileTracingIncludes: {
    "/api/recommend": ["./prompts/**/*"],
  },
};

// withBotId adds the routes Vercel BotID needs (invisible bot check on searches).
export default withBotId(nextConfig);
