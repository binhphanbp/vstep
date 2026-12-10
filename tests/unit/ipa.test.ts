import { describe, expect, it } from "vitest";
import {
  IPA_CONSONANTS,
  IPA_DIPHTHONGS,
  IPA_MONOPHTHONGS,
  IPA_PHONEMES,
  MINIMAL_PAIRS,
  PRONUNCIATION_DRILLS,
  TRICKY_VI_PHONEMES,
  findIpaById,
  findIpaBySymbol,
  parseIpaSymbols,
  vocabularyMatchingPhoneme,
} from "../../src/lib/ipa";
import { vocabulary } from "../../src/lib/content";

describe("44-phoneme British IPA dataset and helpers", () => {
  it("contains all 44 standard RP phonemes split into 12 monophthongs, 8 diphthongs, and 24 consonants", () => {
    expect(IPA_PHONEMES).toHaveLength(44);
    expect(IPA_MONOPHTHONGS).toHaveLength(12);
    expect(IPA_DIPHTHONGS).toHaveLength(8);
    expect(IPA_CONSONANTS).toHaveLength(24);
    expect(new Set(IPA_PHONEMES.map((p) => p.id)).size).toBe(44);
    expect(new Set(IPA_PHONEMES.map((p) => p.symbol)).size).toBe(44);
  });

  it("highlights exactly 16 high-impact sounds tricky for Vietnamese learners with complete Vietnamese pedagogy", () => {
    expect(TRICKY_VI_PHONEMES).toHaveLength(16);
    for (const phoneme of IPA_PHONEMES) {
      expect(phoneme.anchor.word.length).toBeGreaterThan(1);
      expect(phoneme.anchor.ipa.startsWith("/")).toBe(true);
      expect(phoneme.examples.length).toBeGreaterThanOrEqual(4);
      expect(phoneme.steps.length).toBeGreaterThanOrEqual(3);
      expect(phoneme.viTip.length).toBeGreaterThan(30);
      expect(phoneme.spellings.length).toBeGreaterThanOrEqual(1);
      expect(phoneme.mouth.phases).toHaveLength(3);
      expect(phoneme.mouth.jawOpen).toBeGreaterThan(0);
      expect(phoneme.mouth.jawOpen).toBeLessThanOrEqual(1);
      if (phoneme.pairId) {
        const partner = findIpaById(phoneme.pairId);
        expect(partner, `missing counterpart for ${phoneme.id}`).toBeDefined();
        expect(partner?.pairId).toBe(phoneme.id);
      }
    }
  });

  it("opens the velum only for nasal consonants /m, n, ŋ/ and marks all 20 vowels voiced", () => {
    const nasals = IPA_PHONEMES.filter((p) => p.mouth.velumOpen).map(
      (p) => p.symbol,
    );
    expect(nasals).toEqual(["m", "n", "ŋ"]);
    for (const vowel of [...IPA_MONOPHTHONGS, ...IPA_DIPHTHONGS]) {
      expect(vowel.voiced, `${vowel.symbol} should be voiced`).toBe(true);
    }
    const voicelessConsonants = IPA_CONSONANTS.filter((p) => !p.voiced).map(
      (p) => p.symbol,
    );
    expect(voicelessConsonants).toEqual([
      "p",
      "t",
      "tʃ",
      "k",
      "f",
      "θ",
      "s",
      "ʃ",
      "h",
    ]);
  });

  it("tokenizes both Mây vocabulary IPA and dictionary variant symbols accurately", () => {
    expect(parseIpaSymbols("/ʃiːp/").map((p) => p.symbol)).toEqual([
      "ʃ",
      "iː",
      "p",
    ]);
    expect(parseIpaSymbols("/ˈθɔːtfl/").map((p) => p.symbol)).toEqual([
      "θ",
      "ɔː",
      "t",
      "f",
      "l",
    ]);
    // Variants present in public/dict/core.json: ɡ (U+0261), ʤ, :, ɛ, ɫ, oʊ
    expect(parseIpaSymbols("/ˈɡʊd/").map((p) => p.id)).toEqual([
      "g",
      "u-short",
      "d",
    ]);
    expect(parseIpaSymbols("/ʤoʊk/").map((p) => p.id)).toEqual([
      "dzh",
      "ou",
      "k",
    ]);
    expect(parseIpaSymbols("/tɛɫ/").map((p) => p.id)).toEqual([
      "t",
      "e-short",
      "l",
    ]);
    expect(findIpaBySymbol("θ")?.id).toBe("th-voiceless");
  });

  it("connects minimal pairs and Mây VSTEP vocabulary cards to real phonemes", () => {
    expect(MINIMAL_PAIRS).toHaveLength(12);
    for (const group of MINIMAL_PAIRS) {
      expect(findIpaById(group.soundA)).toBeDefined();
      expect(findIpaById(group.soundB)).toBeDefined();
      expect(group.pairs).toHaveLength(4);
      for (const pair of group.pairs) {
        expect(pair.a.word).not.toBe(pair.b.word);
        expect(pair.a.ipa.startsWith("/")).toBe(true);
        expect(pair.b.ipa.startsWith("/")).toBe(true);
      }
    }
    expect(PRONUNCIATION_DRILLS).toHaveLength(5);
    for (const drill of PRONUNCIATION_DRILLS) {
      for (const id of drill.focusIds) {
        expect(findIpaById(id)).toBeDefined();
      }
    }
    const shMatches = vocabularyMatchingPhoneme("sh", vocabulary, 6);
    expect(shMatches.length).toBeGreaterThan(0);
    expect(shMatches.every((card) => card.ipa.includes("ʃ"))).toBe(true);
  });
});
