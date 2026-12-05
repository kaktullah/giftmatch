# GiftMatch

Describe a gift recipient in a short questionnaire and get a ranked shortlist of
**real, buyable gifts** from real Dutch shops (bol.com, Coolblue, Amazon.nl), each
with a price, a store link and a one-line reason why it fits.

> Status: all Phase 1 roadmap steps are built. With an `ANTHROPIC_API_KEY` the full AI
> pipeline runs; without one the app uses rule-based demo ranking.

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install            # install dependencies
cp .env.example .env   # create your local settings file
npm run db:push        # create the local SQLite database
npm run dev            # start the app on http://localhost:3000
```

Without an `ANTHROPIC_API_KEY` in `.env` the app runs in **demo mode** (no AI calls).
With a key, it uses `ANTHROPIC_MODEL_CONCEPTS` (cheap, default Claude Haiku 5.5) for gift
concepts and `ANTHROPIC_MODEL_RERANK` (stronger, default Claude Sonnet 5.5) for ranking and
reasons. If an AI step fails twice, the request falls back to demo ranking instead of erroring.

Other commands:

| Command | What it does |
| --- | --- |
| `npm test` | Run the unit tests (filters, ranking, providers) |
| `npm run typecheck` | Check TypeScript types |
| `npm run lint` | Lint the code |
| `npm run eval` | Run all 15 test personas and write a report to `eval/results/` (uses the API if a key is set; add `-- --demo` for a free run, `-- --only student-20` for one persona) |
| `npm run catalog:generate` | Rebuild `data/catalog.json` from `data/catalog-source.txt` and `data/catalog/*.txt` |

## How it works

```
questionnaire → recipient profile → AI: gift concepts → product providers (stores)
             → hard filters in code → AI: rerank + reasons → top 10 + wildcard
```

- **Product providers** (`src/lib/providers/`): every store or affiliate network is a
  `ProductProvider`. `MultiProvider` asks several at once and merges the results, so
  the app is never tied to one shop. Choose sources with `PRODUCT_PROVIDERS` in `.env`
  (comma-separated). Today there is one: `catalog`.
- **Catalog** (`data/catalog-source.txt` + `data/catalog/*.txt` → `data/catalog.json`): ~3,000 real products, one file per theme.
  Prices are approximate and links open the store's search page for that exact
  product, because there is no live feed yet. Live prices and stock come later via
  affiliate programmes (bol.com Partner Programme, Awin, Amazon Associates).
- **Hard filters** (`src/lib/filters.ts`): budget, in stock, ships to the country,
  arrives before the deadline, clothing allowed, avoid list. These run in code, never
  in the AI.
- **Questionnaire** (`src/app/find/`, `src/lib/intake.ts`): 6 short steps, validated with Zod,
  turned into a recipient profile. Free text and the avoid list are never stored.
- **Demo ranking** (`src/lib/demoRecommend.ts`): used until the AI steps exist. Same rules
  as the real pipeline: provider products only, hard filters, max 2 per category, wildcard,
  "More like this" / "Not this".
- **Ranking helpers** (`src/lib/ranking.ts`): dedupe, max 2 per category, wildcard pick.
- **Logging** (`prisma/schema.prisma`): anonymised requests, shown items and clicks.
- **AI pipeline** (`src/lib/ai/`): concepts → provider search → hard filters → rerank. Both
  steps use structured outputs validated with Zod, retry once, and log tokens and cost (€)
  per request. Product ids the model returns that aren't real candidates are dropped.
- **Prompts** live in `/prompts` as versioned files (`concepts.v1.md`, `rerank.v1.md`).

## Adding a store

1. Create `src/lib/providers/MyStoreProvider.ts` implementing `ProductProvider`.
2. Register it in `src/lib/providers/index.ts`.
3. Add its name to `PRODUCT_PROVIDERS`, e.g. `PRODUCT_PROVIDERS=catalog,mystore`.

Providers must only return products that really exist in their source.

## Evaluating prompt versions

`eval/personas.json` holds 15 test personas (student on €20, dad who "has everything",
partner who loves cooking, secret Santa, a last-minute request, an impossible request, …).
`npm run eval` runs each one through the full pipeline and writes a markdown report with
the ranked products, reasons, tokens, cost and rule checks (budget, max 2 per category,
empty reasons). Reports are named after the prompt version, so you can open two side by
side after changing a prompt.

## Putting it online (Vercel, free)

1. Sign in at [vercel.com](https://vercel.com) with your GitHub account.
2. **Add New → Project**, pick the `giftmatch` repository, click **Deploy**.

No settings are needed: without `ANTHROPIC_API_KEY` it runs in demo mode, and without
`DATABASE_URL` it simply skips logging (SQLite files don't persist on Vercel; use a hosted
database such as Turso or Postgres later). To turn on the AI, add `ANTHROPIC_API_KEY` under
**Project → Settings → Environment Variables** and redeploy.

## Protection against abuse

Every AI search costs a little money, so `/api/recommend` is guarded (code in `src/lib/guard/`):

| Check | What happens |
| --- | --- |
| Request from another website, or body over 16 KB | Refused (403 / 413) |
| Vercel BotID (free basic check, invisible to people) says "bot" | Refused (403) |
| More than 20 searches from one visitor in 10 minutes | "Please wait a few minutes" (429) |
| More than 12 AI searches per hour / 30 per day from one visitor | That visitor gets the free rule-based results |
| Site-wide: 300 AI searches or €3 of AI cost in one day (UTC) | Everyone gets rule-based results until tomorrow |

Visitors are counted by a hash of their IP address; raw IPs are never stored. All numbers can
be changed with the `LIMIT_*` variables in `.env.example`, no code change needed.

**Shared counters on Vercel:** Vercel runs several servers, and each keeps its own counts in
memory. For exact limits, open the project on Vercel → **Storage** (or **Marketplace**) →
**Upstash for Redis** → free plan → connect it to the project, then redeploy. That adds
`KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.

**Backstop:** also set a monthly spend limit in the Claude Console (Settings → Limits) so the
API key itself can never cost more than you chose.
