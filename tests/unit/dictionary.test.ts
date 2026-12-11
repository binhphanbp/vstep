import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  extractContextSentence,
  lemmatizeWord,
  lookupCandidates,
  lookupSelection,
  normalizeLookupQuery,
  resolveFromMaps,
  type RawDictMap,
} from "../../src/lib/dictionary";
import { allLessons } from "../../src/lib/full-exam-content";
import {
  CUSTOM_WORD_LIMIT,
  addCustomWord,
  customWords,
  dueVocabulary,
  findDeckWord,
  freshState,
  removeCustomWord,
  scheduleReview,
  stateSchema,
  updateCustomWordMeaning,
  vocabularyDeck,
} from "../../src/lib/learning";
import { buildErrorReport } from "../../src/lib/error-log";
import { putBack, recoverableOf } from "../../src/lib/recovery";

const core = JSON.parse(
  readFileSync("public/dict/core.json", "utf8"),
) as RawDictMap;

describe("contextual English–Vietnamese dictionary and word mining", () => {
  it("normalizes 1–4 word English selections and rejects numbers, punctuation-only, or full sentences", () => {
    expect(normalizeLookupQuery("  “Predators,” ")).toBe("Predators");
    expect(normalizeLookupQuery("take into account.")).toBe(
      "take into account",
    );
    expect(normalizeLookupQuery("eco–friendly")).toBe("eco-friendly");
    expect(normalizeLookupQuery("2026")).toBeNull();
    expect(normalizeLookupQuery("tiếng Việt")).toBeNull();
    expect(
      normalizeLookupQuery("This selection has more than four words in it"),
    ).toBeNull();
  });

  it("lemmatizes irregular forms, plurals, comparatives, contractions, and suffixes", () => {
    expect(lemmatizeWord("predators")).toContain("predator");
    expect(lemmatizeWord("went")).toContain("go");
    expect(lemmatizeWord("wolves")).toContain("wolf");
    expect(lemmatizeWord("cities")).toContain("city");
    expect(lemmatizeWord("stopped")).toContain("stop");
    expect(lemmatizeWord("making")).toContain("make");
    expect(lemmatizeWord("easiest")).toContain("easy");
    expect(lemmatizeWord("regularly")).toContain("regular");
    expect(lemmatizeWord("criteria")).toContain("criterion");
    expect(lemmatizeWord("couldn't")).toContain("could");
  });

  it("resolves inflected phrasal verbs and plural compounds against core.json", () => {
    expect(lookupCandidates("took into account")).toContain(
      "take into account",
    );
    expect(resolveFromMaps("took into account", [core])?.word).toBe(
      "take into account",
    );
    expect(resolveFromMaps("relied on", [core])?.word).toBe("rely on");
    expect(resolveFromMaps("greenhouse gases", [core])?.word).toBe(
      "greenhouse gas",
    );
    // Regression guards: -es/-ves must keep silent -e before rare stems (gif/not/gam/us)
    expect(resolveFromMaps("gives", [core])?.word).toBe("give");
    expect(resolveFromMaps("notes", [core])?.word).toBe("note");
    expect(resolveFromMaps("games", [core])?.word).toBe("game");
    expect(resolveFromMaps("buses", [core])?.word).toBe("bus");
    expect(resolveFromMaps("uses", [core])?.word).toBe("use");
    expect(resolveFromMaps("Predators", [core])).toMatchObject({
      word: "predator",
      matchedForm: "Predators",
      pos: "n.",
    });
    expect(resolveFromMaps("constructor", [core])).toBeNull();
    expect(resolveFromMaps("toString", [core])).toBeNull();
    expect(resolveFromMaps("valueOf", [core])).toBeNull();
  });

  it("packs core.json and 26 letter shards with clean modern VSTEP meanings and >90% corpus coverage", () => {
    let totalEntries = Object.keys(core).length;
    const shards: Record<string, RawDictMap> = {};
    for (let code = 97; code <= 122; code++) {
      const letter = String.fromCharCode(code);
      const shard = JSON.parse(
        readFileSync(`public/dict/en-vi-${letter}.json`, "utf8"),
      ) as RawDictMap;
      shards[letter] = shard;
      totalEntries += Object.keys(shard).length;
    }
    expect(totalEntries).toBeGreaterThan(90_000);
    expect(core.abandon[2]).not.toMatch(/nhiếp ảnh|bộm/i);
    expect(core.feedback[2]).toContain("phản hồi");
    expect(core.burnout[2]).toContain("kiệt sức");
    expect(core.commute[2]).toContain("đi lại hằng ngày");
    expect(core.share[2]).toContain("chia sẻ");
    expect(core.share[2]).not.toContain("lưỡi cày");
    expect(core.open[1]).toContain("v.");
    expect(core.open[2]).toContain("khai trương");
    expect(core.socket[2]).toContain("ổ cắm điện");
    expect(core.book[2]).toContain("đặt trước");

    // Zero double-slash IPAs, raw StarDict tags, or HTML entities across core.json and all 26 letter shards
    for (const [w, tuple] of Object.entries(core)) {
      expect(tuple[0], `core IPA for ${w}`).not.toContain("//");
      expect(tuple[2].trim().length, `core meaning for ${w}`).toBeGreaterThan(
        0,
      );
      expect(tuple[2], `core tags for ${w}`).not.toMatch(/<[^>]*>|&#?\w+;/);
    }
    for (const [letter, shard] of Object.entries(shards)) {
      for (const [w, tuple] of Object.entries(shard)) {
        expect(tuple[0], `shard ${letter} IPA for ${w}`).not.toContain("//");
        expect(
          tuple[2].trim().length,
          `shard ${letter} meaning for ${w}`,
        ).toBeGreaterThan(0);
        expect(tuple[2], `shard ${letter} tags for ${w}`).not.toMatch(
          /<[^>]*>|&#?\w+;/,
        );
      }
    }

    const lessonWords = new Set<string>();
    for (const lesson of allLessons) {
      const matches =
        `${lesson.title} ${lesson.text}`
          .toLowerCase()
          .match(/\b[a-z]{3,}\b/g) ?? [];
      for (const word of matches) lessonWords.add(word);
    }
    let matched = 0;
    for (const word of lessonWords) {
      const shard = shards[word[0]] ?? {};
      if (resolveFromMaps(word, [core, shard])) matched++;
    }
    expect(matched / lessonWords.size).toBeGreaterThan(0.92);
  });

  it("extracts the exact sentence containing the highlighted word without breaking on titles", () => {
    const passage =
      "# Neighbourhood Market\nMrs. Tam was doubtful at first. However, many visitors returned regularly and recommended the café to their friends.";
    expect(extractContextSentence(passage, "doubtful")).toBe(
      "Mrs. Tam was doubtful at first.",
    );
    expect(extractContextSentence(passage, "regularly")).toBe(
      "However, many visitors returned regularly and recommended the café to their friends.",
    );
  });

  it("manages customWords in the SRS deck, deduplicates authored words, preserves recovery, and redacts bug reports", () => {
    const now = new Date("2026-11-26T01:00:00.000Z");
    let state = freshState();

    // "reliable" is already in the open 20-card authored deck.
    const dup = addCustomWord(
      state,
      { word: "Reliable", meaning: "đáng tin cậy" },
      now,
    );
    expect(dup.status).toBe("exists");

    const added = addCustomWord(
      state,
      {
        word: "predator",
        ipa: "/ˈpredətə(r)/",
        pos: "n.",
        meaning: "động vật săn mồi",
        example: "Wolves and tigers are large predators.",
        topic: "Đề 132",
      },
      now,
    );
    expect(added.status).toBe("added");
    state = added.state;
    expect(customWords(state)).toHaveLength(1);
    expect(findDeckWord(state, "PREDATOR")?.meaning).toBe("động vật săn mồi");
    expect(dueVocabulary(state, now).some((c) => c.word === "predator")).toBe(
      true,
    );

    // Updating meaning and scheduling review keeps SRS intact.
    const id = customWords(state)[0].id;
    state = updateCustomWordMeaning(state, id, "thú săn mồi tự nhiên");
    state = {
      ...state,
      reviews: {
        ...state.reviews,
        [id]: scheduleReview(undefined, "good", now),
      },
    };
    expect(vocabularyDeck(state).find((c) => c.id === id)?.meaning).toBe(
      "thú săn mồi tự nhiên",
    );
    expect(stateSchema.safeParse(state).success).toBe(true);

    // Recovery restores customWords dropped by an older tab, and bug reports count without leaking text.
    const snap = recoverableOf(state);
    const wipedByOldTab = { ...state, customWords: undefined };
    expect(customWords(putBack(wipedByOldTab, snap))).toHaveLength(1);
    const report = JSON.stringify(buildErrorReport(state, ""));
    expect(report).toContain('"customWords":1');
    expect(report).not.toContain("thú săn mồi tự nhiên");

    // Removing the card removes its review schedule and leaves no empty array.
    const removed = removeCustomWord(state, id);
    expect(removed.customWords).toBeUndefined();
    expect(removed.reviews[id]).toBeUndefined();
    expect(CUSTOM_WORD_LIMIT).toBe(1000);
  });

  it("does not permanently cache transient HTTP failures on dictionary shards and recovers once online", async () => {
    let zAttempts = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/dict/core.json")) {
        return new Response(JSON.stringify(core), { status: 200 });
      }
      if (url.endsWith("/dict/en-vi-z.json")) {
        zAttempts += 1;
        if (zAttempts === 1) {
          return new Response("Service Unavailable", { status: 503 });
        }
        return new Response(
          JSON.stringify({ zephyr: ["/ˈzefə(r)/", "n.", "gió nhẹ"] }),
          { status: 200 },
        );
      }
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    try {
      const missedOffline = await lookupSelection("zephyr");
      expect(missedOffline).toBeNull();
      const recoveredOnline = await lookupSelection("zephyr");
      expect(recoveredOnline).toMatchObject({
        word: "zephyr",
        meaning: "gió nhẹ",
      });
      expect(zAttempts).toBe(2);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
