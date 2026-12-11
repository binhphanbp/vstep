import { sentenceSpans } from "./marks";

/** Compact `[ipa, pos, meaning]` tuple stored in `public/dict/*.json`. */
export type RawDictTuple = readonly [string, string, string];
export type RawDictMap = Record<string, RawDictTuple>;

export type DictionaryEntry = {
  /** Canonical headword or phrase in the dictionary, e.g. `"predator"`. */
  word: string;
  /** Cleaned text that was highlighted, e.g. `"predators"`. */
  matchedForm: string;
  /** IPA transcription, e.g. `"/ˈpredətə(r)/"`. */
  ipa: string;
  /** Abbreviated part of speech, e.g. `"n."`, `"v. · n."`, `"phr."`. */
  pos: string;
  /** Concise Vietnamese meaning. */
  meaning: string;
};

const IRREGULAR: Record<string, string> = {
  am: "be",
  is: "be",
  are: "be",
  was: "be",
  were: "be",
  been: "be",
  being: "be",
  had: "have",
  has: "have",
  having: "have",
  did: "do",
  does: "do",
  done: "do",
  went: "go",
  gone: "go",
  came: "come",
  became: "become",
  began: "begin",
  begun: "begin",
  took: "take",
  taken: "take",
  gave: "give",
  given: "give",
  saw: "see",
  seen: "see",
  knew: "know",
  known: "know",
  grew: "grow",
  grown: "grow",
  threw: "throw",
  thrown: "throw",
  flew: "fly",
  flown: "fly",
  drew: "draw",
  drawn: "draw",
  wrote: "write",
  written: "write",
  spoke: "speak",
  spoken: "speak",
  broke: "break",
  broken: "break",
  chose: "choose",
  chosen: "choose",
  drove: "drive",
  driven: "drive",
  rode: "ride",
  ridden: "ride",
  rose: "rise",
  risen: "rise",
  fell: "fall",
  fallen: "fall",
  ate: "eat",
  eaten: "eat",
  drank: "drink",
  drunk: "drink",
  sang: "sing",
  sung: "sing",
  swam: "swim",
  swum: "swim",
  sank: "sink",
  sunk: "sink",
  rang: "ring",
  rung: "ring",
  ran: "run",
  bought: "buy",
  brought: "bring",
  thought: "think",
  fought: "fight",
  caught: "catch",
  taught: "teach",
  sought: "seek",
  sold: "sell",
  told: "tell",
  held: "hold",
  built: "build",
  sent: "send",
  spent: "spend",
  lent: "lend",
  meant: "mean",
  kept: "keep",
  slept: "sleep",
  swept: "sweep",
  wept: "weep",
  felt: "feel",
  left: "leave",
  lost: "lose",
  shot: "shoot",
  led: "lead",
  fed: "feed",
  met: "meet",
  paid: "pay",
  laid: "lay",
  said: "say",
  made: "make",
  stood: "stand",
  understood: "understand",
  won: "win",
  sat: "sit",
  found: "find",
  bound: "bind",
  heard: "hear",
  dealt: "deal",
  learnt: "learn",
  wore: "wear",
  worn: "wear",
  tore: "tear",
  torn: "tear",
  stole: "steal",
  stolen: "steal",
  froze: "freeze",
  frozen: "freeze",
  woke: "wake",
  woken: "wake",
  shook: "shake",
  shaken: "shake",
  forgave: "forgive",
  forgiven: "forgive",
  children: "child",
  men: "man",
  women: "woman",
  mice: "mouse",
  teeth: "tooth",
  feet: "foot",
  geese: "goose",
  oxen: "ox",
  leaves: "leaf",
  lives: "life",
  wives: "wife",
  knives: "knife",
  wolves: "wolf",
  halves: "half",
  selves: "self",
  shelves: "shelf",
  loaves: "loaf",
  thieves: "thief",
  criteria: "criterion",
  phenomena: "phenomenon",
  analyses: "analysis",
  crises: "crisis",
  theses: "thesis",
  stimuli: "stimulus",
  better: "good",
  best: "good",
  worse: "bad",
  worst: "bad",
  further: "far",
  furthest: "far",
  farther: "far",
  farthest: "far",
  less: "little",
  least: "little",
};

const CONTRACTIONS: Record<string, string> = {
  "won't": "will",
  "can't": "can",
  "shan't": "shall",
  "don't": "do",
  "doesn't": "do",
  "didn't": "do",
  "isn't": "be",
  "aren't": "be",
  "wasn't": "be",
  "weren't": "be",
  "haven't": "have",
  "hasn't": "have",
  "hadn't": "have",
  "wouldn't": "would",
  "couldn't": "could",
  "shouldn't": "should",
  "mustn't": "must",
};

/**
 * Cleans a raw text selection and decides whether it is a lookupable English
 * word or 1–4 word phrase. Rejects numbers, long copied sentences and non-Latin text.
 */
export function normalizeLookupQuery(raw: string): string | null {
  const cleaned = raw
    .replace(/[’‘`]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned || cleaned.length < 2 || cleaned.length > 48) return null;
  if (/[^A-Za-z' -]/.test(cleaned)) return null;
  const words = cleaned.split(" ");
  if (words.length > 4) return null;
  if (words.some((w) => !/[A-Za-z]/.test(w))) return null;
  return cleaned;
}

/** Ordered base-form candidates for a single lowercase English word. */
export function lemmatizeWord(rawWord: string): string[] {
  const w = rawWord.toLowerCase().replace(/^'+|'+$/g, "");
  if (!w) return [];
  const out: string[] = [];
  const push = (candidate: string) => {
    if (candidate && candidate.length >= 2 && !out.includes(candidate))
      out.push(candidate);
  };

  push(w);
  if (CONTRACTIONS[w]) push(CONTRACTIONS[w]);
  if (IRREGULAR[w]) push(IRREGULAR[w]);

  const stripped = w.replace(/n't$/, "").replace(/'(?:s|re|ve|ll|d|m)$/, "");
  if (stripped !== w) {
    push(stripped);
    if (IRREGULAR[stripped]) push(IRREGULAR[stripped]);
  }

  const base = stripped || w;
  if (base.endsWith("ies") && base.length > 4) push(`${base.slice(0, -3)}y`);
  if (base.endsWith("es") && base.length > 3) {
    // Strip full `-es` first only after true English `-es` endings (ss/sh/ch/x/zz/o
    // or common -s singular nouns like bus/gas/focus); otherwise keep silent `-e`
    // first so `notes -> note`, `games -> game`, `gives -> give`, `uses -> use`
    // never get hijacked by `not`, `gam`, `gif`, or `us`.
    if (
      /(?:ss|sh|ch|x|zz|o)es$/.test(base) ||
      /(?:bus|gas|plus|focus|bonus|campus|virus|status|chorus|lens)es$/.test(
        base,
      )
    ) {
      push(base.slice(0, -2));
      push(base.slice(0, -1));
    } else {
      push(base.slice(0, -1));
      push(base.slice(0, -2));
    }
  }
  if (base.endsWith("ves") && base.length > 4) {
    push(`${base.slice(0, -3)}f`);
    push(`${base.slice(0, -3)}fe`);
  }
  if (
    base.endsWith("s") &&
    !base.endsWith("ss") &&
    !base.endsWith("us") &&
    !base.endsWith("is") &&
    base.length > 3
  ) {
    push(base.slice(0, -1));
  }
  if (base.endsWith("ied") && base.length > 4) push(`${base.slice(0, -3)}y`);
  if (base.endsWith("ed") && base.length > 4) {
    const stem = base.slice(0, -2);
    push(stem);
    push(base.slice(0, -1));
    if (stem.length >= 3 && stem.at(-1) === stem.at(-2))
      push(stem.slice(0, -1));
  }
  if (base.endsWith("ing") && base.length > 5) {
    if (base.endsWith("ying")) push(`${base.slice(0, -4)}ie`);
    const stem = base.slice(0, -3);
    push(stem);
    push(`${stem}e`);
    if (stem.length >= 3 && stem.at(-1) === stem.at(-2))
      push(stem.slice(0, -1));
  }
  if (base.endsWith("ily") && base.length > 5) push(`${base.slice(0, -3)}y`);
  if (base.endsWith("ally") && base.length > 6) {
    push(base.slice(0, -2));
    push(base.slice(0, -4));
  }
  if (base.endsWith("ly") && base.length > 4) {
    push(base.slice(0, -2));
    push(`${base.slice(0, -2)}e`);
  }
  if (base.endsWith("ier") && base.length > 4) push(`${base.slice(0, -3)}y`);
  if (base.endsWith("iest") && base.length > 5) push(`${base.slice(0, -4)}y`);
  if (base.endsWith("er") && base.length > 4) {
    const stem = base.slice(0, -2);
    push(stem);
    push(`${stem}e`);
    if (stem.length >= 3 && stem.at(-1) === stem.at(-2))
      push(stem.slice(0, -1));
  }
  if (base.endsWith("est") && base.length > 5) {
    const stem = base.slice(0, -3);
    push(stem);
    push(`${stem}e`);
    if (stem.length >= 3 && stem.at(-1) === stem.at(-2))
      push(stem.slice(0, -1));
  }

  if (base.includes("-")) {
    push(base.replace(/-/g, " "));
  }
  return out;
}

/** Ordered lookup keys for a single word or 2–4 word English selection. */
export function lookupCandidates(cleanedQuery: string): string[] {
  const lower = cleanedQuery.toLowerCase();
  const words = lower.split(" ");
  if (words.length === 1) return lemmatizeWord(words[0]);

  const out: string[] = [];
  const push = (s: string) => {
    if (s && !out.includes(s)) out.push(s);
  };
  push(lower);
  if (lower.includes("-")) push(lower.replace(/-/g, " "));

  // Inflected phrasal verbs ("took into account" -> "take into account", "relied on" -> "rely on")
  for (const first of lemmatizeWord(words[0])) {
    push([first, ...words.slice(1)].join(" "));
  }
  // Plural noun phrases ("greenhouse gases" -> "greenhouse gas", "carbon footprints" -> "carbon footprint")
  for (const last of lemmatizeWord(words.at(-1)!)) {
    push([...words.slice(0, -1), last].join(" "));
  }
  return out;
}

/** Synchronous lookup against already-loaded dictionary maps. */
export function resolveFromMaps(
  rawSelection: string,
  maps: readonly RawDictMap[],
): DictionaryEntry | null {
  const cleaned = normalizeLookupQuery(rawSelection);
  if (!cleaned) return null;
  const candidates = lookupCandidates(cleaned);
  for (const candidate of candidates) {
    for (const map of maps) {
      if (!Object.hasOwn(map, candidate)) continue;
      const hit = map[candidate];
      if (Array.isArray(hit) && typeof hit[2] === "string" && hit[2]) {
        return {
          word: candidate,
          matchedForm: cleaned,
          ipa: hit[0] || "",
          pos: hit[1] || "",
          meaning: hit[2],
        };
      }
    }
  }
  return null;
}

let coreCache: RawDictMap | null = null;
let corePromise: Promise<RawDictMap> | null = null;
const shardCache = new Map<string, RawDictMap>();
const shardPromises = new Map<string, Promise<RawDictMap>>();

async function loadCore(): Promise<RawDictMap> {
  if (coreCache) return coreCache;
  if (!corePromise) {
    corePromise = fetch("/dict/core.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<RawDictMap>;
      })
      .then((data) => {
        coreCache = data;
        return data;
      })
      .catch(() => {
        corePromise = null;
        return {};
      });
  }
  return corePromise;
}

async function loadShard(letter: string): Promise<RawDictMap> {
  const key = letter.toLowerCase();
  if (!/^[a-z]$/.test(key)) return {};
  const cached = shardCache.get(key);
  if (cached) return cached;
  let pending = shardPromises.get(key);
  if (!pending) {
    pending = fetch(`/dict/en-vi-${key}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<RawDictMap>;
      })
      .then((data) => {
        shardCache.set(key, data);
        return data;
      })
      .catch(() => {
        shardPromises.delete(key);
        return {};
      });
    shardPromises.set(key, pending);
  }
  return pending;
}

/**
 * Looks up a highlighted word or short phrase in Tier 1 (`core.json`) first,
 * falling back lazily to the matching Tier 2 letter shard (`en-vi-[a-z].json`).
 */
export async function lookupSelection(
  rawSelection: string,
): Promise<DictionaryEntry | null> {
  const cleaned = normalizeLookupQuery(rawSelection);
  if (!cleaned) return null;
  const core = await loadCore();
  const inCore = resolveFromMaps(cleaned, [core]);
  if (inCore) return inCore;

  const candidates = lookupCandidates(cleaned);
  const letters = [
    ...new Set(
      candidates.map((c) => c[0] ?? "").filter((ch) => /^[a-z]$/.test(ch)),
    ),
  ];
  const shards = await Promise.all(letters.map((ch) => loadShard(ch)));
  return resolveFromMaps(cleaned, [core, ...shards]);
}

/**
 * Extracts the exact English sentence containing `selectedText` from `blockText`
 * (using Mây's `sentenceSpans` splitter so abbreviations like `Mr.` / `Dr.` keep
 * the sentence intact) for contextual flashcard mining.
 */
export function extractContextSentence(
  blockText: string,
  selectedText: string,
  maxLength = 240,
): string {
  const cleanBlock = blockText.replace(/\s+/g, " ").trim();
  const needle = selectedText.replace(/\s+/g, " ").trim();
  if (!cleanBlock) return needle;

  const spans = sentenceSpans(blockText);
  const lowerNeedle = needle.toLowerCase();
  for (const span of spans) {
    const sentence = blockText
      .slice(span.start, span.end)
      .replace(/^#{1,6}\s+/, "")
      .replace(/\s+/g, " ")
      .trim();
    if (sentence.toLowerCase().includes(lowerNeedle)) {
      return sentence.length <= maxLength
        ? sentence
        : `${sentence.slice(0, maxLength - 1).trimEnd()}…`;
    }
  }
  return cleanBlock.length <= maxLength
    ? cleanBlock
    : `${cleanBlock.slice(0, maxLength - 1).trimEnd()}…`;
}
