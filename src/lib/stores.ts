/**
 * Shops the built-in catalog links to.
 * - searchUrl: the shop's own search page for an exact product name (we never make up product URLs).
 * - deliveryDays: usual home delivery time.
 * - shipsTo: countries the web shop delivers to.
 * - shopCountries: countries where the brand has physical shops, so the gift can be bought in person.
 */
export interface StoreInfo {
  searchUrl: (q: string) => string;
  deliveryDays: number;
  shipsTo: string[];
  shopCountries: string[];
}

const EU = ["NL", "BE", "DE", "FR", "LU", "AT"];

export const STORES: Record<string, StoreInfo> = {
  // Dutch / Belgian web shops
  "bol.com": { searchUrl: (q) => `https://www.bol.com/nl/nl/s/?searchtext=${q}`, deliveryDays: 2, shipsTo: ["NL", "BE"], shopCountries: [] },
  "Amazon.nl": { searchUrl: (q) => `https://www.amazon.nl/s?k=${q}`, deliveryDays: 3, shipsTo: ["NL", "BE", "DE", "LU"], shopCountries: [] },
  Coolblue: { searchUrl: (q) => `https://www.coolblue.nl/zoeken?query=${q}`, deliveryDays: 2, shipsTo: ["NL", "BE"], shopCountries: ["NL", "BE"] },
  MediaMarkt: { searchUrl: (q) => `https://www.mediamarkt.nl/nl/search.html?query=${q}`, deliveryDays: 2, shipsTo: ["NL"], shopCountries: ["NL", "BE", "DE", "AT", "LU"] },
  Decathlon: { searchUrl: (q) => `https://www.decathlon.nl/search?Ntt=${q}`, deliveryDays: 3, shipsTo: ["NL", "BE"], shopCountries: EU },
  Douglas: { searchUrl: (q) => `https://www.douglas.nl/nl/search?q=${q}`, deliveryDays: 2, shipsTo: ["NL", "BE"], shopCountries: EU },
  // International brand and marketplace shops
  Nike: { searchUrl: (q) => `https://www.nike.com/w?q=${q}`, deliveryDays: 4, shipsTo: EU, shopCountries: EU },
  Adidas: { searchUrl: (q) => `https://www.adidas.com/search?q=${q}`, deliveryDays: 4, shipsTo: EU, shopCountries: EU },
  LEGO: { searchUrl: (q) => `https://www.lego.com/search?q=${q}`, deliveryDays: 4, shipsTo: EU, shopCountries: EU },
  IKEA: { searchUrl: (q) => `https://www.ikea.com/nl/en/search/?q=${q}`, deliveryDays: 5, shipsTo: ["NL"], shopCountries: EU },
  Zalando: { searchUrl: (q) => `https://www.zalando.nl/catalogus/?q=${q}`, deliveryDays: 3, shipsTo: EU, shopCountries: [] },
  Etsy: { searchUrl: (q) => `https://www.etsy.com/search?q=${q}`, deliveryDays: 7, shipsTo: EU, shopCountries: [] },
  AliExpress: { searchUrl: (q) => `https://www.aliexpress.com/wholesale?SearchText=${q}`, deliveryDays: 14, shipsTo: EU, shopCountries: [] },
};

/** Google Maps search for the nearest branch of a shop. Works for every shop with physical stores. */
export function findStoreUrl(store: string): string {
  return `https://www.google.com/maps/search/${encodeURIComponent(`${store} store`)}`;
}
