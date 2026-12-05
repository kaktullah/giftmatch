import { z } from "zod";

/** Options shown in the questionnaire. */
export const RELATIONSHIPS = ["partner", "parent", "sibling", "child", "grandparent", "friend", "colleague", "other"] as const;
export const AGE_RANGES = ["0-4", "5-12", "13-17", "18-25", "26-40", "41-60", "60+"] as const;
export const GENDERS = ["female", "male", "other"] as const;
export const COUNTRIES = ["NL", "BE", "DE", "FR", "LU", "AT"] as const;
export const OCCASIONS = ["birthday", "christmas", "sinterklaas", "anniversary", "valentines", "thank-you", "secret-santa", "graduation", "housewarming", "just-because"] as const;

export const INTEREST_TAGS = [
  "coffee", "tea", "cooking", "baking", "wine", "cocktails", "beer",
  "padel", "running", "cycling", "yoga", "gym", "swimming", "hiking", "camping",
  "travel", "reading", "music", "vinyl", "gaming", "board games", "puzzle",
  "photography", "tech", "smart home", "diy", "gardening", "plants",
  "art", "drawing", "crafts", "lego", "self care", "sleep", "skincare",
  "fashion", "design", "history", "science", "space",
] as const;

/** Very common gifts people often already have; offered as one-tap "avoid" chips. */
export const GENERIC_GIFTS = ["AirPods", "gift card", "candle", "socks", "mug", "perfume", "power bank", "bluetooth speaker", "wine", "headphones"] as const;

const Slider = z.number().int().min(0).max(100);

export const IntakeSchema = z
  .object({
    relationship: z.enum(RELATIONSHIPS),
    ageRange: z.enum(AGE_RANGES),
    gender: z.enum(GENDERS).optional(),
    country: z.enum(COUNTRIES),
    occasion: z.enum(OCCASIONS),
    /** YYYY-MM-DD */
    neededBy: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
    /** Optional floor; the questionnaire sends 0. The budget is a cap, not a target. */
    budgetMinEur: z.number().min(0).max(100000).default(0),
    budgetMaxEur: z.number().min(1).max(100000),
    interestTags: z.array(z.string().min(1).max(40)).max(20),
    /** e.g. "into padel lately, drinks black coffee, hates clutter" */
    interestText: z.string().max(500),
    style: z.object({
      /** 0 = practical, 100 = sentimental */
      practicalSentimental: Slider,
      /** 0 = experience, 100 = physical object */
      experienceObject: Slider,
      /** 0 = classic, 100 = trendy */
      classicTrendy: Slider,
    }),
    avoid: z.array(z.string().min(1).max(60)).max(30),
    allowClothing: z.boolean(),
    sizes: z
      .object({ top: z.string().max(10).optional(), bottom: z.string().max(10).optional(), shoe: z.string().max(10).optional() })
      .optional(),
  })
  .refine((v) => v.budgetMinEur <= v.budgetMaxEur, {
    message: "Minimum budget must be lower than the maximum",
    path: ["budgetMaxEur"],
  })
  .refine((v) => v.interestTags.length > 0 || v.interestText.trim().length > 0, {
    message: "Pick at least one interest or describe them",
    path: ["interestTags"],
  });

export type Intake = z.infer<typeof IntakeSchema>;

/**
 * Words that say nothing about what the person likes. Without this list,
 * "pokemon cards, games, all sorts" would search for "all" and "sorts".
 */
const STOPWORDS = new Set(
  [
    // grammar words
    "a an and are as at be been but by can could did do does for from had has have he her hers him his how i if in into is it its just me my not of on or our she so than that the their them then there these they this those to too us very was we were what when which who will with would you your",
    // filler and vague words
    "all any anything both each every everything few kind kinds lot lots many more most much other others own same several some something sort sorts stuff such thing things type types various whatever etc also really always never often sometimes usually lately recently currently especially mostly mainly quite pretty super bit little lil maybe probably",
    // verbs and adjectives about liking, not the interest itself
    "like likes liked liking love loves loved loving enjoy enjoys enjoyed into fan fans favorite favourite favourites favorites big huge obsessed crazy keen passionate want wants wanted need needs get gets got make makes made use uses used drink drinks hate hates hated dislike dislikes play plays playing collect collects collecting watching new old good great nice cool best",
    // time words ("streams every day" is not about days)
    "day days daily week weeks weekly month months year years today tomorrow tonight time times",
    // people
    "brother sister mom mum mother dad father parent parents friend friends partner wife husband girlfriend boyfriend son daughter kid kids child children grandma grandpa colleague boss person guy girl man woman he's she's they're",
    // Dutch filler, for people who type in Dutch
    "en de het een van voor met op is zijn hij zij ze houdt hou alles allerlei soort soorten graag ook",
  ]
    .join(" ")
    .split(" "),
);

/** Very simple English plural → singular, so "cards" matches "card" and "games" matches "game". */
export function singular(word: string): string {
  if (word.length <= 3 || /(ss|us|is)$/.test(word)) return word;
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (/(ches|shes|xes|zes)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s")) return word.slice(0, -1);
  return word;
}

/** Words (and two-word phrases like "black coffee") from the free text worth searching for. */
export function extractKeywords(text: string): string[] {
  const out: string[] = [];
  for (const chunk of text.toLowerCase().split(/[,.;:!?\n]+/)) {
    // A filler word ends a phrase, so "games all sorts" never becomes the phrase "game sort".
    let prev: string | null = null;
    for (const raw of chunk.normalize("NFKD").replace(/\p{M}/gu, "").split(/[^\p{L}\p{N}-]+/u)) {
      if (raw.length < 3 || STOPWORDS.has(raw)) {
        prev = null;
        continue;
      }
      const w = singular(raw);
      if (prev) out.push(`${prev} ${w}`);
      out.push(w);
      prev = w;
    }
  }
  return [...new Set(out)];
}

/**
 * Structured recipient profile used by the pipeline. Contains no names.
 * `freeText` stays in memory for this request only and is never logged.
 */
export interface RecipientProfile {
  relationship: Intake["relationship"];
  ageRange: Intake["ageRange"];
  gender?: Intake["gender"];
  country: Intake["country"];
  occasion: Intake["occasion"];
  neededBy: string;
  budget: { minEur: number; maxEur: number };
  interestTags: string[];
  /** Search words from the tags and the free text. */
  keywords: string[];
  freeText: string;
  style: Intake["style"];
  avoid: string[];
  allowClothing: boolean;
}

export function buildProfile(intake: Intake): RecipientProfile {
  const tags = intake.interestTags.map((t) => t.toLowerCase().trim());
  return {
    relationship: intake.relationship,
    ageRange: intake.ageRange,
    gender: intake.gender,
    country: intake.country,
    occasion: intake.occasion,
    neededBy: intake.neededBy,
    budget: { minEur: intake.budgetMinEur, maxEur: intake.budgetMaxEur },
    interestTags: tags,
    keywords: [...new Set([...tags, ...extractKeywords(intake.interestText)])],
    freeText: intake.interestText.trim(),
    style: intake.style,
    avoid: intake.avoid.map((a) => a.trim()).filter(Boolean),
    allowClothing: intake.allowClothing,
  };
}

/** What may be stored in the database: no free text, no avoid list. */
export function anonymiseProfile(p: RecipientProfile) {
  return {
    relationship: p.relationship,
    ageRange: p.ageRange,
    country: p.country,
    occasion: p.occasion,
    budget: p.budget,
    interestTags: p.interestTags,
    style: p.style,
    allowClothing: p.allowClothing,
    hasFreeText: p.freeText.length > 0,
    avoidCount: p.avoid.length,
  };
}
