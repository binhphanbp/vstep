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
  inflectWordIpa,
  mouthPostureBadge,
  nextMinimalPairTurn,
  normalizeRpIpa,
  parseIpaSymbols,
  resolveWordPronunciation,
  vocabularyMatchingPhoneme,
} from "../../src/lib/ipa";
import {
  ENDING_QUIZ_BANK,
  IPA_ROADMAP_STAGES,
  QUICK_DIAGNOSTIC_ITEMS,
  VSTEP_ENDING_RULES,
  VSTEP_MISPRONOUNCED_WORDS,
  WRONG_VS_RIGHT_CONTRASTS,
  allCoachIdsValid,
  buildSessionCoachReport,
  computeRoadmapProgress,
  confidenceMessageForMastered,
  detectDroppedEnding,
  detectPrimaryStressSyllable,
  evaluateCustomSentenceSpeech,
  evaluateMinimalPairSpeech,
  evaluateSpokenAttempt,
  evaluateTrapWordSpeech,
  formatStressPattern,
  getPhonemeCoach,
  getWrongVsRightContrast,
  pickDailyWarmup,
  pickEndingQuizRound,
  plainSoundFeel,
  summarizeQuickDiagnostic,
} from "../../src/lib/ipa-coach";
import { analyzeAudioSamples } from "../../src/lib/ipa-audio";
import { handleIpaCoach } from "../../src/lib/grading/ipa-coach-ai";
import {
  GradeLimiter,
  PASSCODE_HEADER,
  type GradeDeps,
} from "../../src/lib/grading/server";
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
    // Unstressed word-final /i/ (opportunity, responsibility) must NEVER match long /iː/
    const iLongMatches = vocabularyMatchingPhoneme("i-long", vocabulary, 6);
    expect(iLongMatches.length).toBeGreaterThan(0);
    expect(iLongMatches.every((card) => card.ipa.includes("iː"))).toBe(true);
  });

  it("inflects -s/-es, -ed, -ing, and -er/-est IPA accurately using British RP rules", () => {
    expect(inflectWordIpa("books", "book", "/bʊk/")).toEqual({
      ipa: "/bʊks/",
      endingHint: "Đuôi -s đọc /s/",
    });
    expect(inflectWordIpa("gives", "give", "/ɡɪv/")).toEqual({
      ipa: "/ɡɪvz/",
      endingHint: "Đuôi -s đọc /z/",
    });
    expect(inflectWordIpa("watches", "watch", "/wɒtʃ/")).toEqual({
      ipa: "/wɒtʃɪz/",
      endingHint: "Đuôi -s/-es đọc /ɪz/",
    });
    expect(inflectWordIpa("buses", "bus", "/bʌs/")).toEqual({
      ipa: "/bʌsɪz/",
      endingHint: "Đuôi -s/-es đọc /ɪz/",
    });
    expect(inflectWordIpa("worked", "work", "/wɜːk/")).toEqual({
      ipa: "/wɜːkt/",
      endingHint: "Đuôi -ed đọc /t/",
    });
    expect(inflectWordIpa("played", "play", "/pleɪ/")).toEqual({
      ipa: "/pleɪd/",
      endingHint: "Đuôi -ed đọc /d/",
    });
    expect(inflectWordIpa("wanted", "want", "/ˈwɒnt/")).toEqual({
      ipa: "/ˈwɒntɪd/",
      endingHint: "Đuôi -ed đọc /ɪd/",
    });
    expect(inflectWordIpa("studying", "study", "/ˈstʌdi/").ipa).toBe(
      "/ˈstʌdiɪŋ/",
    );
    expect(inflectWordIpa("cheaper", "cheap", "/tʃiːp/").ipa).toBe("/tʃiːpə/");
    expect(inflectWordIpa("fastest", "fast", "/fɑːst/").ipa).toBe("/fɑːstɪst/");
    // Normalize StarDict IPA stress & symbols to Oxford/Cambridge RP
    expect(normalizeRpIpa("/θˈɪŋk/")).toBe("/θɪŋk/");
    expect(normalizeRpIpa("/frˈɛʃ/")).toBe("/freʃ/");
    expect(normalizeRpIpa("/kˈɒfi/")).toBe("/ˈkɒfi/");
    expect(normalizeRpIpa("/rɪlˈæks/")).toBe("/rɪˈlæks/");
    expect(normalizeRpIpa("/ɪmˈpruːv/")).toBe("/ɪmˈpruːv/");
    expect(normalizeRpIpa("/wˈɜːkt/")).toBe("/wɜːkt/");
    expect(normalizeRpIpa("/frˈɛndz/")).toBe("/frendz/");
    expect(normalizeRpIpa("/ˈlɪtl/")).toBe("/ˈlɪtl/");
    expect(normalizeRpIpa("/ɛndʒˈɔɪ/")).toBe("/enˈdʒɔɪ/");
    expect(normalizeRpIpa("/ˈpɑrtˈtaɪm/")).toBe("/ˈpɑːtˈtaɪm/");
    expect(normalizeRpIpa("/ˈniə/")).toBe("/nɪə/");
    expect(parseIpaSymbols("/ˈhiə/").map((p) => p.id)).toEqual(["h", "ia"]);
  });

  it("resolves common function words, irregulars, and contractions cleanly while skipping punctuation", async () => {
    const mockLookup = async () => null;
    expect(await resolveWordPronunciation("—", mockLookup)).toBeNull();
    expect(await resolveWordPronunciation("...", mockLookup)).toBeNull();

    for (const [word, expectedIpa] of [
      ["am", "/æm/"],
      ["is", "/ɪz/"],
      ["are", "/ɑː/"],
      ["would", "/wʊd/"],
      ["could", "/kʊd/"],
      ["those", "/ðəʊz/"],
      ["reading", "/ˈriːdɪŋ/"],
      ["went", "/went/"],
      ["thought", "/θɔːt/"],
      ["don't", "/dəʊnt/"],
      ["real", "/rɪəl/"],
      ["enjoy", "/ɪnˈdʒɔɪ/"],
      ["job", "/dʒɒb/"],
      ["part-time", "/ˌpɑːt ˈtaɪm/"],
      ["7:30", "/ˈsevn ˈθɜːti/"],
      ["2", "/tuː/"],
    ] as const) {
      const resolved = await resolveWordPronunciation(word, mockLookup);
      expect(resolved?.ipa, word).toBe(expectedIpa);
      expect(resolved?.meaning.length, word).toBeGreaterThan(0);
      expect(resolved?.phonemes.length, word).toBeGreaterThan(0);
    }
  });

  it("balances minimal-pair quiz turns with an anti-streak guard and derives mouth posture badges", async () => {
    // Even if random always favors side A (< 0.5), the anti-streak guard flips on turn 3
    const turn1 = nextMinimalPairTurn(4, null, 0.1);
    const turn2 = nextMinimalPairTurn(4, turn1, 0.1);
    const turn3 = nextMinimalPairTurn(4, turn2, 0.1);
    expect(turn1.target).toBe("a");
    expect(turn2.target).toBe("a");
    expect(turn3.target).toBe("b");
    expect(turn3.pairIndex).toBe(2);

    expect(mouthPostureBadge(findIpaById("th-voiceless")!)).toBe(
      "Đầu lưỡi giữa 2 răng",
    );
    expect(mouthPostureBadge(findIpaById("f")!)).toBe(
      "Răng trên chạm môi dưới",
    );
    expect(mouthPostureBadge(findIpaById("p")!)).toBe("Hai môi mím kín");
    expect(mouthPostureBadge(findIpaById("sh")!)).toBe("Môi: Chu tròn");
    expect(mouthPostureBadge(findIpaById("i-long")!)).toBe("Môi: Kéo ngang");
    expect(mouthPostureBadge(findIpaById("schwa")!)).toBe("Môi: Thả lỏng");

    // Beginner coach coverage: all 44 phonemes have plain-Vietnamese bridge, hand check, and VSTEP mini-sentence
    expect(allCoachIdsValid()).toBe(true);
    expect(IPA_ROADMAP_STAGES).toHaveLength(5);
    const stageIds = IPA_ROADMAP_STAGES.flatMap((s) => s.phonemeIds);
    expect(stageIds).toHaveLength(44);
    expect(new Set(stageIds).size).toBe(44);

    for (const item of IPA_PHONEMES) {
      const c = getPhonemeCoach(item);
      expect(c.viBridge.length, item.id).toBeGreaterThan(15);
      expect(c.handCheck.cue.length, item.id).toBeGreaterThan(15);
      expect(c.miniSentence.text.length, item.id).toBeGreaterThan(10);
      expect(c.miniSentence.vi.length, item.id).toBeGreaterThan(8);
      expect(c.miniSentence.focusWords.length, item.id).toBeGreaterThanOrEqual(
        1,
      );
      expect(c.trapFix.length, item.id).toBeGreaterThan(15);
      const trapSet = new Set(c.confusionTraps.map((t) => t.toLowerCase()));
      for (const ex of item.examples) {
        expect(
          trapSet.has(ex.word.toLowerCase()),
          `${item.id}:${ex.word}`,
        ).toBe(false);
      }
      const sentenceWords = new Set(
        c.miniSentence.text
          .split(/\s+/)
          .map((w) =>
            w.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, "").toLowerCase(),
          ),
      );
      for (const fw of c.miniSentence.focusWords) {
        expect(sentenceWords.has(fw.toLowerCase()), `${item.id}:${fw}`).toBe(
          true,
        );
      }
    }

    // Roadmap progress & 3-sound daily warm-up pick from earliest unfinished stage + rotate unseen sounds
    const initialProgress = computeRoadmapProgress([]);
    expect(initialProgress[0].done).toBe(0);
    expect(initialProgress[0].total).toBe(4);
    expect(initialProgress[0].completed).toBe(false);
    expect(pickDailyWarmup([], 3)).toEqual(["th-voiceless", "th-voiced", "sh"]);
    expect(
      pickDailyWarmup(["th-voiceless"], 3, ["th-voiceless", "th-voiced", "sh"]),
    ).toEqual(["tsh", "i-long", "i-short"]);

    const afterStage1 = computeRoadmapProgress([
      "th-voiceless",
      "th-voiced",
      "sh",
      "tsh",
    ]);
    expect(afterStage1[0].completed).toBe(true);
    expect(
      pickDailyWarmup(["th-voiceless", "th-voiced", "sh", "tsh"], 3),
    ).toEqual(["i-long", "i-short", "u-long"]);

    // Voice checker: exact match, homophones, spoken digits, Vietnamese trap fix, retry, and sentence shadowing
    const th = findIpaById("th-voiceless")!;
    expect(evaluateSpokenAttempt(th, "thin", ["thin"]).status).toBe("matched");
    const trapRes = evaluateSpokenAttempt(th, "thin", ["sin"]);
    expect(trapRes.status).toBe("trap");
    expect(trapRes.guidance).toContain("đầu lưỡi");
    expect(evaluateSpokenAttempt(th, "thin", ["banana"]).status).toBe("retry");

    expect(
      evaluateSpokenAttempt(findIpaById("s")!, "see", ["sea"]).status,
    ).toBe("matched");
    expect(
      evaluateSpokenAttempt(findIpaById("n")!, "know", ["no"]).status,
    ).toBe("matched");
    expect(
      evaluateSpokenAttempt(findIpaById("r")!, "write", ["right"]).status,
    ).toBe("matched");
    expect(
      evaluateSpokenAttempt(findIpaById("th-voiced")!, "there", ["their"])
        .status,
    ).toBe("matched");
    expect(evaluateSpokenAttempt(findIpaById("v")!, "five", ["5"]).status).toBe(
      "matched",
    );

    // Confidence milestones & Tab 2 / Tab 3 live speech evaluators
    expect(confidenceMessageForMastered(0)).toContain("1 âm đầu tiên");
    expect(confidenceMessageForMastered(44)).toContain("44/44");

    const sheepGroup = MINIMAL_PAIRS[0];
    const sheepPair = sheepGroup.pairs[0];
    expect(
      evaluateMinimalPairSpeech(sheepGroup, sheepPair, "a", ["sheep"]).status,
    ).toBe("matched");
    expect(
      evaluateMinimalPairSpeech(sheepGroup, sheepPair, "a", ["ship"]).status,
    ).toBe("trap");

    const sampleTokens = [
      {
        raw: "I",
        clean: "I",
        entry: null,
        ipa: "/aɪ/",
        meaning: "tôi",
        phonemes: [],
      },
      {
        raw: "think",
        clean: "think",
        entry: null,
        ipa: "/θɪŋk/",
        meaning: "nghĩ",
        phonemes: [findIpaById("th-voiceless")!],
      },
      {
        raw: "sheep",
        clean: "sheep",
        entry: null,
        ipa: "/ʃiːp/",
        meaning: "cừu",
        phonemes: [findIpaById("sh")!, findIpaById("i-long")!],
      },
    ];
    const sentGood = evaluateCustomSentenceSpeech(sampleTokens, [
      "I think sheep",
    ]);
    expect(sentGood.status).toBe("matched");
    expect(sentGood.matchedIndices).toEqual([0, 1, 2]);
    const sentRetry = evaluateCustomSentenceSpeech(sampleTokens, ["I"]);
    expect(sentRetry.status).toBe("retry");
    expect(sentRetry.missedTokens.map((t) => t.clean)).toContain("think");

    // 60-second VSTEP -s/-es and -ed endings kit completeness
    expect(VSTEP_ENDING_RULES).toHaveLength(2);
    for (const group of VSTEP_ENDING_RULES) {
      expect(group.rules).toHaveLength(3);
      for (const rule of group.rules) {
        expect(rule.examples).toHaveLength(4);
      }
    }

    // Wrong-vs-right acoustic contrasts, plain sound feel, 60s diagnostic, and multi-syllable word stress
    for (const [id, contrast] of Object.entries(WRONG_VS_RIGHT_CONTRASTS)) {
      expect(findIpaById(id), `contrast id ${id}`).toBeDefined();
      expect(contrast.wrongWord).not.toBe(contrast.rightWord);
      expect(contrast.wrongIpa.startsWith("/")).toBe(true);
      expect(contrast.rightIpa.startsWith("/")).toBe(true);
    }
    expect(getWrongVsRightContrast(th)?.wrongWord).toBe("sin");
    expect(getWrongVsRightContrast(th)?.rightWord).toBe("thin");
    for (const p of IPA_PHONEMES) {
      expect(plainSoundFeel(p).length).toBeGreaterThan(8);
    }

    expect(QUICK_DIAGNOSTIC_ITEMS).toHaveLength(5);
    for (const item of QUICK_DIAGNOSTIC_ITEMS) {
      expect(findIpaById(item.soundId)).toBeDefined();
    }
    const diagAllRight = summarizeQuickDiagnostic([
      true,
      true,
      true,
      true,
      true,
    ]);
    expect(diagAllRight.missedSoundIds).toEqual([]);
    expect(diagAllRight.recommendedSoundIds).toHaveLength(3);
    const diagSomeWrong = summarizeQuickDiagnostic([
      false,
      true,
      false,
      true,
      true,
    ]);
    expect(diagSomeWrong.missedSoundIds).toEqual(["th-voiceless", "sh"]);
    expect(diagSomeWrong.recommendedSoundIds).toEqual(["th-voiceless", "sh"]);

    expect(detectPrimaryStressSyllable("/ˈvɪzɪtɪŋ/")).toEqual({
      syllableCount: 3,
      stressedIndex: 1,
    });
    expect(detectPrimaryStressSyllable("/əˈnʌðə/")).toEqual({
      syllableCount: 3,
      stressedIndex: 2,
    });
    expect(detectPrimaryStressSyllable("/ɪnˈdʒɔɪ/")).toEqual({
      syllableCount: 2,
      stressedIndex: 2,
    });
    expect(detectPrimaryStressSyllable("/ˈləʊkl/")).toEqual({
      syllableCount: 2,
      stressedIndex: 1,
    });
    expect(detectPrimaryStressSyllable("/ɡɪvz/")).toBeNull();
    expect(formatStressPattern(2, 1)).toBe("● ·");
    expect(formatStressPattern(3, 2)).toBe("· ● ·");

    // 20 classic VSTEP mispronounced words dataset & speech evaluation
    expect(VSTEP_MISPRONOUNCED_WORDS).toHaveLength(20);
    expect(
      new Set(VSTEP_MISPRONOUNCED_WORDS.map((w) => w.word.toLowerCase())).size,
    ).toBe(20);
    for (const trap of VSTEP_MISPRONOUNCED_WORDS) {
      expect(
        findIpaById(trap.focusPhonemeId),
        `trap focus ${trap.word}`,
      ).toBeDefined();
      expect(trap.ipa.startsWith("/")).toBe(true);
      expect(trap.wrongHabit.length).toBeGreaterThan(5);
      expect(trap.rightCue.length).toBeGreaterThan(10);
    }
    const clothesTrap = VSTEP_MISPRONOUNCED_WORDS.find(
      (w) => w.word === "clothes",
    )!;
    expect(evaluateTrapWordSpeech(clothesTrap, ["close"]).status).toBe(
      "matched",
    );
    expect(evaluateTrapWordSpeech(clothesTrap, ["cloud"]).status).toBe("retry");

    // 30-second -s/-es & -ed reflex quiz bank & balanced 5-word rounds
    expect(ENDING_QUIZ_BANK["s-es"].length).toBeGreaterThanOrEqual(5);
    expect(ENDING_QUIZ_BANK.ed.length).toBeGreaterThanOrEqual(5);
    const sRound = pickEndingQuizRound("s-es", 0);
    const edRound = pickEndingQuizRound("ed", 0);
    expect(sRound).toHaveLength(5);
    expect(edRound).toHaveLength(5);
    expect(new Set(sRound.map((i) => i.answer)).size).toBe(3);
    expect(new Set(edRound.map((i) => i.answer)).size).toBe(3);

    const fSound = findIpaById("f")!;
    expect(
      evaluateSpokenAttempt(
        fSound,
        getPhonemeCoach(fSound).miniSentence.text,
        ["5 friendly friends flew very far"],
        "sentence",
      ).status,
    ).toBe("matched");

    const gSound = findIpaById("g")!;
    expect(
      evaluateSpokenAttempt(
        gSound,
        getPhonemeCoach(gSound).miniSentence.text,
        ["lets go to the green garden together"],
        "sentence",
      ).status,
    ).toBe("matched");

    const thCoach = getPhonemeCoach(th);
    expect(
      evaluateSpokenAttempt(
        th,
        thCoach.miniSentence.text,
        ["I think this Thursday is healthy"],
        "sentence",
      ).status,
    ).toBe("matched");
    expect(
      evaluateSpokenAttempt(
        th,
        thCoach.miniSentence.text,
        ["hello"],
        "sentence",
      ).status,
    ).toBe("retry");

    // 4-pillar pronunciation feedback: dropped endings, dynamic L1 substitutions, sentence checklist, session report
    expect(detectDroppedEnding("health", "hell")?.label).toContain("âm cuối");
    expect(detectDroppedEnding("worked", "work")?.label).toContain("-ed");
    expect(detectDroppedEnding("gives", "give")?.label).toContain("-s");
    expect(detectDroppedEnding("think", "think")).toBeNull();

    const dynSub = evaluateSpokenAttempt(th, "think", ["sink"]);
    expect(dynSub.status).toBe("trap");
    expect(dynSub.errorKind).toBe("consonant-sub");
    expect(dynSub.diagnosisTag).toContain("/θ/ → /s");
    expect(dynSub.praise?.length).toBeGreaterThan(10);
    expect(dynSub.mouthStep?.length).toBeGreaterThan(10);

    const dropEnd = evaluateSpokenAttempt(th, "health", ["hell"]);
    expect(dropEnd.status).toBe("trap");
    expect(dropEnd.errorKind).toBe("final-drop");
    expect(dropEnd.diagnosisTag).toContain("Rớt");

    const shSound = findIpaById("sh")!;
    expect(evaluateSpokenAttempt(shSound, "she", ["see"]).status).toBe("trap");

    const workedTokens = [
      {
        raw: "She",
        clean: "She",
        entry: null,
        ipa: "/ʃiː/",
        meaning: "cô ấy",
        phonemes: [shSound],
      },
      {
        raw: "worked",
        clean: "worked",
        entry: null,
        ipa: "/wɜːkt/",
        meaning: "đã làm việc",
        phonemes: [findIpaById("er-long")!, findIpaById("t")!],
      },
      {
        raw: "well",
        clean: "well",
        entry: null,
        ipa: "/wel/",
        meaning: "tốt",
        phonemes: [findIpaById("w")!],
      },
    ];
    const sentDrop = evaluateCustomSentenceSpeech(workedTokens, [
      "She work well",
    ]);
    expect(sentDrop.droppedEndingWords).toContain("worked");
    expect(sentDrop.strengthNote.length).toBeGreaterThan(10);
    expect(sentDrop.fixChecklist.some((c) => c.includes("worked"))).toBe(true);

    // Session coach report aggregates real session attempts
    expect(buildSessionCoachReport([])).toBeNull();
    expect(
      buildSessionCoachReport([
        {
          label: "thin (/θ/)",
          ok: true,
          soundId: "th-voiceless",
        },
      ]),
    ).toBeNull();
    const report = buildSessionCoachReport([
      {
        label: "thin (/θ/)",
        ok: true,
        errorKind: "exact",
        soundId: "th-voiceless",
      },
      {
        label: "health (/θ/)",
        ok: false,
        errorKind: "final-drop",
        soundId: "th-voiceless",
      },
      {
        label: "she (/ʃ/)",
        ok: false,
        errorKind: "consonant-sub",
        soundId: "sh",
      },
    ]);
    expect(report?.clearCount).toBe(1);
    expect(report?.totalAttempts).toBe(3);
    expect(report?.strengths).toContain("thin (/θ/)");
    expect(
      report?.focusAdvice.some((tip) => tip.toLowerCase().includes("âm cuối")),
    ).toBe(true);
    expect(report?.nextAction.label.length).toBeGreaterThan(5);

    // Client-side Web Audio acoustic analyzer (volume, clipping, vowel length, VSTEP pacing)
    const sr = 16000;
    const makeTone = (sec: number, amp: number, square = false) => {
      const out = new Float32Array(Math.round(sr * sec));
      for (let i = 0; i < out.length; i++) {
        const s = Math.sin((2 * Math.PI * 220 * i) / sr);
        out[i] = square ? (s >= 0 ? amp : -amp) : s * amp;
      }
      return out;
    };
    const silentRes = analyzeAudioSamples(new Float32Array(100), sr, {
      kind: "word",
      word: "thin",
      phonemeSymbol: "θ",
      longVowel: false,
      shortVowel: false,
    });
    expect(silentRes.clarity).toBe("silent");

    const quietRes = analyzeAudioSamples(makeTone(0.8, 0.015), sr, {
      kind: "word",
      word: "thin",
      phonemeSymbol: "θ",
      longVowel: false,
      shortVowel: false,
    });
    expect(quietRes.clarity).toBe("quiet");

    const clippedRes = analyzeAudioSamples(makeTone(0.8, 1.0, true), sr, {
      kind: "word",
      word: "pea",
      phonemeSymbol: "p",
      longVowel: false,
      shortVowel: false,
    });
    expect(clippedRes.clarity).toBe("clipped");

    const shortLongVowelRes = analyzeAudioSamples(makeTone(0.22, 0.25), sr, {
      kind: "word",
      word: "sheep",
      phonemeSymbol: "iː",
      longVowel: true,
      shortVowel: false,
    });
    expect(shortLongVowelRes.clarity).toBe("clear");
    expect(shortLongVowelRes.tip).toContain("DÀI");

    const fastSentRes = analyzeAudioSamples(makeTone(1.2, 0.25), sr, {
      kind: "sentence",
      wordCount: 10,
    });
    expect(fastSentRes.clarity).toBe("clear");
    expect(fastSentRes.wordsPerSec).toBeGreaterThan(3.5);
    expect(fastSentRes.tip).toContain("hơi nhanh");

    const idealSentRes = analyzeAudioSamples(makeTone(2.6, 0.25), sr, {
      kind: "sentence",
      wordCount: 6,
    });
    expect(idealSentRes.clarity).toBe("clear");
    expect(idealSentRes.praise).toContain("vừa tai");

    // Zero anatomy jargon across all 44 phonemes & beginner coach cards + clean "takes" verb meaning
    const jargonRe = /gờ lợi|ngạc cứng|ngạc mềm/i;
    for (const p of IPA_PHONEMES) {
      expect(jargonRe.test(p.viTip), `viTip ${p.id}`).toBe(false);
      expect(jargonRe.test(p.mouth.placeLabel), `placeLabel ${p.id}`).toBe(
        false,
      );
      for (const s of p.steps) {
        expect(jargonRe.test(s), `step ${p.id}`).toBe(false);
      }
      for (const ph of p.mouth.phases) {
        expect(jargonRe.test(ph), `phase ${p.id}`).toBe(false);
      }
      const c = getPhonemeCoach(p);
      expect(jargonRe.test(c.viBridge), `viBridge ${p.id}`).toBe(false);
      expect(jargonRe.test(c.handCheck.cue), `handCheck ${p.id}`).toBe(false);
      expect(jargonRe.test(c.trapFix), `trapFix ${p.id}`).toBe(false);
    }
    const takesResolved = await resolveWordPronunciation("takes", async () => ({
      word: "take",
      matchedForm: "takes",
      ipa: "/teɪk/",
      pos: "n.",
      meaning: "sự cầm, sự nắm",
    }));
    expect(takesResolved?.ipa).toBe("/teɪks/");
    expect(takesResolved?.meaning).toContain("lấy");

    // Server route handler handleIpaCoach: config gate, passcode gate, 2-step blind silence gate, and grounded review
    let reviewStepCalled = false;
    const fakeDeps = (overrides?: Partial<GradeDeps>): GradeDeps => ({
      env: {
        GEMINI_API_KEY: "test-key",
        GRADER_PASSCODE: "123456789012",
      },
      limiter: new GradeLimiter(20, 2),
      generate: () => async (req) => {
        if (req.label === "ipa-coach-transcribe") {
          return { hasSpeech: true, transcript: "sin" };
        }
        reviewStepCalled = true;
        return {
          status: "reviewed",
          // Intentionally claim "chuan" while listing an issue to verify server self-consistency clamp -> "gan-chuan"
          verdict: "chuan",
          clarityScore: 8,
          heardAs: "sin",
          praise: "Giọng đọc rõ ràng và tự tin!",
          issues: [
            {
              sound: "/θ/",
              detail: "Đầu lưỡi hơi thụt vào trong nên nghe gần sang /s/.",
              fix: "Thò đầu lưỡi nhẹ ra giữa 2 răng cửa rồi thổi gió êm.",
            },
          ],
          nextStep: "Nói chậm từ “thin” 2 lần với đầu lưỡi giữa 2 răng.",
        };
      },
      ...overrides,
    });

    const unconfigured = await handleIpaCoach(
      new Request("https://local/api/ipa/coach", { method: "POST" }),
      fakeDeps({ env: {} }),
    );
    expect(unconfigured.status).toBe(503);

    const wrongPass = await handleIpaCoach(
      new Request("https://local/api/ipa/coach", {
        method: "POST",
        headers: { [PASSCODE_HEADER]: "wrong-pass" },
      }),
      fakeDeps(),
    );
    expect(wrongPass.status).toBe(401);

    const badMimeForm = new FormData();
    badMimeForm.set("meta", JSON.stringify({ mode: "word", target: "thin" }));
    badMimeForm.set(
      "audio",
      new File([new Uint8Array(600)], "clip.txt", { type: "text/plain" }),
    );
    const badMimeRes = await handleIpaCoach(
      new Request("https://local/api/ipa/coach", {
        method: "POST",
        headers: { [PASSCODE_HEADER]: "123456789012" },
        body: badMimeForm,
      }),
      fakeDeps(),
    );
    expect(badMimeRes.status).toBe(415);

    // Blind silence gate: non-speech/silence returns status="silent" & clarityScore=1 WITHOUT calling Step 2
    let secondCallOnSilence = false;
    const silentForm = new FormData();
    silentForm.set(
      "meta",
      JSON.stringify({ mode: "word", target: "thin", soundSymbol: "θ" }),
    );
    silentForm.set(
      "audio",
      new File([new Uint8Array(700)], "tone.wav", { type: "audio/wav" }),
    );
    const silentApiRes = await handleIpaCoach(
      new Request("https://local/api/ipa/coach", {
        method: "POST",
        headers: { [PASSCODE_HEADER]: "123456789012" },
        body: silentForm,
      }),
      fakeDeps({
        generate: () => async (req) => {
          if (req.label === "ipa-coach-transcribe") {
            return { hasSpeech: false, transcript: "" };
          }
          secondCallOnSilence = true;
          throw new Error("Step 2 must not be invoked for non-speech audio");
        },
      }),
    );
    expect(silentApiRes.status).toBe(200);
    expect(secondCallOnSilence).toBe(false);
    const silentBody = (await silentApiRes.json()) as {
      review: { status: string; verdict: string; clarityScore: number };
    };
    expect(silentBody.review.status).toBe("silent");
    expect(silentBody.review.verdict).toBe("can-chinh");
    expect(silentBody.review.clarityScore).toBe(1);

    const okForm = new FormData();
    okForm.set(
      "meta",
      JSON.stringify({
        mode: "word",
        target: "thin",
        ipa: "/θɪn/",
        soundSymbol: "θ",
      }),
    );
    okForm.set(
      "audio",
      new File([new Uint8Array(700)], "clip.webm", { type: "audio/webm" }),
    );
    const okRes = await handleIpaCoach(
      new Request("https://local/api/ipa/coach", {
        method: "POST",
        headers: { [PASSCODE_HEADER]: "123456789012" },
        body: okForm,
      }),
      fakeDeps(),
    );
    expect(okRes.status).toBe(200);
    expect(reviewStepCalled).toBe(true);
    const okBody = (await okRes.json()) as {
      review: { clarityScore: number; verdict: string; issues: unknown[] };
    };
    expect(okBody.review.clarityScore).toBe(8);
    expect(okBody.review.verdict).toBe("gan-chuan");
    expect(okBody.review.issues).toHaveLength(1);
  });
});
