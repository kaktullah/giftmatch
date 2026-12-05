import { singular } from "@/lib/intake";
import type { Product } from "@/lib/types";

/**
 * "Compare similar": for a product the user liked, find other products of the
 * same kind (other drawing tablets, other running shoes, other board games...)
 * so they can be compared on price and, where real data exists, reviews.
 *
 * How "same kind" is decided, without an AI call:
 * - Each product becomes a set of words: its tags and the words of its title
 *   (brand names and model numbers left out, they say nothing about the kind).
 * - Rare words count more than common ones ("tablet" says more than "tech").
 *   Words that describe the buyer or the style, not the product ("student",
 *   "premium", "cheap"), count very little.
 * - Two products are compared with cosine similarity of those weighted sets.
 */

/** Tags about who it's for, price or style. They don't say what kind of product it is. */
const NOT_A_KIND = new Set([
  "premium", "luxury", "cheap", "budget", "student", "teen", "kid", "adult", "men", "women", "family", "beginner",
  "practical", "design", "classic", "trendy", "gift", "small", "colorful", "colourful", "funny", "cosy", "cozy",
  "sentimental", "eco", "sustainable", "easy", "fun", "cute", "stylish", "minimalist", "quality", "everyday",
  "travel", "home", "work", "office", "desk", "summer", "winter", "christmas", "birthday", "under 15", "stocking filler",
]);
const NOT_A_KIND_WEIGHT = 0.15;

/** Title words that never describe the kind of product. */
const TITLE_FILLER = new Set(["with", "and", "for", "the", "set", "pack", "edition", "series", "new", "pro", "plus", "max", "mini", "one"]);

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(singular)
    .join(" ");
}

/** The words that describe what a product is. Tags are prefixed "t:" and title words "w:". */
export function kindTerms(p: Product): Set<string> {
  const terms = new Set<string>();
  for (const tag of p.tags) {
    const t = norm(tag);
    if (t) terms.add(`t:${t}`);
  }
  const brandWords = new Set(norm(p.brand).split(" "));
  for (const w of norm(p.title).split(" ")) {
    if (w.length < 3 || /\d/.test(w) || brandWords.has(w) || TITLE_FILLER.has(w)) continue;
    terms.add(`w:${w}`);
  }
  return terms;
}

/** Units and sizes that can end a title ("Yoga Mat 6 mm") without being the product. */
const TITLE_TAIL = new Set(["mm", "cm", "ml", "gb", "tb", "kg", "pack", "piece", "set", "edition", "size", "inch", "wi", "fi"]);

/**
 * The noun a product title ends on, which is usually the kind of product:
 * "Philips Hue Iris Table Lamp" → "lamp", "Manduka PRO Yoga Mat 6 mm" → "mat".
 * Books ("... by Author") and titles ending in a name give a weaker signal, that's fine.
 */
export function headNoun(p: Product): string | null {
  const words = norm(p.title.replace(/\(.*?\)/g, " ").split(/ (?:by|for) /i)[0]).split(" ");
  while (words.length) {
    const w = words.pop()!;
    if (w.length < 3 || /\d/.test(w) || TITLE_TAIL.has(w) || TITLE_FILLER.has(w)) continue;
    return w;
  }
  return null;
}

/** " for ..." in a title, or a game's platform in brackets: "Mario Kart World (Switch 2)". */
const MADE_FOR = / for |\((?:nintendo )?(?:switch|ps4|ps5|playstation|xbox|pc)\b[^)]*\)/i;

interface Indexed {
  head: string | null;
  /** Made to go with something else: "Case for iPad", "Card for Nintendo Switch", a game "(Switch)". */
  accessory: boolean;
  product: Product;
  vector: Map<string, number>;
  norm: number;
}

export interface SimilarIndex {
  byId: Map<string, Indexed>;
  items: Indexed[];
}

/** Builds the word weights once for the whole catalog. */
export function buildSimilarIndex(products: Product[]): SimilarIndex {
  const termSets = products.map(kindTerms);
  const docFreq = new Map<string, number>();
  for (const set of termSets) for (const t of set) docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
  const n = products.length;
  const items = products.map((product, i) => {
    const vector = new Map<string, number>();
    for (const t of termSets[i]) {
      let w = Math.log((n + 1) / (docFreq.get(t)! + 0.5));
      if (NOT_A_KIND.has(t.slice(2))) w *= NOT_A_KIND_WEIGHT;
      // A tag is chosen on purpose; a title word may be a product line name.
      if (t.startsWith("w:")) w *= 0.8;
      vector.set(t, w);
    }
    const len = Math.sqrt([...vector.values()].reduce((s, w) => s + w * w, 0)) || 1;
    return { product, vector, norm: len, head: headNoun(product), accessory: MADE_FOR.test(product.title) };
  });
  return { byId: new Map(items.map((it) => [it.product.id, it])), items };
}

function cosine(a: Indexed, b: Indexed): number {
  let dot = 0;
  for (const [t, w] of a.vector) {
    const v = b.vector.get(t);
    if (v) dot += w * v;
  }
  return dot / (a.norm * b.norm);
}

export interface Alternative {
  product: Product;
  /** 0..1, how much it looks like the same kind of product. */
  similarity: number;
}

export interface AlternativeOptions {
  /** Only products the user can get in this country (delivered or in a shop). */
  country?: string;
  limit?: number;
  /** Below this the product is too different to call an alternative. */
  minSimilarity?: number;
}

/** Same-kind alternatives for a product, most similar first. */
export function findAlternatives(index: SimilarIndex, productId: string, opts: AlternativeOptions = {}): Alternative[] {
  const { country, limit = 6, minSimilarity = 0.3 } = opts;
  const target = index.byId.get(productId);
  if (!target) return [];
  const sameTitle = norm(target.product.title);
  return index.items
    .filter((it) => it !== target && norm(it.product.title) !== sameTitle)
    .filter((it) => !country || it.product.shipsTo.includes(country) || it.product.inStoreCountries.includes(country))
    .map((it) => {
      let similarity = cosine(target, it);
      // A different shelf (category) is usually a different kind of product.
      if (it.product.category !== target.product.category) similarity *= 0.75;
      // Same last noun ("... Helmet" and "... Helmet") is a strong sign of the same kind;
      // a different one ("Helmet" vs "Gloves") a mild sign of a different kind.
      // An iPad and a case for an iPad share words but are not alternatives to each other.
      if (target.accessory !== it.accessory) similarity *= 0.5;
      if (target.head && it.head) similarity = target.head === it.head ? similarity + 0.2 : similarity * 0.85;
      return { product: it.product, similarity: Math.min(1, similarity) };
    })
    .filter((a) => a.similarity >= minSimilarity)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}
