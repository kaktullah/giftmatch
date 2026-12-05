import { NextResponse } from "next/server";
import { z } from "zod";
import { CatalogProvider } from "@/lib/providers/CatalogProvider";
import { buildSimilarIndex, findAlternatives } from "@/lib/similar";

// Built once per server instance: the catalog doesn't change while the app runs.
let cached: { provider: CatalogProvider; index: ReturnType<typeof buildSimilarIndex> } | null = null;
function catalog() {
  if (!cached) {
    const provider = new CatalogProvider();
    cached = { provider, index: buildSimilarIndex(provider.all()) };
  }
  return cached;
}

const QuerySchema = z.object({
  id: z.string().min(1).max(200),
  country: z.string().length(2).optional(),
});

/**
 * Same-kind alternatives for a product the user liked, for the "Compare
 * similar" view. No AI is used, so this is cheap and needs no rate limit
 * beyond what the host gives.
 */
export async function GET(req: Request) {
  const params = Object.fromEntries(new URL(req.url).searchParams);
  const parsed = QuerySchema.safeParse(params);
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  const { provider, index } = catalog();
  const product = await provider.getById(parsed.data.id);
  if (!product) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const alternatives = findAlternatives(index, product.id, { country: parsed.data.country?.toUpperCase() });
  return NextResponse.json({ product, alternatives });
}
