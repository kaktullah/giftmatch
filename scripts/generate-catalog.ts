/**
 * Builds data/catalog.json from data/catalog-source.txt and data/catalog/*.txt.
 * Run: npm run catalog:generate
 *
 * Links are the store's own search page for the exact product name. That is
 * the honest choice without a live feed: we never make up product page URLs.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ProductSchema, type Product } from "../src/lib/types";
import { STORES } from "../src/lib/stores";

function slug(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

const root = join(__dirname, "..");
// data/catalog-source.txt holds the original list; data/catalog/*.txt holds
// the larger catalog, one file per theme, in the same format.
const sourceFiles = [
  join(root, "data/catalog-source.txt"),
  ...readdirSync(join(root, "data/catalog"))
    .filter((f) => f.endsWith(".txt"))
    .sort()
    .map((f) => join(root, "data/catalog", f)),
];
const lines = sourceFiles
  .flatMap((f) => readFileSync(f, "utf8").split("\n").map((text, i) => ({ text: text.trim(), where: `${f.slice(root.length + 1)}:${i + 1}` })))
  .filter((l) => l.text && !l.text.startsWith("#"));

// Product photos, keyed by exact product title. These are the shop's own image
// URLs (bol.com / Decathlon CDN), shown directly from the shop, never copied
// into this repo. Products without a match show an illustration instead.
const images: Record<string, string> = JSON.parse(readFileSync(join(root, "data/product-images.json"), "utf8"));

const seen = new Set<string>();
const products: Product[] = lines.map(({ text: line, where }) => {
  const parts = line.split("|").map((s) => s.trim());
  if (parts.length !== 7) throw new Error(`${where}: expected 7 fields, got ${parts.length}: ${line}`);
  const [title, brand, category, tags, price, store, clothing] = parts;
  const info = STORES[store];
  if (!info) throw new Error(`${where}: unknown store "${store}"`);
  const id = `catalog-${slug(title)}`;
  if (seen.has(id)) throw new Error(`${where}: duplicate product: ${title}`);
  seen.add(id);
  return ProductSchema.parse({
    id,
    title,
    brand,
    category,
    tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
    priceEur: Number(price),
    priceIsApproximate: true,
    store,
    provider: "catalog",
    url: info.searchUrl(encodeURIComponent(title)),
    imageUrl: images[title] ?? null,
    inStock: true,
    deliveryDays: info.deliveryDays,
    shipsTo: info.shipsTo,
    inStoreCountries: info.shopCountries,
    isClothing: clothing === "y",
  });
});

writeFileSync(join(root, "data/catalog.json"), JSON.stringify(products, null, 2) + "\n");
const unused = Object.keys(images).filter((t) => !products.some((p) => p.title === t));
if (unused.length) throw new Error(`product-images.json has titles not in the catalog: ${unused.join(", ")}`);
console.log(`Wrote ${products.length} products to data/catalog.json (${products.filter((p) => p.imageUrl).length} with photos)`);
