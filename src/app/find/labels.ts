export const RELATIONSHIP_LABELS: Record<string, string> = {
  partner: "Partner", parent: "Parent", sibling: "Brother / sister", child: "Child",
  grandparent: "Grandparent", friend: "Friend", colleague: "Colleague", other: "Someone else",
};
export const GENDER_LABELS: Record<string, string> = { female: "Woman", male: "Man", other: "Other" };
export const COUNTRY_LABELS: Record<string, string> = {
  NL: "Netherlands", BE: "Belgium", DE: "Germany", FR: "France", LU: "Luxembourg", AT: "Austria",
};
export const OCCASION_LABELS: Record<string, string> = {
  birthday: "Birthday", christmas: "Christmas", sinterklaas: "Sinterklaas", anniversary: "Anniversary",
  valentines: "Valentine's Day", "thank-you": "Thank you", "secret-santa": "Secret Santa",
  graduation: "Graduation", housewarming: "Housewarming", "just-because": "Just because",
};
export const CATEGORY_EMOJI: Record<string, string> = {
  "coffee-tea": "☕", kitchen: "🍳", "drinks-bar": "🍷", "sports-fitness": "🏸", "outdoor-travel": "🏕️",
  "tech-gadgets": "🔌", "audio-music": "🎧", gaming: "🎮", books: "📚", "games-puzzles": "🧩",
  "home-decor": "🛋️", "wellness-selfcare": "🧖", "grooming-beauty": "🪒", accessories: "👜",
  "garden-plants": "🌿", "creative-hobby": "🎨", "kids-toys": "🧸", experiences: "🎟️",
};

export const RELATIONSHIP_ICONS: Record<string, string> = {
  partner: "❤️", parent: "👨‍👩‍👧", sibling: "👫", child: "🧒",
  grandparent: "👵", friend: "🤝", colleague: "💼", other: "🙂",
};
export const OCCASION_ICONS: Record<string, string> = {
  birthday: "🎂", christmas: "🎄", sinterklaas: "🎅", anniversary: "💍",
  valentines: "💘", "thank-you": "🙏", "secret-santa": "🤫",
  graduation: "🎓", housewarming: "🏡", "just-because": "✨",
};
export const INTEREST_ICONS: Record<string, string> = {
  coffee: "☕", tea: "🍵", cooking: "🍳", baking: "🧁", wine: "🍷", cocktails: "🍸", beer: "🍺",
  padel: "🎾", running: "🏃", cycling: "🚴", yoga: "🧘", gym: "🏋️", swimming: "🏊", hiking: "🥾", camping: "🏕️",
  travel: "✈️", reading: "📖", music: "🎵", vinyl: "💿", gaming: "🎮", "board games": "🎲", puzzle: "🧩",
  photography: "📷", tech: "💻", "smart home": "🏠", diy: "🔨", gardening: "🌱", plants: "🪴",
  art: "🖼️", drawing: "✏️", crafts: "🧶", lego: "🧱", "self care": "🛁", sleep: "😴", skincare: "🧴",
  fashion: "👗", design: "📐", history: "🏛️", science: "🔬", space: "🚀",
};
export const CATEGORY_LABELS: Record<string, string> = {
  "coffee-tea": "Coffee & tea", kitchen: "Kitchen", "drinks-bar": "Drinks & bar", "sports-fitness": "Sports",
  "outdoor-travel": "Outdoor & travel", "tech-gadgets": "Tech", "audio-music": "Audio & music", gaming: "Gaming",
  books: "Books", "games-puzzles": "Games & puzzles", "home-decor": "Home", "wellness-selfcare": "Wellness",
  "grooming-beauty": "Beauty & grooming", accessories: "Accessories", "garden-plants": "Garden & plants",
  "creative-hobby": "Creative", "kids-toys": "Kids & toys", experiences: "Experiences",
};
/** Soft background per category for the image area of a product card. */
export const CATEGORY_TINT: Record<string, string> = {
  "coffee-tea": "from-amber-100 to-orange-200 dark:from-amber-950 dark:to-orange-900",
  kitchen: "from-red-100 to-orange-100 dark:from-red-950 dark:to-orange-950",
  "drinks-bar": "from-rose-100 to-purple-200 dark:from-rose-950 dark:to-purple-950",
  "sports-fitness": "from-lime-100 to-emerald-200 dark:from-lime-950 dark:to-emerald-950",
  "outdoor-travel": "from-sky-100 to-emerald-100 dark:from-sky-950 dark:to-emerald-950",
  "tech-gadgets": "from-slate-100 to-blue-200 dark:from-slate-900 dark:to-blue-950",
  "audio-music": "from-violet-100 to-fuchsia-200 dark:from-violet-950 dark:to-fuchsia-950",
  gaming: "from-indigo-100 to-violet-200 dark:from-indigo-950 dark:to-violet-950",
  books: "from-yellow-50 to-amber-200 dark:from-yellow-950 dark:to-amber-950",
  "games-puzzles": "from-teal-100 to-cyan-200 dark:from-teal-950 dark:to-cyan-950",
  "home-decor": "from-stone-100 to-orange-100 dark:from-stone-900 dark:to-orange-950",
  "wellness-selfcare": "from-pink-100 to-rose-200 dark:from-pink-950 dark:to-rose-950",
  "grooming-beauty": "from-fuchsia-100 to-pink-200 dark:from-fuchsia-950 dark:to-pink-950",
  accessories: "from-zinc-100 to-stone-200 dark:from-zinc-900 dark:to-stone-900",
  "garden-plants": "from-green-100 to-lime-200 dark:from-green-950 dark:to-lime-950",
  "creative-hobby": "from-orange-100 to-yellow-200 dark:from-orange-950 dark:to-yellow-950",
  "kids-toys": "from-sky-100 to-yellow-100 dark:from-sky-950 dark:to-yellow-950",
  experiences: "from-purple-100 to-sky-200 dark:from-purple-950 dark:to-sky-950",
};
/** More specific icons for some product tags, used before the category icon. */
export const TAG_EMOJI: Record<string, string> = {
  pokemon: "⚡", "trading card": "🃏", sneakers: "👟", shoes: "👟", slides: "🩴", sandals: "🩴", lego: "🧱",
  backpack: "🎒", lamp: "💡", lighting: "💡", football: "⚽", padel: "🎾", plush: "🦈", beanie: "🧢",
  sunglasses: "🕶️", perfume: "🌸", tea: "🍵", wine: "🍷", vinyl: "💿", camera: "📷", keyboard: "⌨️",
  space: "🌙", personalised: "✍️", pets: "🐾", "board game": "🎲", puzzle: "🧩", plants: "🪴", running: "🏃",
};
