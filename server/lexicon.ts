/**
 * Market vocabulary for Nigerian shoppers.
 *
 * People often know the local name or the sound of a word, not its spelling:
 * "ankra" for ankara, "okirika" for okrika, "bend down select" for thrift
 * clothes. This lexicon maps those names and common misspellings to a
 * canonical search term, then expands the query so a merchant's listing is
 * still found. It is vocabulary, not demo data — no products or prices live
 * here.
 */

import type { SearchInterpretation } from "../lib/types";

type Seed = {
  /** Canonical search term shown to the shopper. */
  c: string;
  /** One-line explanation. */
  g: string;
  /** Local names, synonyms and common misspellings. */
  a: string[];
  /** Optional, more precise web lookup. */
  w?: string;
};

const SEEDS: Seed[] = [
  // Fabric and tailoring
  {
    c: "ankara",
    g: "African wax-print fabric, usually sold by the yard.",
    a: [
      "ankra",
      "ankarra",
      "ankara fabric",
      "wax print",
      "african print",
      "wax cloth",
    ],
    w: "African wax prints",
  },
  {
    c: "aso-oke",
    g: "Handwoven Yoruba cloth worn for ceremonies.",
    a: ["aso oke", "asooke", "aso-oke fabric", "aso oke fabric"],
    w: "Aso oke",
  },
  {
    c: "gele",
    g: "Starched head tie worn with native dress.",
    a: ["gele", "head tie", "head wrap", "headgear"],
    w: "Gele (headgear)",
  },
  {
    c: "adire",
    g: "Yoruba tie-dye or indigo cloth.",
    a: ["adire", "tie dye", "tie-dye", "indigo cloth", "adire cloth"],
    w: "Adire",
  },
  {
    c: "lace",
    g: "Lace fabric for aso-ebi and formal wear.",
    a: ["lace fabric", "french lace", "swiss lace", "cord lace", "beaded lace"],
  },
  {
    c: "guinea brocade",
    g: "Textured brocade fabric for native wear.",
    a: ["guinea", "guinea material", "brocade", "shadda", "shada"],
  },
  {
    c: "atampa",
    g: "Colourful wax-print cloth sold in markets.",
    a: ["atampa", "atamfa", "atampa fabric"],
    w: "Atampa",
  },
  {
    c: "kente",
    g: "Woven Ghanaian ceremonial cloth.",
    a: ["kente", "kente cloth"],
    w: "Kente cloth",
  },
  {
    c: "kampala",
    g: "Soft tie-dye cloth used for wrappers and dresses.",
    a: ["kampala", "kampala fabric", "tie dye wrapper"],
  },
  {
    c: "aso ebi",
    g: "Matching fabric chosen for a family or party.",
    a: ["asoebi", "aso ebi fabric", "family fabric"],
  },
  {
    c: "agbada",
    g: "Wide-sleeved Yoruba robe for ceremonies.",
    a: [
      "agbada",
      "babariga",
      "babban riga",
      "kaftan",
      "jalamia",
      "jalabiya",
      "boubou",
      "dashiki",
      "danshiki",
      "native wear",
    ],
    w: "Agbada",
  },
  {
    c: "senator wear",
    g: "Tailored two-piece native outfit.",
    a: ["senator", "senator suit", "senator material"],
  },
  {
    c: "abaya",
    g: "Long modest gown, often worn with a hijab.",
    a: ["abaya", "jilbab", "burqa", "modest gown"],
  },
  {
    c: "hijab",
    g: "Headscarf worn by Muslim women.",
    a: ["hijab", "hijaab", "head scarf", "headscarf", "veil"],
  },
  {
    c: "wrapper",
    g: "Cloth worn around the waist, sold in pairs.",
    a: ["wrapper", "wrappa", "iro", "iro and buba", "buba", "sokoto"],
  },

  // Second-hand
  {
    c: "okrika",
    g: "Second-hand clothes sold in bundles or picked one by one.",
    a: [
      "okirika",
      "okrika clothes",
      "second hand clothes",
      "second-hand clothes",
      "bend down select",
      "thrift clothes",
      "thrift",
      "used clothes",
      "fairly used clothes",
    ],
    w: "Used clothing",
  },
  {
    c: "tokunbo",
    g: "Imported second-hand goods, especially phones and cars.",
    a: [
      "tokunbo",
      "tokumbo",
      "fairly used",
      "uk used",
      "foreign used",
      "second hand",
      "preowned",
      "pre-owned",
    ],
    w: "Used good",
  },
  {
    c: "tokunbo phone",
    g: "Imported pre-owned phone, often sold with a warranty.",
    a: [
      "tokunbo",
      "tokumbo",
      "fairly used phone",
      "tokunbo phones",
      "tokumbo phone",
      "uk used phone",
      "second hand phone",
      "preowned phone",
      "used phone",
    ],
    w: "Used good",
  },

  // Power and electronics
  {
    c: "generator",
    g: "Petrol or diesel power generator.",
    a: [
      "generator",
      "gen",
      "i better pass my neighbour",
      "better pass my neighbour",
      "pass my neighbour",
      "tiger generator",
      "small generator",
    ],
    w: "Electric generator",
  },
  {
    c: "inverter",
    g: "Battery-backed power inverter for homes and shops.",
    a: ["inverter", "inverter battery", "solar inverter"],
    w: "Power inverter",
  },
  {
    c: "solar panel",
    g: "Panel that turns sunlight into electricity.",
    a: ["solar", "solar panel", "solar panels", "solar energy"],
    w: "Solar panel",
  },
  {
    c: "power bank",
    g: "Portable battery for charging phones.",
    a: ["power bank", "powerbank", "power-bank", "portable charger"],
  },
  {
    c: "charger",
    g: "Phone or laptop charging adapter and cable.",
    a: ["charger", "phone charger", "laptop charger", "fast charger", "charging cable"],
  },
  {
    c: "earpiece",
    g: "Earphones or earbuds for calls and music.",
    a: ["earpiece", "earphones", "earbuds", "headphones", "airpods"],
    w: "Headphones",
  },
  {
    c: "memory card",
    g: "Storage card for phones, cameras and consoles.",
    a: ["memory card", "memory cards", "sd card", "micro sd", "flash card"],
  },
  {
    c: "flash drive",
    g: "USB storage drive for files.",
    a: ["flash drive", "usb drive", "flash disk", "pen drive"],
  },
  {
    c: "television",
    g: "TV set for home entertainment.",
    a: ["television", "tv", "flat screen", "smart tv"],
    w: "Television",
  },
  {
    c: "laptop",
    g: "Portable computer for work and school.",
    a: ["laptop", "laptops", "notebook computer", "uk used laptop", "tokunbo laptop"],
    w: "Laptop",
  },
  {
    c: "printer",
    g: "Home or office printer and cartridges.",
    a: ["printer", "printers", "inkjet", "laser printer"],
  },
  {
    c: "router",
    g: "Wi-Fi router or mobile hotspot.",
    a: ["router", "wifi router", "mi-fi", "mifi", "hotspot"],
  },
  {
    c: "rechargeable fan",
    g: "Fan with a battery for use during power cuts.",
    a: ["rechargeable fan", "rechargeable standing fan", "battery fan"],
  },
  {
    c: "air conditioner",
    g: "Split or window air-conditioning unit.",
    a: ["air conditioner", "ac", "aircon", "split unit"],
    w: "Air conditioner",
  },
  {
    c: "fridge",
    g: "Refrigerator for home or shop.",
    a: ["fridge", "refrigerator", "freezer", "deep freezer"],
    w: "Refrigerator",
  },
  {
    c: "washing machine",
    g: "Home washing machine.",
    a: ["washing machine", "washer"],
    w: "Washing machine",
  },
  {
    c: "microwave",
    g: "Microwave oven.",
    a: ["microwave", "microwave oven"],
    w: "Microwave oven",
  },
  {
    c: "blender",
    g: "Kitchen blender for peppers, fruit and beans.",
    a: ["blender", "blender machine", "juicer"],
    w: "Blender",
  },

  // Food and provisions
  {
    c: "garri",
    g: "Cassava flakes used for eba and drinking.",
    a: ["garri", "gari", "eba", "cassava flakes", "ijebu garri"],
    w: "Garri",
  },
  {
    c: "egusi",
    g: "Melon-seed soup base.",
    a: ["egusi", "egusi soup", "melon seed", "melon seeds"],
    w: "Egusi",
  },
  {
    c: "ogbono",
    g: "Draw soup made from wild mango seed.",
    a: ["ogbono", "ogbono soup", "draw soup"],
    w: "Ogbono soup",
  },
  {
    c: "okra",
    g: "Okra used for draw soup.",
    a: ["okra", "okro", "okro soup", "lady finger"],
    w: "Okra",
  },
  {
    c: "ewedu",
    g: "Jute-leaf soup served with amala.",
    a: ["ewedu", "ewedu soup", "jute leaf"],
    w: "Ewedu",
  },
  {
    c: "efo riro",
    g: "Yoruba spinach stew.",
    a: ["efo riro", "efo", "efo soup", "spinach stew"],
    w: "Efo riro",
  },
  {
    c: "amala",
    g: "Yam-flour swallow served with soup.",
    a: ["amala", "amala flour", "yam flour"],
    w: "Amala",
  },
  {
    c: "fufu",
    g: "Pounded cassava or yam swallow.",
    a: ["fufu", "foofoo", "pounded cassava"],
    w: "Fufu",
  },
  {
    c: "semovita",
    g: "Semolina-style swallow flour.",
    a: ["semovita", "semo", "semolina"],
    w: "Semolina",
  },
  {
    c: "pounded yam",
    g: "Pounded yam swallow.",
    a: ["pounded yam", "poundo", "poundo yam", "iyan"],
    w: "Pounded yam",
  },
  {
    c: "jollof rice",
    g: "Tomato rice cooked in one pot.",
    a: ["jollof rice", "jollof", "jellof rice", "party rice"],
    w: "Jollof rice",
  },
  {
    c: "ofada rice",
    g: "Local unpolished rice, often served with ayamase.",
    a: ["ofada rice", "ofada", "local rice", "unpolished rice"],
    w: "Ofada rice",
  },
  {
    c: "moi moi",
    g: "Steamed bean pudding.",
    a: ["moi moi", "moimoi", "moyin moyin", "bean pudding"],
    w: "Moi moi",
  },
  {
    c: "akara",
    g: "Fried bean cake.",
    a: ["akara", "bean cake", "kosai", "kose"],
    w: "Akara",
  },
  {
    c: "puff puff",
    g: "Fried sweet dough balls.",
    a: ["puff puff", "puff-puff", "puffpuff", "puff"],
    w: "Puff-puff",
  },
  {
    c: "suya",
    g: "Spiced grilled meat sold in the evening.",
    a: ["suya", "tsire", "balangu", "grilled meat", "meat skewer"],
    w: "Suya",
  },
  {
    c: "kilishi",
    g: "Dried spiced meat, like jerky.",
    a: ["kilishi", "kili", "dried meat"],
    w: "Kilishi",
  },
  {
    c: "shaki",
    g: "Cow tripe used in soups and pepper soup.",
    a: ["shaki", "shakii", "tripe"],
    w: "Tripe",
  },
  {
    c: "ponmo",
    g: "Cow skin, cooked as a meat substitute.",
    a: ["ponmo", "kponmo", "cow skin"],
    w: "Cow skin",
  },
  {
    c: "kuli kuli",
    g: "Crushed groundnut cake snack.",
    a: ["kuli kuli", "kulikuli", "groundnut cake"],
    w: "Kuli-kuli",
  },
  {
    c: "zobo",
    g: "Hibiscus drink, served chilled.",
    a: ["zobo", "sobo", "hibiscus drink", "zobo drink"],
    w: "Hibiscus tea",
  },
  {
    c: "kunu",
    g: "Millet or sorghum drink.",
    a: ["kunu", "kunnu", "kunun"],
    w: "Kunu",
  },
  {
    c: "fura",
    g: "Millet balls eaten with nono.",
    a: ["fura", "fura da nono", "nono", "yogurt"],
    w: "Fura da nono",
  },
  {
    c: "palm wine",
    g: "Fermented palm sap drink.",
    a: ["palm wine", "palmwine", "emu", "ogogoro"],
    w: "Palm wine",
  },
  {
    c: "ogogoro",
    g: "Local gin distilled from palm wine.",
    a: ["ogogoro", "kai kai", "local gin"],
    w: "Ogogoro",
  },

  // Spices and seasoning
  {
    c: "tatashe",
    g: "Large red bell pepper used in stews.",
    a: ["tatashe", "tatashey", "red bell pepper", "bell pepper"],
    w: "Bell pepper",
  },
  {
    c: "ata rodo",
    g: "Small hot scotch bonnet pepper.",
    a: ["ata rodo", "atarodo", "rodo", "scotch bonnet", "hot pepper"],
    w: "Scotch bonnet",
  },
  {
    c: "shombo",
    g: "Long red pepper for stew colour.",
    a: ["shombo", "shombo pepper"],
    w: "Cayenne pepper",
  },
  {
    c: "uziza",
    g: "Peppery leaf used in Igbo soups.",
    a: ["uziza", "uziza leaf", "uziza leaves"],
    w: "Piper guineense",
  },
  {
    c: "ehuru",
    g: "African nutmeg used in soups.",
    a: ["ehuru", "ehuru seed", "african nutmeg"],
    w: "Monodora myristica",
  },
  {
    c: "dawadawa",
    g: "Fermented locust-bean seasoning.",
    a: ["dawadawa", "daddawa", "locust bean"],
    w: "Parkia biglobosa",
  },
  {
    c: "iru",
    g: "Fermented locust-bean seasoning.",
    a: ["iru", "iru pete", "ogiri", "locust bean"],
    w: "Parkia biglobosa",
  },
  {
    c: "crayfish",
    g: "Dried ground crayfish for soups.",
    a: ["crayfish", "ground crayfish", "dried crayfish"],
    w: "Crayfish",
  },

  // Beauty and care
  {
    c: "shea butter",
    g: "Moisturising butter used on skin and hair.",
    a: ["shea butter", "sheabutter", "ori", "ori butter", "karite"],
    w: "Shea butter",
  },
  {
    c: "black soap",
    g: "Traditional dark soap for bathing.",
    a: ["black soap", "ose dudu", "sabulu", "african black soap"],
    w: "African black soap",
  },
  {
    c: "camwood",
    g: "Red wood powder used in cosmetics.",
    a: ["camwood", "osun", "camwood powder"],
    w: "Baphia nitida",
  },
  {
    c: "palm kernel oil",
    g: "Oil used for cooking and skin care.",
    a: ["palm kernel oil", "pko", "kernel oil"],
    w: "Palm kernel oil",
  },
  {
    c: "coconut oil",
    g: "Cooking and hair oil.",
    a: ["coconut oil", "coco oil"],
    w: "Coconut oil",
  },

  // Household
  {
    c: "cooking pot",
    g: "Aluminium or stainless pot for cooking.",
    a: ["cooking pot", "pot", "cookware", "aluminium pot"],
    w: "Cookware and bakeware",
  },
  {
    c: "mortar and pestle",
    g: "Wooden or stone set for pounding food.",
    a: ["mortar and pestle", "mortar", "pestle", "wooden mortar"],
    w: "Mortar and pestle",
  },
  {
    c: "cooler",
    g: "Insulated box for keeping drinks cold.",
    a: ["cooler", "ice chest", "cool box"],
    w: "Cooler",
  },
  {
    c: "gas cooker",
    g: "Gas stove for home cooking.",
    a: ["gas cooker", "gas stove", "cooker"],
    w: "Gas stove",
  },
  {
    c: "bedsheet",
    g: "Bed sheet and pillowcase set.",
    a: ["bedsheet", "bed sheet", "bed sheets", "duvet"],
    w: "Bed sheet",
  },
  {
    c: "curtain",
    g: "Window curtain fabric or ready-made set.",
    a: ["curtain", "curtains", "window blind"],
    w: "Curtain",
  },
  {
    c: "rug",
    g: "Floor rug or small carpet.",
    a: ["rug", "carpet", "mat"],
    w: "Rug",
  },

  // Fashion and accessories
  {
    c: "sneakers",
    g: "Casual trainers.",
    a: ["sneakers", "sneaker", "trainers", "tennis shoes"],
    w: "Sneakers",
  },
  {
    c: "slippers",
    g: "Casual slip-on footwear.",
    a: ["slippers", "slipper", "sandals", "flip flops"],
    w: "Slipper",
  },
  {
    c: "wristwatch",
    g: "Watch worn on the wrist.",
    a: ["wristwatch", "watch", "watches"],
    w: "Watch",
  },
  {
    c: "handbag",
    g: "Bag for carrying personal items.",
    a: ["handbag", "hand bag", "bag", "bags", "purse"],
    w: "Handbag",
  },
  {
    c: "school bag",
    g: "Backpack for school books.",
    a: ["school bag", "schoolbag", "backpack", "rucksack"],
    w: "Backpack",
  },
  {
    c: "underwear",
    g: "Underwear and lingerie.",
    a: ["underwear", "panties", "bra", "boxers", "boxer shorts"],
    w: "Undergarment",
  },
  {
    c: "singlet",
    g: "Sleeveless vest.",
    a: ["singlet", "vest", "tank top"],
    w: "Undershirt",
  },
];

/** Leading phrases people use when asking for something, including Pidgin. */
const INTENT_PREFIXES = [
  "i want to buy",
  "i wan buy",
  "i want buy",
  "where can i buy",
  "where i go buy",
  "where can i find",
  "how much is",
  "how much be",
  "price of",
  "price for",
  "wetin be",
  "make i see",
  "make i find",
  "find me",
  "show me",
  "i want",
  "i need",
  "abeg",
  "please",
  "biko",
  "jare",
  "wetin",
  "find",
  "show",
  "how much",
  "the",
  "na",
].sort((a, b) => b.split(" ").length - a.split(" ").length);

const INTENT_SUFFIXES = ["please", "abeg", "jare", "for me", "abi"];

const MATCH_THRESHOLD = 0.8;
const ALTERNATIVE_THRESHOLD = 0.72;

/** Lowercase, strip accents and punctuation so spellings compare fairly. */
export function normalizeSearch(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Remove "I want to buy…" and similar framing before matching. */
function stripIntent(normalized: string): string {
  let words = normalized.split(" ").filter(Boolean);

  for (let pass = 0; pass < 6; pass += 1) {
    let changed = false;
    for (const phrase of INTENT_PREFIXES) {
      const parts = phrase.split(" ");
      if (parts.length > words.length) continue;
      if (parts.every((part, index) => words[index] === part)) {
        words = words.slice(parts.length);
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }

  for (let pass = 0; pass < 3; pass += 1) {
    let changed = false;
    for (const phrase of INTENT_SUFFIXES) {
      const parts = phrase.split(" ");
      if (parts.length > words.length) continue;
      const start = words.length - parts.length;
      if (parts.every((part, index) => words[start + index] === part)) {
        words = words.slice(0, start);
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }

  return words.join(" ").trim();
}

/** Optimal string alignment distance (Levenshtein plus adjacent swaps). */
function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table: number[][] = [];

  for (let i = 0; i < rows; i += 1) {
    const row = new Array<number>(cols).fill(0);
    row[0] = i;
    table.push(row);
  }
  const firstRow = table[0];
  if (firstRow) {
    for (let j = 0; j < cols; j += 1) firstRow[j] = j;
  }

  for (let i = 1; i < rows; i += 1) {
    const row = table[i];
    const previous = table[i - 1];
    if (!row || !previous) continue;

    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (row[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + cost,
      );

      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        const diagonal = table[i - 2]?.[j - 2];
        if (diagonal !== undefined) {
          row[j] = Math.min(row[j] ?? 0, diagonal + 1);
        }
      }
    }
  }

  return table[a.length]?.[b.length] ?? Math.max(a.length, b.length);
}

function scoreAlias(query: string, alias: string): number {
  if (!query || !alias) return 0;
  if (query === alias) return 1;

  const queryWords = query.split(" ");
  const aliasWords = alias.split(" ");

  if (
    queryWords.length > 1 &&
    queryWords.every((word) => aliasWords.includes(word))
  ) {
    return 0.93;
  }

  // A product noun after a known term: "tokumbo iphone" → "tokunbo",
  // "ankara fabric" → "ankara". The known term must be substantial so a short
  // word like "bag" does not swallow "bag of rice".
  if (query.startsWith(`${alias} `) && alias.length >= 5) {
    return 0.94;
  }

  // Complete the start of a word ("ankar" → "ankara"), but do not turn a
  // generic word into a longer phrase ("phone" → "phone charger").
  const prefixRemainder = alias.length - query.length;
  if (
    alias.startsWith(query) &&
    query.length >= 4 &&
    prefixRemainder <= (alias.includes(" ") ? 2 : 4)
  ) {
    return 0.9;
  }

  // A large length gap cannot reach the match threshold; skip the table.
  const longest = Math.max(query.length, alias.length);
  if (Math.abs(query.length - alias.length) > Math.ceil(longest * 0.28)) return 0;

  const distance = editDistance(query, alias);
  return Math.max(0, 1 - distance / longest);
}function dedupeTerms(terms: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const term of terms) {
    const trimmed = term.trim();
    const key = trimmed.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= 10) break;
  }

  return result;
}

/** Words that describe the request, not the product. */
const EXPANSION_STOPWORDS = new Set([
  "with",
  "from",
  "that",
  "this",
  "your",
  "have",
  "want",
  "need",
  "buy",
  "price",
  "please",
  "abeg",
  "jare",
]);

export type QueryIntent = SearchInterpretation & {
  /** Terms sent to MongoDB; canonical first. */
  terms: string[];
  /** What to look up on the web when the market has no match. */
  webQuery: string;
};

/**
 * Interpret a typed or spoken query. Returns a canonical term, a short gloss,
 * alternatives, and the expanded terms used for the database search.
 */
export function interpretQuery(raw: string): QueryIntent {
  const input = raw.trim();
  const normalized = normalizeSearch(input);
  const stripped = stripIntent(normalized) || normalized;

  let best: { seed: Seed; score: number } | null = null;

  if (stripped.length >= 2) {
    for (const seed of SEEDS) {
      for (const alias of [seed.c, ...seed.a]) {
        const score = scoreAlias(stripped, normalizeSearch(alias));
        if (!best || score > best.score) best = { seed, score };
      }
    }
  }

  const accepted =
    best && best.score >= MATCH_THRESHOLD && (stripped.length >= 4 || best.score === 1)
      ? best
      : null;
  const seed = accepted?.seed ?? null;

  const alternatives = seed
    ? SEEDS.filter((candidate) => candidate !== seed)
        .map((candidate) => ({
          candidate,
          score: Math.max(
            ...([candidate.c, ...candidate.a].map((alias) =>
              scoreAlias(stripped, normalizeSearch(alias)),
            )),
          ),
        }))
        .filter((row) => row.score >= ALTERNATIVE_THRESHOLD)
        .sort((a, b) => b.score - a.score)
        .slice(0, 2)
        .map((row) => ({ term: row.candidate.c, gloss: row.candidate.g }))
    : [];

  const corrected =
    seed && normalizeSearch(seed.c) !== stripped ? seed.c : null;

  // Keep the shopper's own product words as search terms too. "tokumbo iphone"
  // resolves to tokunbo, but the listing says "iPhone", so that word must
  // survive the expansion.
  const strippedTokens = stripped
    .split(" ")
    .filter(
      (word) =>
        word.length >= 4 &&
        !EXPANSION_STOPWORDS.has(word) &&
        !normalizeSearch(seed?.c ?? "").split(" ").includes(word),
    );

  return {
    input,
    normalized,
    corrected,
    gloss: seed?.g ?? null,
    confidence: accepted ? Math.round(accepted.score * 100) / 100 : 0,
    source: seed ? "lexicon" : "none",
    alternatives,
    terms: seed
      ? dedupeTerms([seed.c, stripped, ...strippedTokens, ...seed.a])
      : dedupeTerms([input, stripped, ...strippedTokens]),
    webQuery: seed?.w ?? seed?.c ?? input,
  };
}
