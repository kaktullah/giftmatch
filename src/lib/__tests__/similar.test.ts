import { describe, expect, it } from "vitest";
import { CatalogProvider } from "@/lib/providers/CatalogProvider";
import { buildSimilarIndex, findAlternatives, headNoun } from "@/lib/similar";

const products = new CatalogProvider().all();
const index = buildSimilarIndex(products);
const byTitle = (t: string) => {
  const p = products.find((x) => x.title === t);
  if (!p) throw new Error(`not in catalog: ${t}`);
  return p;
};
const altTitles = (t: string, country = "NL") => findAlternatives(index, byTitle(t).id, { country }).map((a) => a.product.title);

describe("findAlternatives", () => {
  it("finds other headphones for headphones", () => {
    const alts = altTitles("Sony WH-1000XM5 Headphones");
    expect(alts.length).toBeGreaterThanOrEqual(3);
    for (const t of alts) expect(t.toLowerCase()).toMatch(/headphone/);
  });

  it("offers other tablets for a tablet, not cases or pens made for it", () => {
    const alts = altTitles("Apple iPad (10th generation) 64 GB Wi-Fi");
    expect(alts).toContain("Samsung Galaxy Tab S9 FE");
    expect(alts.some((t) => / for /i.test(t))).toBe(false);
  });

  it("offers other consoles for a console, not games", () => {
    const alts = altTitles("PlayStation 5 Pro");
    expect(alts).toContain("Xbox Series X 1 TB");
    const sw = altTitles("Nintendo Switch 2");
    expect(sw).toContain("Nintendo Switch Lite");
    expect(sw.some((t) => /\((nintendo )?switch/i.test(t))).toBe(false);
  });

  it("never returns the product itself", () => {
    const p = byTitle("Lululemon The Mat 5 mm");
    expect(findAlternatives(index, p.id).map((a) => a.product.id)).not.toContain(p.id);
  });

  it("only returns products available in the user's country", () => {
    const p = byTitle("Lululemon The Mat 5 mm");
    for (const a of findAlternatives(index, p.id, { country: "FR" })) {
      expect(a.product.shipsTo.includes("FR") || a.product.inStoreCountries.includes("FR")).toBe(true);
    }
  });

  it("returns nothing for an unknown product", () => {
    expect(findAlternatives(index, "nope")).toEqual([]);
  });
});

describe("headNoun", () => {
  it("takes the product noun from the title", () => {
    expect(headNoun(byTitle("Manduka PRO Yoga Mat 6 mm"))).toBe("mat");
    expect(headNoun(byTitle("Philips Hue Iris Table Lamp"))).toBe("lamp");
  });
});

describe("review scores", () => {
  it("the hand-made catalog has no review scores, so none are ever shown made up", () => {
    expect(products.every((p) => p.rating == null)).toBe(true);
  });
});
