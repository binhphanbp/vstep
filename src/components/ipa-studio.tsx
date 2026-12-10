"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Ear,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  IPA_CONSONANTS,
  IPA_DIPHTHONGS,
  IPA_MONOPHTHONGS,
  IPA_PHONEMES,
  MINIMAL_PAIRS,
  PRONUNCIATION_DRILLS,
  TRICKY_VI_PHONEMES,
  findIpaById,
  nextMinimalPairTurn,
  readMasteredPhonemes,
  resolveWordPronunciation,
  vocabularyMatchingPhoneme,
  writeMasteredPhonemes,
  type IpaPhoneme,
  type MinimalPairGroup,
  type MinimalPairTurnState,
  type ResolvedPronunciationToken,
} from "@/lib/ipa";
import { vocabulary, type Vocabulary } from "@/lib/content";
import { lookupSelection } from "@/lib/dictionary";
import { SPEECH_BITS_PER_SECOND } from "@/lib/recordings";
import { useStudy } from "./study-provider";
import { IpaMouthSvg } from "./ipa-mouth-svg";

type StudioTab = "chart" | "pairs" | "transcribe";
type ChartFilter = "all" | "tricky" | "remaining";

const SPEEDS = [0.5, 0.75, 1, 1.25] as const;
type SpeedValue = (typeof SPEEDS)[number];

const PHASE_STOPS = [
  { num: "Pha 1", name: "Chuẩn bị", label: "Pha 1 · Chuẩn bị", value: 0.16 },
  { num: "Pha 2", name: "Tạo âm", label: "Pha 2 · Tạo âm", value: 0.52 },
  { num: "Pha 3", name: "Nhả hơi", label: "Pha 3 · Nhả hơi", value: 0.88 },
] as const;

/** Held in module scope until `onend` so Chrome does not GC utterances mid-speech. */
const activeUtterances = new Set<SpeechSynthesisUtterance>();

function stopAllSpeech() {
  if (typeof window === "undefined") return;
  window.speechSynthesis?.cancel();
  activeUtterances.clear();
}

function voiceRank(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  const name = voice.name.toLowerCase();
  if (!lang.startsWith("en")) return -1;
  let score = 0;
  if (lang === "en-gb") score += 40;
  else if (lang.startsWith("en-gb")) score += 35;
  else if (lang === "en-au") score += 15;
  else score += 10;
  if (
    name.includes("google uk english") ||
    name.includes("libby") ||
    name.includes("sonia") ||
    name.includes("ryan")
  ) {
    score += 30;
  } else if (name.includes("natural") || name.includes("online")) {
    score += 15;
  }
  return score;
}

function pickEnglishVoice(): {
  voice: SpeechSynthesisVoice | undefined;
  missingEnglish: boolean;
} {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { voice: undefined, missingEnglish: false };
  }
  const voices = window.speechSynthesis.getVoices();
  const english = voices
    .filter((v) => v.lang.toLowerCase().startsWith("en"))
    .sort((a, b) => voiceRank(b) - voiceRank(a));
  return {
    voice: english[0],
    missingEnglish: voices.length > 0 && english.length === 0,
  };
}

function renderHighlightedWord(word: string, highlight: string) {
  if (!highlight) return word;
  const idx = word.toLowerCase().indexOf(highlight.toLowerCase());
  if (idx < 0) return word;
  return (
    <>
      {word.slice(0, idx)}
      <mark className="ipa-word-mark">
        {word.slice(idx, idx + highlight.length)}
      </mark>
      {word.slice(idx + highlight.length)}
    </>
  );
}

export function IpaStudio() {
  const { state } = useStudy();
  const [tab, setTab] = useState<StudioTab>("chart");
  const [selectedId, setSelectedId] = useState<string>("th-voiceless");
  const [chartFilter, setChartFilter] = useState<ChartFilter>("all");
  const [masteredIds, setMasteredIds] = useState<string[]>([]);
  const [speed, setSpeed] = useState<SpeedValue>(0.75);
  const [playingAnim, setPlayingAnim] = useState(false);
  const [animProgress, setAnimProgress] = useState(0.54);
  const [voiceWarning, setVoiceWarning] = useState("");
  const [activeSpokenWord, setActiveSpokenWord] = useState("");

  // Ephemeral mic self-check state (in-memory blob only; never stored in IndexedDB)
  const [micRecording, setMicRecording] = useState(false);
  const [micUrl, setMicUrl] = useState("");
  const [micError, setMicError] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const micUrlRef = useRef("");

  // Minimal pairs state
  const [selectedPairId, setSelectedPairId] = useState<string>(
    MINIMAL_PAIRS[0].id,
  );
  const [quiz, setQuiz] = useState<MinimalPairTurnState | null>(null);
  const pairTimerRef = useRef<number | null>(null);

  // Sentence IPA lookup state
  const [sentence, setSentence] = useState(PRONUNCIATION_DRILLS[0].sentence);
  const [tokens, setTokens] = useState<ResolvedPronunciationToken[]>([]);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupCount, setLookupCount] = useState(0);
  const [copiedIpa, setCopiedIpa] = useState(false);
  const lookupSeqRef = useRef(0);
  const copyTimerRef = useRef<number | null>(null);

  // Animation loop refs
  const rafRef = useRef<number | null>(null);
  const chartColRef = useRef<HTMLDivElement>(null);
  const detailPanelRef = useRef<HTMLElement>(null);

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);
  const isMastered = masteredSet.has(selectedId);

  const phoneme = useMemo(
    () => findIpaById(selectedId) ?? IPA_PHONEMES[0],
    [selectedId],
  );
  const counterpart = useMemo(
    () => (phoneme.pairId ? findIpaById(phoneme.pairId) : undefined),
    [phoneme],
  );

  // Combine authored VSTEP vocabulary with Gùa's custom mined words
  const allVocabCards = useMemo<Vocabulary[]>(() => {
    const custom: Vocabulary[] = (state.customWords ?? []).map((item) => ({
      id: item.id,
      word: item.word,
      ipa: item.ipa,
      meaning: item.meaning,
      example: item.example,
      topic: item.topic,
    }));
    return [...custom, ...vocabulary];
  }, [state.customWords]);

  const matchedVocab = useMemo(
    () => vocabularyMatchingPhoneme(phoneme.id, allVocabCards, 6),
    [allVocabCards, phoneme.id],
  );

  const activePairGroup: MinimalPairGroup = useMemo(
    () =>
      MINIMAL_PAIRS.find((item) => item.id === selectedPairId) ??
      MINIMAL_PAIRS[0],
    [selectedPairId],
  );
  const pairSoundA = findIpaById(activePairGroup.soundA);
  const pairSoundB = findIpaById(activePairGroup.soundB);
  const currentQuizPair = quiz ? activePairGroup.pairs[quiz.pairIndex] : null;
  const currentQuizTarget =
    quiz && currentQuizPair
      ? quiz.target === "a"
        ? currentQuizPair.a
        : currentQuizPair.b
      : null;
  const currentQuizCorrect =
    quiz !== null && quiz.picked !== null && quiz.picked === quiz.target;
  const matchedDrill = PRONUNCIATION_DRILLS.find(
    (item) => item.sentence === sentence,
  );

  // Combined sentence IPA line & deduplicated tricky sounds appearing in the sentence
  const sentenceIpaLine = useMemo(() => {
    const parts = tokens
      .map((tok) => tok.ipa.replace(/^\/+|\/+$/g, ""))
      .filter(Boolean);
    return parts.length ? `/${parts.join(" ")}/` : "";
  }, [tokens]);

  const sentenceTrickyPhonemes = useMemo(() => {
    const seen = new Set<string>();
    const out: IpaPhoneme[] = [];
    for (const tok of tokens) {
      for (const item of tok.phonemes) {
        if (item.trickyForVi && !seen.has(item.id)) {
          seen.add(item.id);
          out.push(item);
        }
      }
    }
    return out;
  }, [tokens]);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setPlayingAnim(false);
  }, []);

  const clearMic = useCallback(() => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
    mediaRecorderRef.current = null;
    if (micUrlRef.current) {
      URL.revokeObjectURL(micUrlRef.current);
      micUrlRef.current = "";
    }
    setMicRecording(false);
    setMicUrl("");
    setMicError("");
  }, []);

  const speakText = useCallback(
    (text: string, customRate?: number, onDone?: () => void) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setVoiceWarning(
          "Trình duyệt này chưa hỗ trợ giọng đọc tự động. Gùa có thể thử Chrome hoặc Edge để nghe âm mẫu.",
        );
        onDone?.();
        return;
      }
      if (pairTimerRef.current !== null) {
        window.clearTimeout(pairTimerRef.current);
        pairTimerRef.current = null;
      }
      stopAllSpeech();
      const { voice, missingEnglish } = pickEnglishVoice();
      setVoiceWarning(
        missingEnglish
          ? "Thiết bị hiện chưa cài giọng tiếng Anh nên trình duyệt có thể đọc chưa chuẩn. Gùa vẫn xem được trọn vẹn khẩu hình động và hướng dẫn bên dưới."
          : "",
      );
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-GB";
      try {
        if (voice) utterance.voice = voice;
      } catch {
        // Ignore shimmed voice objects.
      }
      utterance.rate = customRate ?? speed;
      setActiveSpokenWord(text);
      utterance.onend = () => {
        activeUtterances.delete(utterance);
        setActiveSpokenWord("");
        onDone?.();
      };
      utterance.onerror = () => {
        activeUtterances.delete(utterance);
        setActiveSpokenWord("");
        onDone?.();
      };
      activeUtterances.add(utterance);
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        activeUtterances.delete(utterance);
        setActiveSpokenWord("");
        onDone?.();
      }
    },
    [speed],
  );

  const runMouthAnimation = useCallback(
    (rateValue: number) => {
      stopAnimation();
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) {
        setAnimProgress(0.65);
        setPlayingAnim(false);
        return;
      }
      const durationMs = Math.round(1650 / rateValue);
      const startedAt = performance.now();
      setPlayingAnim(true);
      setAnimProgress(0);
      const tick = (now: number) => {
        const elapsed = now - startedAt;
        const nextProgress = Math.min(1, elapsed / durationMs);
        setAnimProgress(nextProgress);
        if (nextProgress < 1) {
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
          setPlayingAnim(false);
        }
      };
      rafRef.current = window.requestAnimationFrame(tick);
    },
    [stopAnimation],
  );

  const playPhonemeDemo = useCallback(
    (target: IpaPhoneme, rateOverride?: number) => {
      const effectiveRate = rateOverride ?? speed;
      runMouthAnimation(effectiveRate);
      speakText(target.anchor.word, effectiveRate);
    },
    [runMouthAnimation, speakText, speed],
  );

  const selectPhoneme = useCallback(
    (next: IpaPhoneme, autoPlay = true, scrollOnMobile = false) => {
      setSelectedId(next.id);
      clearMic();
      if (autoPlay) {
        playPhonemeDemo(next);
      } else {
        stopAnimation();
        setAnimProgress(0.54);
      }
      if (
        scrollOnMobile &&
        typeof window !== "undefined" &&
        window.matchMedia("(max-width: 979px)").matches
      ) {
        window.requestAnimationFrame(() => {
          detailPanelRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        });
      }
    },
    [clearMic, playPhonemeDemo, stopAnimation],
  );

  const toggleMastered = useCallback((id: string) => {
    setMasteredIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      writeMasteredPhonemes(next);
      return next;
    });
  }, []);

  const jumpToPhonemeFromOtherTab = useCallback(
    (id: string) => {
      const target = findIpaById(id);
      if (!target) return;
      setChartFilter("all");
      setTab("chart");
      selectPhoneme(target, true);
      window.requestAnimationFrame(() => {
        detailPanelRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      });
    },
    [selectPhoneme],
  );

  // Ordered visible phonemes for Prev/Next stepping & keyboard arrows
  const filterList = useCallback(
    (list: readonly IpaPhoneme[]) => {
      if (chartFilter === "tricky") return list.filter((p) => p.trickyForVi);
      if (chartFilter === "remaining")
        return list.filter((p) => !masteredSet.has(p.id));
      return list;
    },
    [chartFilter, masteredSet],
  );

  const visibleMonophthongs = useMemo(
    () => filterList(IPA_MONOPHTHONGS),
    [filterList],
  );
  const visibleDiphthongs = useMemo(
    () => filterList(IPA_DIPHTHONGS),
    [filterList],
  );
  const visibleConsonants = useMemo(
    () => filterList(IPA_CONSONANTS),
    [filterList],
  );
  const orderedVisible = useMemo(
    () => [...visibleMonophthongs, ...visibleDiphthongs, ...visibleConsonants],
    [visibleConsonants, visibleDiphthongs, visibleMonophthongs],
  );

  const stepPhoneme = useCallback(
    (delta: -1 | 1) => {
      const pool = orderedVisible.length > 0 ? orderedVisible : IPA_PHONEMES;
      const idx = pool.findIndex((item) => item.id === phoneme.id);
      const nextIdx = idx < 0 ? 0 : (idx + delta + pool.length) % pool.length;
      selectPhoneme(pool[nextIdx], true);
    },
    [orderedVisible, phoneme.id, selectPhoneme],
  );

  // Pre-warm Chrome voices, restore mastered IDs, and honor optional `?sound=<id>` link.
  useEffect(() => {
    const synth = window.speechSynthesis;
    synth?.getVoices();
    const onVoicesChanged = () => {
      synth?.getVoices();
    };
    synth?.addEventListener?.("voiceschanged", onVoicesChanged);

    const initialSound = new URLSearchParams(window.location.search).get(
      "sound",
    );
    const savedMastered = readMasteredPhonemes();
    const initRaf = window.requestAnimationFrame(() => {
      if (savedMastered.length > 0) setMasteredIds(savedMastered);
      if (initialSound && findIpaById(initialSound)) {
        setSelectedId(initialSound);
      }
    });

    return () => {
      window.cancelAnimationFrame(initRaf);
      synth?.removeEventListener?.("voiceschanged", onVoicesChanged);
      if (pairTimerRef.current !== null) {
        window.clearTimeout(pairTimerRef.current);
      }
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      stopAnimation();
      stopAllSpeech();
      clearMic();
    };
  }, [clearMic, stopAnimation]);

  // Keyboard shortcuts on Tab 1: R = replay audio & mouth animation, ← / → = previous / next sound
  useEffect(() => {
    if (tab !== "chart") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.querySelector(".tour-layer, .dict-popover, .sidebar.open"))
        return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, [contenteditable='true'], audio",
        )
      ) {
        return;
      }
      if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        playPhonemeDemo(phoneme);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepPhoneme(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepPhoneme(-1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phoneme, playPhonemeDemo, stepPhoneme, tab]);

  // Quick ephemeral self-check recording
  const toggleMicCheck = async () => {
    if (micRecording) {
      mediaRecorderRef.current?.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setMicError(
        "Trình duyệt hoặc môi trường hiện tại chưa hỗ trợ ghi âm nhanh.",
      );
      return;
    }
    setMicError("");
    stopAllSpeech();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/webm",
      ].find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: SPEECH_BITS_PER_SECOND,
      });
      mediaRecorderRef.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        setMicRecording(false);
        const blob = new Blob(chunks, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size > 0) {
          if (micUrlRef.current) URL.revokeObjectURL(micUrlRef.current);
          const nextUrl = URL.createObjectURL(blob);
          micUrlRef.current = nextUrl;
          setMicUrl(nextUrl);
        }
      };
      recorder.onerror = () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        setMicRecording(false);
        setMicError(
          "Ghi âm bị gián đoạn. Gùa kiểm tra quyền micro rồi thử lại nhé.",
        );
      };
      recorder.start();
      setMicRecording(true);
    } catch {
      setMicError(
        "Chưa mở được micro. Gùa cho phép quyền micro trên trình duyệt nếu muốn tự nghe lại giọng mình.",
      );
    }
  };

  // Minimal pairs: speak A then B back-to-back
  const speakMinimalPair = (wordA: string, wordB: string) => {
    speakText(wordA, speed, () => {
      pairTimerRef.current = window.setTimeout(() => {
        speakText(wordB, speed);
      }, 420);
    });
  };

  const startQuizQuestion = (
    group: MinimalPairGroup,
    prev?: MinimalPairTurnState | null,
  ) => {
    const nextState = nextMinimalPairTurn(group.pairs.length, prev ?? null);
    setQuiz(nextState);
    const item = group.pairs[nextState.pairIndex];
    speakText(nextState.target === "a" ? item.a.word : item.b.word, speed);
  };

  const answerQuiz = (choice: "a" | "b") => {
    if (!quiz || quiz.picked !== null) return;
    const correct = choice === quiz.target;
    setQuiz({
      ...quiz,
      picked: choice,
      correctCount: quiz.correctCount + (correct ? 1 : 0),
      totalCount: quiz.totalCount + 1,
    });
  };

  // Sentence IPA lookup using Mây's built-in 94k-word dictionary + RP inflection rules
  const runTranscribe = useCallback(async (inputText: string) => {
    const seq = ++lookupSeqRef.current;
    const rawWords = inputText.trim().split(/\s+/).filter(Boolean).slice(0, 40);
    if (!rawWords.length) {
      setTokens([]);
      setLookupBusy(false);
      return;
    }
    setLookupBusy(true);
    const resolved = await Promise.all(
      rawWords.map((raw) => resolveWordPronunciation(raw, lookupSelection)),
    );
    if (seq !== lookupSeqRef.current) return;
    setTokens(
      resolved.filter(
        (item): item is ResolvedPronunciationToken => item !== null,
      ),
    );
    setLookupCount((c) => c + 1);
    setLookupBusy(false);
  }, []);

  const openTranscribeTab = () => {
    setTab("transcribe");
    if (lookupCount === 0 && sentence.trim()) {
      void runTranscribe(sentence);
    }
  };

  const copySentenceIpa = async () => {
    if (!sentenceIpaLine || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(sentenceIpaLine);
      setCopiedIpa(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedIpa(false), 1800);
    } catch {
      // Clipboard blocked in restricted context; ignore silently.
    }
  };

  // Current phase caption synced to animation progress (0-35%, 35-70%, 70-100%)
  const activePhaseIndex = animProgress < 0.35 ? 0 : animProgress < 0.7 ? 1 : 2;
  const activePhaseText = phoneme.mouth.phases[activePhaseIndex];

  const bbcUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `BBC Learning English The Sounds of English ${phoneme.bbcQuery}`,
  )}`;

  const renderTile = (item: IpaPhoneme) => {
    const selected = item.id === phoneme.id;
    const mastered = masteredSet.has(item.id);
    const isConsonant = item.group === "consonant";
    const voiceClass = isConsonant
      ? item.voiced
        ? "is-voiced-tile"
        : "is-unvoiced-tile"
      : "is-vowel-tile";
    return (
      <button
        key={item.id}
        type="button"
        className={`ipa-tile ${voiceClass} ${selected ? "active" : ""} ${mastered ? "is-mastered" : ""}`}
        aria-pressed={selected}
        aria-label={`Âm /${item.symbol}/ như trong ${item.anchor.word} (${item.anchor.meaning})${
          item.voiced ? ", hữu thanh" : ", vô thanh"
        }${mastered ? ", đã vững" : ""}`}
        onClick={() => selectPhoneme(item, true, true)}
      >
        {mastered ? (
          <span
            className="ipa-mastered-badge"
            title="Đã luyện vững âm này"
            aria-hidden="true"
          >
            <Check size={10} strokeWidth={3} />
          </span>
        ) : (
          item.trickyForVi && (
            <span
              className="ipa-tricky-dot"
              title="Âm người Việt hay phát âm nhầm"
              aria-hidden="true"
            />
          )
        )}
        <span className="ipa-tile-symbol" lang="en">
          {item.symbol}
        </span>
        <span className="ipa-tile-word" lang="en">
          {item.anchor.word}
        </span>
      </button>
    );
  };

  return (
    <div className="page ipa-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow" lang="en">
            <AudioLines size={15} />
            PRONUNCIATION STUDIO · 44 BRITISH IPA SOUNDS
          </div>
          <h1>Bảng IPA &amp; Khẩu hình phát âm</h1>
          <p>
            Chạm vào từng âm để xem mặt cắt miệng chuyển động, nghe âm chuẩn và
            biết ngay lỗi người Việt hay vấp khi nói VSTEP.
          </p>
        </div>
        <div className="ipa-heading-meta">
          <span className="pill">
            <Sparkles size={13} />
            {masteredIds.length > 0
              ? `Đã vững ${masteredIds.length}/44 âm · ${TRICKY_VI_PHONEMES.length} âm hay sai`
              : `44 âm Anh-Anh · ${TRICKY_VI_PHONEMES.length} âm hay sai`}
          </span>
        </div>
      </div>

      {/* Mode tabs */}
      <div
        className="ipa-tabs"
        role="tablist"
        aria-label="Chế độ luyện phát âm IPA"
      >
        <button
          id="ipa-tab-chart"
          type="button"
          role="tab"
          aria-selected={tab === "chart"}
          aria-controls="ipa-panel-chart"
          className={`filter ${tab === "chart" ? "active" : ""}`}
          onClick={() => setTab("chart")}
        >
          <AudioLines size={15} />
          Bảng 44 âm IPA
        </button>
        <button
          id="ipa-tab-pairs"
          type="button"
          role="tab"
          aria-selected={tab === "pairs"}
          aria-controls="ipa-panel-pairs"
          className={`filter ${tab === "pairs" ? "active" : ""}`}
          onClick={() => setTab("pairs")}
        >
          <Ear size={15} />
          Cặp âm dễ nhầm ({MINIMAL_PAIRS.length})
        </button>
        <button
          id="ipa-tab-transcribe"
          type="button"
          role="tab"
          aria-selected={tab === "transcribe"}
          aria-controls="ipa-panel-transcribe"
          className={`filter ${tab === "transcribe" ? "active" : ""}`}
          onClick={openTranscribeTab}
        >
          <BookOpen size={15} />
          Tra phiên âm câu nói
        </button>
      </div>

      {voiceWarning && (
        <div className="notice" role="status">
          {voiceWarning}
        </div>
      )}

      {/* ─────────────────── TAB 1: 44 IPA CHART + STICKY MOUTH STUDIO ─────────────────── */}
      {tab === "chart" && (
        <div
          id="ipa-panel-chart"
          role="tabpanel"
          aria-labelledby="ipa-tab-chart"
          className="ipa-studio-layout"
        >
          <div ref={chartColRef} className="ipa-chart-col">
            <div className="ipa-chart-toolbar">
              <div className="ipa-filter-group">
                <button
                  type="button"
                  className={`ipa-mini-pill ${chartFilter === "all" ? "active" : ""}`}
                  aria-pressed={chartFilter === "all"}
                  onClick={() => setChartFilter("all")}
                >
                  Đủ 44 âm
                </button>
                <button
                  type="button"
                  className={`ipa-mini-pill ${chartFilter === "tricky" ? "active" : ""}`}
                  aria-pressed={chartFilter === "tricky"}
                  onClick={() => setChartFilter("tricky")}
                >
                  {TRICKY_VI_PHONEMES.length} âm người Việt hay sai
                </button>
                {masteredIds.length > 0 && (
                  <button
                    type="button"
                    className={`ipa-mini-pill ${chartFilter === "remaining" ? "active" : ""}`}
                    aria-pressed={chartFilter === "remaining"}
                    onClick={() => setChartFilter("remaining")}
                  >
                    Chưa vững ({44 - masteredIds.length})
                  </button>
                )}
              </div>
              <div className="ipa-legend" aria-label="Chú thích màu ô âm">
                <span>
                  <i className="ipa-swatch is-unvoiced-tile" /> Vô thanh
                </span>
                <span>
                  <i className="ipa-swatch is-voiced-tile" /> Hữu thanh
                </span>
                <span>
                  <i className="ipa-swatch-dot" /> Hay nhầm
                </span>
              </div>
            </div>

            {orderedVisible.length === 0 ? (
              <section className="panel empty-state">
                <CheckCircle2 size={36} />
                <h2>Gùa đã đánh dấu vững toàn bộ 44 âm IPA!</h2>
                <p>
                  Gùa có thể chuyển sang tab “Cặp âm dễ nhầm” hoặc “Tra phiên âm
                  câu nói” để luyện ghép vào câu Speaking VSTEP thực tế nhé.
                </p>
                <button
                  type="button"
                  className="button primary small"
                  onClick={() => setChartFilter("all")}
                >
                  Xem lại đủ 44 âm
                </button>
              </section>
            ) : (
              <>
                {visibleMonophthongs.length > 0 && (
                  <section className="panel ipa-group-card">
                    <div className="ipa-group-head">
                      <h2>Nguyên âm đơn</h2>
                      <span>
                        {visibleMonophthongs.length} âm · luôn rung dây thanh
                      </span>
                    </div>
                    <div className="ipa-grid ipa-grid-vowels">
                      {visibleMonophthongs.map(renderTile)}
                    </div>
                  </section>
                )}

                {visibleDiphthongs.length > 0 && (
                  <section className="panel ipa-group-card">
                    <div className="ipa-group-head">
                      <h2>Nguyên âm đôi</h2>
                      <span>
                        {visibleDiphthongs.length} âm · lướt mượt 2 khẩu hình
                      </span>
                    </div>
                    <div className="ipa-grid ipa-grid-diphthongs">
                      {visibleDiphthongs.map(renderTile)}
                    </div>
                  </section>
                )}

                {visibleConsonants.length > 0 && (
                  <section className="panel ipa-group-card">
                    <div className="ipa-group-head">
                      <h2>Phụ âm</h2>
                      <span>
                        {visibleConsonants.length} âm · xếp theo cặp vô thanh /
                        hữu thanh
                      </span>
                    </div>
                    <div className="ipa-grid ipa-grid-consonants">
                      {visibleConsonants.map(renderTile)}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>

          <aside
            ref={detailPanelRef}
            className="panel ipa-detail-col"
            aria-label="Mô phỏng khẩu hình và cách phát âm chi tiết"
          >
            <div className="ipa-detail-head">
              <div className="ipa-detail-title">
                <span className="ipa-hero-symbol" lang="en">
                  /{phoneme.symbol}/
                </span>
                <div>
                  <h2>
                    <span lang="en">{phoneme.anchor.word}</span>{" "}
                    <span className="ipa-anchor-ipa" lang="en">
                      {phoneme.anchor.ipa}
                    </span>
                  </h2>
                  <p className="ipa-detail-sub">
                    {phoneme.anchor.meaning} · {phoneme.category}
                  </p>
                </div>
              </div>
              <div className="ipa-detail-tools">
                <button
                  type="button"
                  className="ipa-back-to-chart"
                  onClick={() => {
                    chartColRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                >
                  <ArrowUp size={13} />
                  Chọn âm khác
                </button>
                <div
                  className="ipa-step-nav"
                  aria-label="Chuyển nhanh giữa các âm"
                >
                  <button
                    type="button"
                    className="ipa-step-btn"
                    aria-label="Âm trước (mũi tên trái)"
                    onClick={() => stepPhoneme(-1)}
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    type="button"
                    className="ipa-step-btn"
                    aria-label="Âm tiếp theo (mũi tên phải)"
                    onClick={() => stepPhoneme(1)}
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
                <button
                  type="button"
                  className={`ipa-master-toggle ${isMastered ? "active" : ""}`}
                  aria-pressed={isMastered}
                  onClick={() => toggleMastered(phoneme.id)}
                >
                  <Check size={13} />
                  {isMastered ? "Đã vững âm này" : "Đánh dấu đã vững"}
                </button>
                {counterpart && (
                  <button
                    type="button"
                    className="ipa-pair-jump"
                    onClick={() => selectPhoneme(counterpart, true)}
                  >
                    <ArrowLeftRight size={14} />
                    So với /{counterpart.symbol}/ ({counterpart.anchor.word})
                  </button>
                )}
              </div>
            </div>

            {/* Animated Sagittal Vocal Tract SVG */}
            <IpaMouthSvg
              phoneme={phoneme}
              progress={animProgress}
              playing={playingAnim}
            />

            {/* Controls: Play + Speed + Interactive Scrubbing Timeline */}
            <div className="ipa-controls-card">
              <div className="ipa-controls-row">
                <button
                  type="button"
                  className="button primary small"
                  onClick={() => playPhonemeDemo(phoneme)}
                >
                  <Play size={15} />
                  Nghe &amp; xem khẩu hình
                </button>
                <div
                  className="ipa-speed-group"
                  role="group"
                  aria-label="Tốc độ đọc mẫu"
                >
                  {SPEEDS.map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={`ipa-speed-btn ${speed === value ? "active" : ""}`}
                      aria-pressed={speed === value}
                      onClick={() => {
                        setSpeed(value);
                        playPhonemeDemo(phoneme, value);
                      }}
                    >
                      {value}x
                    </button>
                  ))}
                </div>
              </div>
              <div className="ipa-progress-wrap">
                <input
                  type="range"
                  className="ipa-scrubber"
                  min={0}
                  max={100}
                  value={Math.round(animProgress * 100)}
                  style={
                    {
                      "--scrubber-pct": `${Math.round(animProgress * 100)}%`,
                    } as React.CSSProperties
                  }
                  aria-label="Kéo để xem từng khung hình chuyển động miệng"
                  onChange={(event) => {
                    stopAnimation();
                    setAnimProgress(Number(event.target.value) / 100);
                  }}
                />
                <div
                  className="ipa-phase-pills"
                  role="group"
                  aria-label="Chọn nhanh pha phát âm"
                >
                  {PHASE_STOPS.map((stop, idx) => (
                    <button
                      key={stop.label}
                      type="button"
                      className={`ipa-phase-btn ${activePhaseIndex === idx ? "active" : ""}`}
                      aria-label={stop.label}
                      aria-pressed={activePhaseIndex === idx}
                      onClick={() => {
                        stopAnimation();
                        setAnimProgress(stop.value);
                      }}
                    >
                      <span className="ipa-phase-num" aria-hidden="true">
                        {stop.num}
                      </span>
                      <span className="ipa-phase-name" aria-hidden="true">
                        {stop.name}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="ipa-phase-caption" aria-live="polite">
                  <strong>Pha {activePhaseIndex + 1}/3:</strong>{" "}
                  {activePhaseText}
                </p>
              </div>
            </div>

            {/* Ephemeral self-check mic compare */}
            <div className="ipa-mic-bar">
              <button
                type="button"
                className={`button secondary small ${micRecording ? "is-recording" : ""}`}
                onClick={toggleMicCheck}
              >
                {micRecording ? <Square size={14} /> : <Mic size={14} />}
                {micRecording ? "Dừng ghi âm" : "Tự đọc thử & nghe lại"}
              </button>
              {micUrl ? (
                <audio
                  className="ipa-mic-audio"
                  controls
                  src={micUrl}
                  aria-label="Bản tự đọc thử của bạn"
                />
              ) : (
                <span className="ipa-mic-hint">
                  Ghi nhanh vài giây để tự so giọng (không lưu vào bộ nhớ máy).
                  Phím R nghe lại, ←/→ đổi âm.
                </span>
              )}
              {micError && (
                <p className="ipa-mic-error" role="alert">
                  {micError}
                </p>
              )}
            </div>

            {/* 3-step articulation guide */}
            <div className="ipa-section">
              <h3>Cách đặt miệng chuẩn</h3>
              <ol className="ipa-steps-list">
                {phoneme.steps.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </div>

            {/* Targeted Vietnamese L1 tip */}
            <div className="ipa-vi-tip">
              <h3>Mẹo tránh lỗi người Việt hay gặp</h3>
              <p>{phoneme.viTip}</p>
            </div>

            {/* Common spelling clues */}
            <div className="ipa-section">
              <h3>Dấu hiệu mặt chữ hay gặp</h3>
              <div className="ipa-spelling-chips">
                {phoneme.spellings.map((pattern) => (
                  <span key={pattern} className="ipa-spelling-chip">
                    {pattern}
                  </span>
                ))}
              </div>
            </div>

            {/* Clickable example words */}
            <div className="ipa-section">
              <h3>Từ mẫu — chạm để nghe</h3>
              <div className="ipa-example-grid">
                {phoneme.examples.map((ex) => {
                  const speakingNow = activeSpokenWord === ex.word;
                  return (
                    <button
                      key={ex.word}
                      type="button"
                      className={`ipa-example-btn ${speakingNow ? "is-speaking" : ""}`}
                      onClick={() => {
                        runMouthAnimation(speed);
                        speakText(ex.word);
                      }}
                    >
                      <span className="ipa-example-top">
                        <strong lang="en">
                          {renderHighlightedWord(ex.word, ex.highlight)}
                        </strong>
                        <Volume2 size={14} />
                      </span>
                      <span className="ipa-example-ipa" lang="en">
                        {ex.ipa}
                      </span>
                      <span className="ipa-example-vi">{ex.meaning}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Words from Mây's VSTEP vocabulary deck (including Gùa's custom words) */}
            {matchedVocab.length > 0 && (
              <div className="ipa-section">
                <h3>Từ VSTEP trong Vườn từ Mây có âm /{phoneme.symbol}/</h3>
                <div className="ipa-vocab-chips">
                  {matchedVocab.map((card) => (
                    <button
                      key={card.id}
                      type="button"
                      className="ipa-vocab-chip"
                      onClick={() => speakText(card.word)}
                    >
                      <Volume2 size={13} />
                      <strong lang="en">{card.word}</strong>
                      <span className="ipa-vocab-ipa" lang="en">
                        {card.ipa}
                      </span>
                      <span className="ipa-vocab-meaning">
                        · {card.meaning}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* External BBC Learning English video link (zero iframe to respect strict CSP) */}
            <div className="ipa-external-row">
              <a
                className="text-link"
                href={bbcUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Xem video bản xứ (BBC Learning English) cho âm /{phoneme.symbol}
                /
                <ArrowUpRight size={14} />
              </a>
            </div>
          </aside>
        </div>
      )}

      {/* ─────────────────── TAB 2: MINIMAL PAIRS STUDIO ─────────────────── */}
      {tab === "pairs" && (
        <div
          id="ipa-panel-pairs"
          role="tabpanel"
          aria-labelledby="ipa-tab-pairs"
          className="stack"
        >
          <section className="panel">
            <div className="ipa-group-head">
              <h2>12 cặp âm người Việt hay nghe và đọc lẫn nhất</h2>
              <span>Chọn một cặp để đối chiếu khẩu hình và luyện tai</span>
            </div>
            <div className="ipa-pair-selector">
              {MINIMAL_PAIRS.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  className={`ipa-mini-pill ${activePairGroup.id === group.id ? "active" : ""}`}
                  aria-pressed={activePairGroup.id === group.id}
                  onClick={() => {
                    setSelectedPairId(group.id);
                    setQuiz(null);
                  }}
                >
                  {group.title}
                </button>
              ))}
            </div>
          </section>

          <div className="ipa-pairs-grid">
            <section className="panel">
              <div className="ipa-pair-detail-head">
                <div>
                  <h2>{activePairGroup.title}</h2>
                  <p className="help-copy">{activePairGroup.difference}</p>
                </div>
                <div className="ipa-pair-actions">
                  {pairSoundA && (
                    <button
                      type="button"
                      className="button secondary small"
                      onClick={() => jumpToPhonemeFromOtherTab(pairSoundA.id)}
                    >
                      Khẩu hình /{pairSoundA.symbol}/
                    </button>
                  )}
                  {pairSoundB && (
                    <button
                      type="button"
                      className="button secondary small"
                      onClick={() => jumpToPhonemeFromOtherTab(pairSoundB.id)}
                    >
                      Khẩu hình /{pairSoundB.symbol}/
                    </button>
                  )}
                </div>
              </div>

              <div className="ipa-vi-tip" style={{ marginTop: 14 }}>
                <h3>Điểm khác biệt cốt lõi</h3>
                <p>{activePairGroup.viTip}</p>
              </div>

              <div className="ipa-pair-rows">
                {activePairGroup.pairs.map((pair) => (
                  <div
                    key={`${pair.a.word}-${pair.b.word}`}
                    className="ipa-pair-row"
                  >
                    <button
                      type="button"
                      className="ipa-pair-word"
                      onClick={() => speakText(pair.a.word)}
                    >
                      <span className="ipa-pair-word-top">
                        <strong lang="en">{pair.a.word}</strong>
                        <Volume2 size={14} />
                      </span>
                      <span className="ipa-example-ipa" lang="en">
                        {pair.a.ipa}
                      </span>
                      <span className="ipa-example-vi">{pair.a.meaning}</span>
                    </button>

                    <button
                      type="button"
                      className="ipa-pair-vs"
                      aria-label={`Nghe liên tiếp ${pair.a.word} và ${pair.b.word}`}
                      onClick={() => speakMinimalPair(pair.a.word, pair.b.word)}
                    >
                      <ArrowLeftRight size={14} />
                      <span>Nghe cặp</span>
                    </button>

                    <button
                      type="button"
                      className="ipa-pair-word"
                      onClick={() => speakText(pair.b.word)}
                    >
                      <span className="ipa-pair-word-top">
                        <strong lang="en">{pair.b.word}</strong>
                        <Volume2 size={14} />
                      </span>
                      <span className="ipa-example-ipa" lang="en">
                        {pair.b.ipa}
                      </span>
                      <span className="ipa-example-vi">{pair.b.meaning}</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Interactive listening discrimination quiz */}
            <aside
              className="panel ipa-quiz-card"
              aria-label="Bài tập nghe phân biệt cặp âm"
            >
              <div className="ipa-group-head">
                <h2>Thử tai: Nghe &amp; phân biệt</h2>
                <div className="ipa-quiz-head-right">
                  {quiz && quiz.totalCount > 0 && (
                    <>
                      <span className="pill">
                        Đúng {quiz.correctCount}/{quiz.totalCount}
                      </span>
                      <button
                        type="button"
                        className="ipa-mini-reset"
                        onClick={() => setQuiz(null)}
                      >
                        Đặt lại
                      </button>
                    </>
                  )}
                </div>
              </div>
              <p className="help-copy">
                Mây sẽ chọn ngẫu nhiên 1 trong 2 từ của cặp âm này. Gùa nghe kỹ
                độ dài, hơi gió và độ rung rồi chọn từ vừa nghe nhé.
              </p>

              <div className="ipa-quiz-speed-row">
                <span>Tốc độ đọc:</span>
                <div
                  className="ipa-speed-group"
                  role="group"
                  aria-label="Tốc độ đọc bài nghe cặp âm"
                >
                  {([0.5, 0.75, 1] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={`ipa-speed-btn ${speed === value ? "active" : ""}`}
                      aria-pressed={speed === value}
                      onClick={() => setSpeed(value)}
                    >
                      {value}x
                    </button>
                  ))}
                </div>
              </div>

              {!quiz || !currentQuizPair || !currentQuizTarget ? (
                <div className="ipa-quiz-start">
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => startQuizQuestion(activePairGroup, null)}
                  >
                    <Ear size={16} />
                    Bắt đầu nghe thử cặp này
                  </button>
                </div>
              ) : (
                <div className="ipa-quiz-body">
                  <div className="ipa-quiz-controls">
                    <button
                      type="button"
                      className="button secondary small"
                      onClick={() => speakText(currentQuizTarget.word, speed)}
                    >
                      <Volume2 size={15} />
                      Nghe lại ({speed}x)
                    </button>
                    <button
                      type="button"
                      className="button secondary small"
                      onClick={() => speakText(currentQuizTarget.word, 0.55)}
                    >
                      <RotateCcw size={14} />
                      Nghe chậm
                    </button>
                  </div>

                  <div className="ipa-quiz-choices">
                    {(["a", "b"] as const).map((side) => {
                      const item =
                        side === "a" ? currentQuizPair.a : currentQuizPair.b;
                      const chosen = quiz.picked === side;
                      const rightAnswer =
                        quiz.picked !== null && quiz.target === side;
                      const wrongPick = chosen && quiz.target !== side;
                      return (
                        <button
                          key={side}
                          type="button"
                          disabled={quiz.picked !== null}
                          className={`ipa-quiz-option ${
                            rightAnswer
                              ? "is-correct"
                              : wrongPick
                                ? "is-wrong"
                                : ""
                          }`}
                          onClick={() => answerQuiz(side)}
                        >
                          <strong lang="en">{item.word}</strong>
                          <span className="ipa-example-ipa" lang="en">
                            {item.ipa}
                          </span>
                          <span className="ipa-example-vi">{item.meaning}</span>
                        </button>
                      );
                    })}
                  </div>

                  {quiz.picked !== null && (
                    <div
                      className={`ipa-quiz-feedback ${
                        currentQuizCorrect ? "is-correct" : "is-wrong"
                      }`}
                      role="status"
                    >
                      {currentQuizCorrect ? (
                        <CheckCircle2 size={18} />
                      ) : (
                        <XCircle size={18} />
                      )}
                      <div>
                        <strong>
                          {currentQuizCorrect
                            ? `Chính xác! Đó là “${currentQuizTarget.word}” (${currentQuizTarget.ipa}).`
                            : `Chưa đúng lắm — từ vừa đọc là “${currentQuizTarget.word}” (${currentQuizTarget.ipa} · ${currentQuizTarget.meaning}).`}
                        </strong>
                        <p>
                          Bấm nghe so sánh cả hai từ liên tiếp để tai ghi nhớ rõ
                          sự khác biệt nhé.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="ipa-quiz-next">
                    {quiz.picked !== null && (
                      <button
                        type="button"
                        className="button secondary small"
                        onClick={() =>
                          speakMinimalPair(
                            currentQuizPair.a.word,
                            currentQuizPair.b.word,
                          )
                        }
                      >
                        <ArrowLeftRight size={14} />
                        Nghe so sánh cả 2 từ
                      </button>
                    )}
                    <button
                      type="button"
                      className="button primary small"
                      onClick={() => startQuizQuestion(activePairGroup, quiz)}
                    >
                      Câu tiếp theo
                    </button>
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* ─────────────────── TAB 3: SENTENCE IPA TRANSCRIBER ─────────────────── */}
      {tab === "transcribe" && (
        <div
          id="ipa-panel-transcribe"
          role="tabpanel"
          aria-labelledby="ipa-tab-transcribe"
          className="stack"
        >
          <section className="panel">
            <div className="ipa-group-head">
              <h2>Tra phiên âm IPA từng từ cho câu nói VSTEP</h2>
              <span>
                Tự chia đúng đuôi -s/-ed &amp; từ bất quy tắc · bấm từng âm để
                mở khẩu hình
              </span>
            </div>

            <div
              className="ipa-drill-presets"
              aria-label="Câu mẫu luyện nói VSTEP"
            >
              {PRONUNCIATION_DRILLS.map((drill) => (
                <button
                  key={drill.id}
                  type="button"
                  className={`ipa-mini-pill ${sentence === drill.sentence ? "active" : ""}`}
                  onClick={() => {
                    setSentence(drill.sentence);
                    void runTranscribe(drill.sentence);
                  }}
                >
                  {drill.topic}
                </button>
              ))}
            </div>

            <form
              className="ipa-transcribe-form"
              onSubmit={(event) => {
                event.preventDefault();
                void runTranscribe(sentence);
              }}
            >
              <label htmlFor="ipa-sentence-input" className="ipa-field-label">
                Nhập câu hoặc đoạn tiếng Anh Gùa chuẩn bị tập nói (tối đa 40
                từ):
              </label>
              <textarea
                id="ipa-sentence-input"
                className="ipa-textarea"
                rows={3}
                lang="en"
                value={sentence}
                onChange={(event) => setSentence(event.target.value)}
                placeholder="Ví dụ: I think I usually wake up early to walk to work..."
              />
              <div className="ipa-transcribe-actions">
                <button
                  type="submit"
                  className="button primary small"
                  disabled={lookupBusy || !sentence.trim()}
                >
                  <BookOpen size={15} />
                  {lookupBusy ? "Đang tra phiên âm…" : "Phân tích phiên âm IPA"}
                </button>
                <button
                  type="button"
                  className="button secondary small"
                  disabled={!sentence.trim()}
                  onClick={() => speakText(sentence.trim(), 0.75)}
                >
                  <Volume2 size={15} />
                  Đọc chậm 0.75x
                </button>
                <button
                  type="button"
                  className="button secondary small"
                  disabled={!sentence.trim()}
                  onClick={() => speakText(sentence.trim(), 1)}
                >
                  <Play size={14} />
                  Đọc tự nhiên 1x
                </button>
                <button
                  type="button"
                  className="button secondary small"
                  onClick={stopAllSpeech}
                >
                  <Square size={13} />
                  Dừng
                </button>
              </div>
            </form>

            {matchedDrill && (
              <p className="ipa-drill-note">
                <strong>Gợi ý luyện câu này:</strong> {matchedDrill.note}
              </p>
            )}
          </section>

          {tokens.length > 0 && (
            <section className="panel">
              <div className="ipa-group-head">
                <h2>Phiên âm từng từ ({tokens.length} từ)</h2>
                <span>
                  Bấm vào từ để nghe · bấm ký hiệu màu hồng đậm để xem ngay khẩu
                  hình âm hay sai
                </span>
              </div>

              {sentenceIpaLine && (
                <div className="ipa-sentence-strip">
                  <div className="ipa-sentence-strip-text">
                    <span className="ipa-sentence-strip-label">
                      Phiên âm cả câu:
                    </span>
                    <code className="ipa-sentence-code" lang="en">
                      {sentenceIpaLine}
                    </code>
                  </div>
                  <button
                    type="button"
                    className="button secondary small"
                    onClick={copySentenceIpa}
                  >
                    {copiedIpa ? <Check size={14} /> : <Copy size={14} />}
                    {copiedIpa ? "Đã chép IPA" : "Sao chép IPA"}
                  </button>
                </div>
              )}

              {sentenceTrickyPhonemes.length > 0 && (
                <div className="ipa-tricky-summary">
                  <span>
                    Âm hay sai trong câu này ({sentenceTrickyPhonemes.length}):
                  </span>
                  <div className="ipa-tricky-summary-list">
                    {sentenceTrickyPhonemes.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="ipa-phoneme-jump is-tricky"
                        title={`Xem khẩu hình âm /${item.symbol}/ (${item.anchor.word})`}
                        onClick={() => jumpToPhonemeFromOtherTab(item.id)}
                      >
                        /{item.symbol}/ · {item.anchor.word}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="ipa-token-grid">
                {tokens.map((tok, index) => {
                  const uniquePhonemes: IpaPhoneme[] = [];
                  for (const item of tok.phonemes) {
                    if (!uniquePhonemes.some((p) => p.id === item.id)) {
                      uniquePhonemes.push(item);
                    }
                  }
                  return (
                    <div key={`${tok.raw}-${index}`} className="ipa-token-card">
                      <button
                        type="button"
                        className="ipa-token-word"
                        onClick={() => speakText(tok.clean || tok.raw)}
                      >
                        <strong lang="en">{tok.clean || tok.raw}</strong>
                        <Volume2 size={13} />
                      </button>
                      <div className="ipa-token-ipa" lang="en">
                        {tok.ipa || "—"}
                      </div>
                      {tok.endingHint && (
                        <span className="ipa-ending-pill">
                          {tok.endingHint}
                        </span>
                      )}
                      {tok.meaning && (
                        <div className="ipa-token-meaning">{tok.meaning}</div>
                      )}
                      {uniquePhonemes.length > 0 && (
                        <div
                          className="ipa-token-phonemes"
                          aria-label={`Các âm IPA trong từ ${tok.raw}`}
                        >
                          {uniquePhonemes.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              className={`ipa-phoneme-jump ${
                                item.trickyForVi ? "is-tricky" : ""
                              }`}
                              title={`Xem khẩu hình âm /${item.symbol}/ (${item.anchor.word})`}
                              onClick={() => jumpToPhonemeFromOtherTab(item.id)}
                            >
                              {item.symbol}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
