"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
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
  Eye,
  Hand,
  Lightbulb,
  Maximize2,
  Mic,
  Minimize2,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  Wind,
  X,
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
import {
  EMPTY_IPA_COACH_MEMORY,
  VSTEP_MISPRONOUNCED_WORDS,
  buildSessionCoachReport,
  computeRoadmapProgress,
  confidenceMessageForMastered,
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
  QUICK_DIAGNOSTIC_ITEMS,
  readIpaCoachMemory,
  summarizeQuickDiagnostic,
  VSTEP_ENDING_RULES,
  writeIpaCoachMemory,
  type EndingQuizItem,
  type HandCheckKind,
  type IpaCoachMemory,
  type SentenceSpeechReview,
  type SessionPracticeEvent,
  type TrapWordKind,
  type VoiceCheckOutcome,
  type VstepTrapWord,
} from "@/lib/ipa-coach";
import { analyzeRecordedBlob, type AcousticReview } from "@/lib/ipa-audio";
import {
  GradeRequestError,
  getAiSettings,
  getServerAiSettings,
  requestIpaAiCoach,
  saveAiSettings,
  subscribeAiSettings,
} from "@/lib/grading/client";
import type { IpaAiCoachReview } from "@/lib/grading/ipa-coach-ai";
import { MIN_PASSCODE_LENGTH } from "@/lib/grading/config";
import { vocabulary, type Vocabulary } from "@/lib/content";
import { lookupSelection } from "@/lib/dictionary";
import { SPEECH_BITS_PER_SECOND } from "@/lib/recordings";
import { useAvailable } from "./grade-parts";
import { useStudy } from "./study-provider";
import { IpaMouthSvg } from "./ipa-mouth-svg";

type StudioTab = "chart" | "pairs" | "transcribe";
type ChartFilter = "all" | "tricky" | "remaining";

interface SpeechRecognitionAltLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  length: number;
  [index: number]: SpeechRecognitionAltLike;
}
interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}
interface SpeechRecognitionErrorEventLike {
  error?: string;
}
interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechRecognitionCtorLike = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtorLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtorLike;
    webkitSpeechRecognition?: SpeechRecognitionCtorLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const emptySubscribe = () => () => {};

function HandCheckIcon({ kind }: { kind: HandCheckKind }) {
  if (kind === "mirror") return <Eye size={15} aria-hidden="true" />;
  if (kind === "palm") return <Hand size={15} aria-hidden="true" />;
  if (kind === "nose") return <Wind size={15} aria-hidden="true" />;
  return <Activity size={15} aria-hidden="true" />;
}

function renderHighlightedSentence(
  text: string,
  focusWords: readonly string[],
) {
  const focusSet = new Set(focusWords.map((w) => w.toLowerCase()));
  return text.split(/(\s+)/).map((part, idx) => {
    const clean = part.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, "").toLowerCase();
    if (clean && focusSet.has(clean)) {
      return (
        <mark key={idx} className="ipa-sentence-focus">
          {part}
        </mark>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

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

function VoiceFeedbackCard({
  outcome,
  compact = false,
  children,
}: {
  outcome: VoiceCheckOutcome;
  compact?: boolean;
  children?: React.ReactNode;
}) {
  const showWordDiff =
    outcome.status !== "matched" &&
    Boolean(outcome.targetWord) &&
    Boolean(outcome.heard) &&
    (outcome.targetWord?.split(" ").length ?? 0) <= 2 &&
    outcome.heard.split(" ").length <= 3;

  return (
    <div
      className={`ipa-voice-feedback is-${outcome.status} ${compact ? "ipa-trap-feedback" : ""}`}
      role="status"
    >
      {outcome.status === "matched" ? (
        <CheckCircle2 size={compact ? 15 : 17} aria-hidden="true" />
      ) : (
        <Lightbulb size={compact ? 15 : 17} aria-hidden="true" />
      )}
      <div className="ipa-voice-feedback-body">
        <div className="ipa-fb-head">
          <strong>{outcome.headline}</strong>
          {outcome.diagnosisTag && (
            <span className={`ipa-fb-tag is-${outcome.status}`}>
              {outcome.diagnosisTag}
            </span>
          )}
        </div>
        {showWordDiff && (
          <div className="ipa-fb-diff">
            <span>
              Mục tiêu: <strong lang="en">{outcome.targetWord}</strong>
            </span>
            <span aria-hidden="true">→</span>
            <span>
              Mây nghe ra: <strong lang="en">{outcome.heard}</strong>
            </span>
          </div>
        )}
        {outcome.praise && (
          <p className="ipa-fb-line">
            <strong className="ipa-fb-label">Làm tốt:</strong> {outcome.praise}
          </p>
        )}
        <p className="ipa-fb-line">
          <strong className="ipa-fb-label">
            {outcome.status === "matched" ? "Bước tiếp:" : "Chỉnh nhẹ:"}
          </strong>{" "}
          {outcome.mouthStep ?? outcome.guidance}
        </p>
        {children}
      </div>
    </div>
  );
}

function AcousticReviewStrip({ review }: { review: AcousticReview }) {
  return (
    <div
      className={`ipa-acoustic-strip is-${review.clarity}`}
      role="status"
      aria-label="Nhận xét âm lượng và nhịp nói từ bản tự thu"
    >
      <div className="ipa-acoustic-head">
        <span className="ipa-acoustic-badge">{review.clarityLabel}</span>
        <span className="ipa-acoustic-metric">
          {review.wordsPerSec !== undefined
            ? `~${review.wordsPerSec} từ/giây · ${review.activeSpeechSec}s nói`
            : `${review.activeSpeechSec}s nói`}
        </span>
      </div>
      <p className="ipa-fb-line">
        <strong className="ipa-fb-label">Ghi nhận:</strong> {review.praise}
      </p>
      <p className="ipa-fb-line">
        <strong className="ipa-fb-label">Gợi ý:</strong> {review.tip}
      </p>
    </div>
  );
}

function AiCoachReviewBox({ review }: { review: IpaAiCoachReview }) {
  const verdictLabel =
    review.status === "silent"
      ? "Chưa nghe rõ tiếng"
      : review.verdict === "chuan"
        ? "Rõ chuẩn VSTEP"
        : review.verdict === "gan-chuan"
          ? "Gần chuẩn · chỉnh nhẹ 1 điểm"
          : "Cần chỉnh khẩu hình";
  const toneClass =
    review.status === "silent"
      ? "is-retry"
      : review.verdict === "chuan"
        ? "is-matched"
        : review.verdict === "gan-chuan"
          ? "is-trap"
          : "is-retry";

  return (
    <div
      className={`ipa-ai-review ${toneClass}`}
      role="status"
      aria-label="Nhận xét chi tiết từ AI Mây nghe giọng thật"
    >
      <div className="ipa-ai-review-head">
        <span className="ipa-ai-kicker">
          <Sparkles size={13} aria-hidden="true" />
          Nhận xét từ AI Mây (nghe giọng thật)
        </span>
        <span className="ipa-ai-score-pill">
          {verdictLabel} · {review.clarityScore}/10
        </span>
      </div>
      {review.heardAs && (
        <p className="ipa-fb-line">
          <strong className="ipa-fb-label">AI nghe thấy:</strong>{" "}
          <span lang="en">{review.heardAs}</span>
        </p>
      )}
      <p className="ipa-fb-line">
        <strong className="ipa-fb-label">Làm tốt:</strong> {review.praise}
      </p>
      {review.issues.length > 0 && (
        <ul className="ipa-ai-issues">
          {review.issues.map((issue, idx) => (
            <li key={`${issue.sound}-${idx}`}>
              <span className="ipa-ai-sound-tag" lang="en">
                {issue.sound}
              </span>{" "}
              <strong>{issue.detail}</strong> — {issue.fix}
            </li>
          ))}
        </ul>
      )}
      <p className="ipa-fb-line">
        <strong className="ipa-fb-label">Thử ngay 10 giây:</strong>{" "}
        {review.nextStep}
      </p>
    </div>
  );
}

export function IpaStudio() {
  const { state, update } = useStudy();
  const [tab, setTab] = useState<StudioTab>("chart");
  const [selectedId, setSelectedId] = useState<string>("th-voiceless");
  const [chartFilter, setChartFilter] = useState<ChartFilter>("all");
  const [activeStageId, setActiveStageId] = useState<string | null>(null);
  const [warmupIds, setWarmupIds] = useState<string[] | null>(null);
  const [warmupIndex, setWarmupIndex] = useState(0);
  const [warmupDone, setWarmupDone] = useState(false);
  const [warmupSteps, setWarmupSteps] = useState({
    listen: false,
    speak: false,
    sentence: false,
  });
  const [returnToTranscribe, setReturnToTranscribe] = useState(false);
  const [endingTab, setEndingTab] = useState<"s-es" | "ed">("s-es");
  const recentWarmupIdsRef = useRef<string[]>([]);
  const [legacyMastered, setLegacyMastered] = useState<string[]>([]);
  const masteredIds = useMemo(() => {
    const fromState = state.ipaMastered ?? [];
    if (legacyMastered.length === 0) return fromState;
    return [...new Set([...fromState, ...legacyMastered])];
  }, [legacyMastered, state.ipaMastered]);
  const [speed, setSpeed] = useState<SpeedValue>(0.75);
  const [playingAnim, setPlayingAnim] = useState(false);
  const [animProgress, setAnimProgress] = useState(0.54);
  const [voiceWarning, setVoiceWarning] = useState("");
  const [activeSpokenWord, setActiveSpokenWord] = useState("");

  // Real-time browser SpeechRecognition voice checker (en-GB, zero backend cost)
  const speechCheckSupported = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getSpeechRecognitionCtor()),
    () => false,
  );
  const [voiceListeningMode, setVoiceListeningMode] = useState<
    | "word"
    | "sentence"
    | "pair-a"
    | "pair-b"
    | "custom-sentence"
    | "trap-word"
    | null
  >(null);
  const [voiceTargetWord, setVoiceTargetWord] = useState<string>("");
  const [voiceOutcome, setVoiceOutcome] = useState<{
    mode: "word" | "sentence";
    result: VoiceCheckOutcome;
  } | null>(null);
  const [voiceCheckError, setVoiceCheckError] = useState("");
  const [wordMissStreak, setWordMissStreak] = useState(0);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  // Persistent personal coach memory (diagnostic weak sounds, passed minimal pairs, practiced trap words)
  const [coachMemory, setCoachMemory] = useState<IpaCoachMemory>(
    EMPTY_IPA_COACH_MEMORY,
  );
  const updateCoachMemory = useCallback(
    (updater: (prev: IpaCoachMemory) => IpaCoachMemory) => {
      setCoachMemory((prev) => {
        const next = updater(prev);
        writeIpaCoachMemory(next);
        return next;
      });
    },
    [],
  );

  // Focus Mode on Tab 1: calm single-sound studio hiding the 44-tile chart
  const [focusMode, setFocusMode] = useState(false);

  // 60-second zero-pressure ear diagnostic (no mic needed)
  const [diagOpen, setDiagOpen] = useState(false);
  const [diagStep, setDiagStep] = useState(0);
  const [diagPicked, setDiagPicked] = useState<"a" | "b" | null>(null);
  const [diagResults, setDiagResults] = useState<boolean[]>([]);

  // Hands-free Listen -> Pause -> Repeat echo drill across the 4 sample words
  const [echoState, setEchoState] = useState<{
    index: number;
    phase: "listen" | "repeat";
    word: string;
  } | null>(null);
  const [echoCompleted, setEchoCompleted] = useState(false);
  const echoSeqRef = useRef(0);
  const echoTimerRef = useRef<number | null>(null);

  // Wrong-vs-right acoustic contrast playback cue & persistent tip callout for active sound
  const [contrastPhase, setContrastPhase] = useState<"wrong" | "right" | null>(
    null,
  );
  const [contrastTipForId, setContrastTipForId] = useState<string | null>(null);
  const contrastTimerRef = useRef<number | null>(null);

  // A/B self-compare (native TTS -> 350ms pause -> learner recording) on Tab 1 & Tab 3
  const [abComparePhase, setAbComparePhase] = useState<
    "native" | "user" | null
  >(null);
  const [tab3AbPhase, setTab3AbPhase] = useState<"native" | "user" | null>(
    null,
  );
  const micAudioRef = useRef<HTMLAudioElement>(null);
  const tab3MicAudioRef = useRef<HTMLAudioElement>(null);
  const abTimerRef = useRef<number | null>(null);
  const shadowCardRef = useRef<HTMLDivElement>(null);

  // Tab 2: 30-second -s/-es & -ed reflex mini-quiz
  const [endingQuiz, setEndingQuiz] = useState<{
    kind: "s-es" | "ed";
    items: EndingQuizItem[];
    index: number;
    picked: string | null;
    correctCount: number;
    roundOffset: number;
  } | null>(null);

  // Tab 3 sequential word-by-word slow stepper, priority chip toggle, and 20 VSTEP trap words
  const wordStepSeqRef = useRef(0);
  const wordStepTimerRef = useRef<number | null>(null);
  const [wordStepping, setWordStepping] = useState(false);
  const [showAllTrickyChips, setShowAllTrickyChips] = useState(false);
  const [trapFilter, setTrapFilter] = useState<"all" | TrapWordKind>("all");
  const [showAllTraps, setShowAllTraps] = useState(false);
  const [trapListeningWord, setTrapListeningWord] = useState<string | null>(
    null,
  );
  const [trapOutcome, setTrapOutcome] = useState<{
    word: string;
    result: VoiceCheckOutcome;
  } | null>(null);
  const [trapVoiceError, setTrapVoiceError] = useState("");

  // Tab 2: minimal-pair speak-check state
  const [pairSpeakIndex, setPairSpeakIndex] = useState(0);
  const [pairVoiceOutcome, setPairVoiceOutcome] =
    useState<VoiceCheckOutcome | null>(null);
  const [pairVoiceError, setPairVoiceError] = useState("");

  // Tab 3: live word-follow & custom-sentence speak-check state
  const [readingTokenIndex, setReadingTokenIndex] = useState<number | null>(
    null,
  );
  const [customSentenceReview, setCustomSentenceReview] =
    useState<SentenceSpeechReview | null>(null);
  const [customVoiceError, setCustomVoiceError] = useState("");

  // Ephemeral mic self-check state + real-time volume meter + instant acoustic & optional Gemini audio coach
  const [micRecording, setMicRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micUrl, setMicUrl] = useState("");
  const [micOwnerTab, setMicOwnerTab] = useState<"chart" | "transcribe" | null>(
    null,
  );
  const [micError, setMicError] = useState("");
  const [acousticReview, setAcousticReview] = useState<AcousticReview | null>(
    null,
  );
  const [aiReview, setAiReview] = useState<IpaAiCoachReview | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiAskPasscode, setAiAskPasscode] = useState(false);
  const [aiPasscodeDraft, setAiPasscodeDraft] = useState("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const micUrlRef = useRef("");
  const micBlobRef = useRef<Blob | null>(null);
  const micMeterCtxRef = useRef<AudioContext | null>(null);
  const micMeterRafRef = useRef<number | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);

  const aiAvailable = useAvailable();
  const aiSettings = useSyncExternalStore(
    subscribeAiSettings,
    getAiSettings,
    getServerAiSettings,
  );

  // Session-wide practice log for personalized end-of-session teacher commentary
  const [sessionEvents, setSessionEvents] = useState<SessionPracticeEvent[]>(
    [],
  );
  const recordPracticeEvent = useCallback((event: SessionPracticeEvent) => {
    setSessionEvents((prev) => [...prev.slice(-29), event]);
  }, []);
  const sessionReport = useMemo(
    () => buildSessionCoachReport(sessionEvents),
    [sessionEvents],
  );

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
  const passedPairSet = useMemo(
    () => new Set(coachMemory.passedPairIds),
    [coachMemory.passedPairIds],
  );
  const practicedTrapSet = useMemo(
    () => new Set(coachMemory.practicedTrapWords),
    [coachMemory.practicedTrapWords],
  );
  const remainingFocusIds = useMemo(
    () => coachMemory.focusIds.filter((id) => !masteredSet.has(id)),
    [coachMemory.focusIds, masteredSet],
  );
  const filteredTrapWords = useMemo(
    () =>
      trapFilter === "all"
        ? VSTEP_MISPRONOUNCED_WORDS
        : VSTEP_MISPRONOUNCED_WORDS.filter((item) => item.kind === trapFilter),
    [trapFilter],
  );
  const visibleTrapWords = useMemo(
    () =>
      trapFilter === "all" && !showAllTraps
        ? filteredTrapWords.slice(0, 6)
        : filteredTrapWords,
    [filteredTrapWords, showAllTraps, trapFilter],
  );

  const phoneme = useMemo(
    () => findIpaById(selectedId) ?? IPA_PHONEMES[0],
    [selectedId],
  );
  const coach = useMemo(() => getPhonemeCoach(phoneme), [phoneme]);
  const wrongVsRight = useMemo(
    () => getWrongVsRightContrast(phoneme),
    [phoneme],
  );
  const soundFeel = useMemo(() => plainSoundFeel(phoneme), [phoneme]);
  const diagFinished = diagOpen && diagStep >= QUICK_DIAGNOSTIC_ITEMS.length;
  const diagSummary = useMemo(
    () => (diagFinished ? summarizeQuickDiagnostic(diagResults) : null),
    [diagFinished, diagResults],
  );
  const roadmapProgress = useMemo(
    () => computeRoadmapProgress(masteredIds),
    [masteredIds],
  );
  const activeStage = useMemo(
    () =>
      activeStageId
        ? (roadmapProgress.find((s) => s.stage.id === activeStageId)?.stage ??
          null)
        : null,
    [activeStageId, roadmapProgress],
  );
  const activePracticeWord =
    voiceTargetWord &&
    phoneme.examples.some((ex) => ex.word === voiceTargetWord)
      ? voiceTargetWord
      : phoneme.anchor.word;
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
  const activeEnding = useMemo(
    () =>
      VSTEP_ENDING_RULES.find((item) => item.id === endingTab) ??
      VSTEP_ENDING_RULES[0],
    [endingTab],
  );
  const activeEndingQuizItem = endingQuiz
    ? (endingQuiz.items[endingQuiz.index] ?? null)
    : null;
  const activeEndingQuizChoices =
    endingQuiz?.kind === "ed"
      ? (["/t/", "/ɪd/", "/d/"] as const)
      : (["/s/", "/ɪz/", "/z/"] as const);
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
    return out.sort(
      (a, b) => Number(masteredSet.has(a.id)) - Number(masteredSet.has(b.id)),
    );
  }, [masteredSet, tokens]);

  const stopAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setPlayingAnim(false);
  }, []);

  const stopVoiceCheck = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort on already-ended recognition session.
      }
      recognitionRef.current = null;
    }
    setVoiceListeningMode(null);
    setTrapListeningWord(null);
  }, []);

  const stopEchoDrill = useCallback(() => {
    echoSeqRef.current += 1;
    if (echoTimerRef.current !== null) {
      window.clearTimeout(echoTimerRef.current);
      echoTimerRef.current = null;
    }
    setEchoState(null);
  }, []);

  const stopContrastAndCompare = useCallback(() => {
    if (contrastTimerRef.current !== null) {
      window.clearTimeout(contrastTimerRef.current);
      contrastTimerRef.current = null;
    }
    if (abTimerRef.current !== null) {
      window.clearTimeout(abTimerRef.current);
      abTimerRef.current = null;
    }
    setContrastPhase(null);
    setAbComparePhase(null);
    setTab3AbPhase(null);
    if (micAudioRef.current && !micAudioRef.current.paused) {
      micAudioRef.current.pause();
      micAudioRef.current.currentTime = 0;
    }
    if (tab3MicAudioRef.current && !tab3MicAudioRef.current.paused) {
      tab3MicAudioRef.current.pause();
      tab3MicAudioRef.current.currentTime = 0;
    }
  }, []);

  const stopWordStep = useCallback(() => {
    wordStepSeqRef.current += 1;
    if (wordStepTimerRef.current !== null) {
      window.clearTimeout(wordStepTimerRef.current);
      wordStepTimerRef.current = null;
    }
    setWordStepping(false);
    setReadingTokenIndex(null);
  }, []);

  const stopMicMeter = useCallback(() => {
    if (micMeterRafRef.current !== null) {
      window.cancelAnimationFrame(micMeterRafRef.current);
      micMeterRafRef.current = null;
    }
    if (micMeterCtxRef.current) {
      void micMeterCtxRef.current.close().catch(() => {});
      micMeterCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const clearRecordingOnly = useCallback(() => {
    stopMicMeter();
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    setAiBusy(false);
    setAiReview(null);
    setAiError("");
    setAiAskPasscode(false);
    setAcousticReview(null);
    micBlobRef.current = null;
    const activeRecorder = mediaRecorderRef.current;
    if (activeRecorder) {
      activeRecorder.ondataavailable = null;
      activeRecorder.onstop = null;
      activeRecorder.onerror = null;
      if (activeRecorder.state === "recording") {
        try {
          activeRecorder.stop();
        } catch {
          // Ignore stop on already-inactive recorder.
        }
      }
      mediaRecorderRef.current = null;
    }
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
    if (micUrlRef.current) {
      URL.revokeObjectURL(micUrlRef.current);
      micUrlRef.current = "";
    }
    setMicRecording(false);
    setMicUrl("");
    setMicOwnerTab(null);
    setMicError("");
  }, [stopMicMeter]);

  const clearMic = useCallback(() => {
    stopVoiceCheck();
    stopEchoDrill();
    stopContrastAndCompare();
    clearRecordingOnly();
    setVoiceOutcome(null);
    setVoiceCheckError("");
    setWordMissStreak(0);
    setEchoCompleted(false);
  }, [
    clearRecordingOnly,
    stopContrastAndCompare,
    stopEchoDrill,
    stopVoiceCheck,
  ]);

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
      setWarmupSteps((prev) =>
        prev.listen ? prev : { ...prev, listen: true },
      );
    },
    [runMouthAnimation, speakText, speed],
  );

  const selectPhoneme = useCallback(
    (next: IpaPhoneme, autoPlay = true, scrollOnMobile = false) => {
      setSelectedId(next.id);
      setVoiceTargetWord(next.anchor.word);
      setWarmupSteps({ listen: autoPlay, speak: false, sentence: false });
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

  const playWrongVsRight = () => {
    if (!wrongVsRight) return;
    stopEchoDrill();
    stopContrastAndCompare();
    stopVoiceCheck();
    setContrastTipForId(phoneme.id);
    setContrastPhase("wrong");
    speakText(wrongVsRight.wrongWord, speed, () => {
      contrastTimerRef.current = window.setTimeout(() => {
        setContrastPhase("right");
        runMouthAnimation(speed);
        speakText(wrongVsRight.rightWord, speed, () => {
          setContrastPhase(null);
        });
      }, 480);
    });
  };

  const toggleEchoDrill = () => {
    if (echoState) {
      stopEchoDrill();
      stopAllSpeech();
      stopAnimation();
      return;
    }
    stopContrastAndCompare();
    stopVoiceCheck();
    setEchoCompleted(false);
    const seq = ++echoSeqRef.current;
    const words = phoneme.examples.map((ex) => ex.word);
    const drillRate = Math.min(speed, 0.85);

    const runIndex = (idx: number) => {
      if (seq !== echoSeqRef.current) return;
      if (idx >= words.length) {
        setEchoState(null);
        setEchoCompleted(true);
        setWarmupSteps((prev) => ({ ...prev, speak: true }));
        return;
      }
      const w = words[idx];
      setVoiceTargetWord(w);
      setEchoState({ index: idx, phase: "listen", word: w });
      runMouthAnimation(drillRate);
      speakText(w, drillRate, () => {
        if (seq !== echoSeqRef.current) return;
        setEchoState({ index: idx, phase: "repeat", word: w });
        echoTimerRef.current = window.setTimeout(() => {
          runIndex(idx + 1);
        }, 2100);
      });
    };
    runIndex(0);
  };

  const playAbCompare = () => {
    if (!micUrl) return;
    if (abComparePhase) {
      stopContrastAndCompare();
      stopAllSpeech();
      return;
    }
    stopEchoDrill();
    stopVoiceCheck();
    stopContrastAndCompare();
    setAbComparePhase("native");
    runMouthAnimation(speed);
    speakText(activePracticeWord, speed, () => {
      abTimerRef.current = window.setTimeout(() => {
        const audio = micAudioRef.current;
        if (!audio) {
          setAbComparePhase(null);
          return;
        }
        setAbComparePhase("user");
        audio.currentTime = 0;
        void audio.play().catch(() => {
          setAbComparePhase(null);
        });
      }, 360);
    });
  };

  const playTab3AbCompare = () => {
    if (!micUrl || !sentence.trim()) return;
    if (tab3AbPhase) {
      stopContrastAndCompare();
      stopAllSpeech();
      return;
    }
    stopVoiceCheck();
    stopWordStep();
    stopContrastAndCompare();
    setTab3AbPhase("native");
    speakText(sentence.trim(), 0.75, () => {
      abTimerRef.current = window.setTimeout(() => {
        const audio = tab3MicAudioRef.current;
        if (!audio) {
          setTab3AbPhase(null);
          return;
        }
        setTab3AbPhase("user");
        audio.currentTime = 0;
        void audio.play().catch(() => {
          setTab3AbPhase(null);
        });
      }, 360);
    });
  };

  const openEndingQuiz = (kind: "s-es" | "ed", nextOffset = 0) => {
    stopVoiceCheck();
    setEndingQuiz({
      kind,
      items: pickEndingQuizRound(kind, nextOffset),
      index: 0,
      picked: null,
      correctCount: 0,
      roundOffset: nextOffset,
    });
  };

  const answerEndingQuiz = (choice: string) => {
    if (!endingQuiz || endingQuiz.picked !== null) return;
    const current = endingQuiz.items[endingQuiz.index];
    if (!current) return;
    const isRight = choice === current.answer;
    setEndingQuiz({
      ...endingQuiz,
      picked: choice,
      correctCount: endingQuiz.correctCount + (isRight ? 1 : 0),
    });
    recordPracticeEvent({
      label: `Đuôi ${current.word}`,
      ok: isRight,
      errorKind: isRight ? "exact" : "final-drop",
    });
    speakText(current.word, 0.75);
  };

  const toggleTrapWordPracticed = (word: string) => {
    updateCoachMemory((prev) => ({
      ...prev,
      practicedTrapWords: prev.practicedTrapWords.includes(word)
        ? prev.practicedTrapWords.filter((w) => w !== word)
        : [...prev.practicedTrapWords, word],
    }));
  };

  const startTrapWordVoiceCheck = (item: VstepTrapWord) => {
    if (voiceListeningMode === "trap-word" && trapListeningWord === item.word) {
      stopVoiceCheck();
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setTrapVoiceError(
        "Trình duyệt này chưa có nhận diện giọng nói — Gùa bấm nghe mẫu rồi đọc theo nhé.",
      );
      return;
    }
    stopVoiceCheck();
    stopWordStep();
    stopAllSpeech();
    if (micRecording) mediaRecorderRef.current?.stop();
    setTrapVoiceError("");
    setTrapOutcome(null);

    try {
      const rec = new Ctor();
      rec.lang = "en-GB";
      rec.interimResults = false;
      rec.maxAlternatives = 5;
      rec.continuous = false;
      let gotResult = false;
      rec.onresult = (event) => {
        gotResult = true;
        const alternatives: string[] = [];
        for (let r = 0; r < event.results.length; r++) {
          const res = event.results[r];
          for (let a = 0; a < res.length; a++) {
            const t = res[a]?.transcript?.trim();
            if (t) alternatives.push(t);
          }
        }
        const evaluated = evaluateTrapWordSpeech(item, alternatives);
        setTrapOutcome({ word: item.word, result: evaluated });
        recordPracticeEvent({
          label: item.word,
          ok: evaluated.status === "matched",
          errorKind: evaluated.errorKind,
          soundId: item.focusPhonemeId,
        });
        if (evaluated.status === "matched") {
          updateCoachMemory((prev) =>
            prev.practicedTrapWords.includes(item.word)
              ? prev
              : {
                  ...prev,
                  practicedTrapWords: [...prev.practicedTrapWords, item.word],
                },
          );
        }
      };
      rec.onerror = (event) => {
        const code = event.error ?? "";
        if (code === "not-allowed" || code === "service-not-allowed") {
          setTrapVoiceError(
            "Chưa có quyền micro. Gùa cho phép micro trên trình duyệt rồi thử lại nhé.",
          );
        } else if (code === "no-speech") {
          setTrapVoiceError("Chưa nghe thấy tiếng — Gùa đọc rõ vào micro nhé.");
        } else if (code !== "aborted") {
          setTrapVoiceError("Micro vừa bị gián đoạn — Gùa thử lại nhé.");
        }
        setVoiceListeningMode(null);
        setTrapListeningWord(null);
        recognitionRef.current = null;
      };
      rec.onend = () => {
        setVoiceListeningMode(null);
        setTrapListeningWord(null);
        recognitionRef.current = null;
        if (!gotResult) {
          setTrapVoiceError((prev) =>
            prev ? prev : "Chưa nghe rõ tiếng — Gùa thử đọc chậm hơn chút nhé.",
          );
        }
      };
      recognitionRef.current = rec;
      setVoiceListeningMode("trap-word");
      setTrapListeningWord(item.word);
      rec.start();
    } catch {
      setVoiceListeningMode(null);
      setTrapListeningWord(null);
      setTrapVoiceError("Không mở được nhận diện giọng nói. Gùa thử lại nhé.");
    }
  };

  const openQuickDiagnostic = () => {
    stopVoiceCheck();
    stopEchoDrill();
    stopContrastAndCompare();
    setWarmupIds(null);
    setWarmupDone(false);
    setDiagOpen(true);
    setDiagStep(0);
    setDiagPicked(null);
    setDiagResults([]);
    speakText(QUICK_DIAGNOSTIC_ITEMS[0].target.word, 0.75);
  };

  const answerQuickDiagnostic = (side: "a" | "b") => {
    if (diagPicked !== null) return;
    const item = QUICK_DIAGNOSTIC_ITEMS[diagStep];
    if (!item) return;
    setDiagPicked(side);
    setDiagResults((prev) => [...prev, side === item.targetSide]);
  };

  const nextQuickDiagnosticStep = () => {
    const next = diagStep + 1;
    setDiagStep(next);
    setDiagPicked(null);
    if (next < QUICK_DIAGNOSTIC_ITEMS.length) {
      speakText(QUICK_DIAGNOSTIC_ITEMS[next].target.word, 0.75);
    } else {
      const summary = summarizeQuickDiagnostic(diagResults);
      updateCoachMemory((prev) => ({
        ...prev,
        focusIds: summary.missedSoundIds,
      }));
    }
  };

  const speakSentenceWordByWord = () => {
    if (wordStepping) {
      stopWordStep();
      stopAllSpeech();
      return;
    }
    const indices: number[] = [];
    tokens.forEach((tok, idx) => {
      if (/[A-Za-z0-9]/.test(tok.clean || tok.raw)) indices.push(idx);
    });
    if (indices.length === 0) return;
    stopVoiceCheck();
    stopWordStep();
    const seq = ++wordStepSeqRef.current;
    setWordStepping(true);

    const stepAt = (pos: number) => {
      if (seq !== wordStepSeqRef.current) return;
      if (pos >= indices.length) {
        setWordStepping(false);
        setReadingTokenIndex(null);
        return;
      }
      const tokenIdx = indices[pos];
      const tok = tokens[tokenIdx];
      setReadingTokenIndex(tokenIdx);
      speakText(tok.clean || tok.raw, 0.75, () => {
        if (seq !== wordStepSeqRef.current) return;
        wordStepTimerRef.current = window.setTimeout(() => {
          stepAt(pos + 1);
        }, 280);
      });
    };
    stepAt(0);
  };

  const startDailyWarmup = (
    rotateFromCurrent = false,
    customIds?: readonly string[],
  ) => {
    setDiagOpen(false);
    const picked =
      customIds && customIds.length > 0
        ? customIds.slice(0, 3)
        : (() => {
            const exclude = rotateFromCurrent
              ? [
                  ...new Set([
                    ...recentWarmupIdsRef.current,
                    ...(warmupIds ?? []),
                  ]),
                ]
              : [];
            const nextPicked = pickDailyWarmup(masteredIds, 3, exclude);
            recentWarmupIdsRef.current = rotateFromCurrent
              ? [...new Set([...exclude, ...nextPicked])]
              : [...nextPicked];
            return nextPicked;
          })();
    setWarmupIds([...picked]);
    setWarmupIndex(0);
    setWarmupDone(false);
    setActiveStageId(null);
    setChartFilter("all");
    const first = findIpaById(picked[0]);
    if (first) selectPhoneme(first, true, true);
  };

  const advanceWarmup = () => {
    if (!warmupIds) return;
    if (warmupIndex + 1 >= warmupIds.length) {
      setWarmupDone(true);
      return;
    }
    const nextIdx = warmupIndex + 1;
    setWarmupIndex(nextIdx);
    const next = findIpaById(warmupIds[nextIdx]);
    if (next) selectPhoneme(next, true, true);
  };

  const exitWarmup = () => {
    setWarmupIds(null);
    setWarmupIndex(0);
    setWarmupDone(false);
  };

  const startVoiceCheck = (mode: "word" | "sentence", targetText: string) => {
    if (voiceListeningMode === mode) {
      stopVoiceCheck();
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceCheckError(
        "Trình duyệt này chưa có nhận diện giọng nói tự động. Gùa dùng nút “Tự thu & nghe lại” bên cạnh hoặc mở bằng Chrome/Edge/Safari nhé.",
      );
      return;
    }
    stopVoiceCheck();
    stopAllSpeech();
    if (micRecording) mediaRecorderRef.current?.stop();
    setVoiceCheckError("");
    setVoiceOutcome(null);

    try {
      const rec = new Ctor();
      rec.lang = "en-GB";
      rec.interimResults = false;
      rec.maxAlternatives = 5;
      rec.continuous = false;
      let gotResult = false;
      rec.onresult = (event) => {
        gotResult = true;
        const alternatives: string[] = [];
        for (let r = 0; r < event.results.length; r++) {
          const res = event.results[r];
          for (let a = 0; a < res.length; a++) {
            const t = res[a]?.transcript?.trim();
            if (t) alternatives.push(t);
          }
        }
        const evaluated = evaluateSpokenAttempt(
          phoneme,
          targetText,
          alternatives,
          mode,
        );
        setVoiceOutcome({ mode, result: evaluated });
        recordPracticeEvent({
          label:
            mode === "word"
              ? `/${phoneme.symbol}/ · ${targetText}`
              : `Câu /${phoneme.symbol}/`,
          ok: evaluated.status === "matched",
          errorKind: evaluated.errorKind,
          soundId: phoneme.id,
        });
        if (mode === "word") {
          setWordMissStreak((prev) =>
            evaluated.status === "matched" ? 0 : prev + 1,
          );
        }
        setWarmupSteps((prev) =>
          mode === "word"
            ? { ...prev, speak: true }
            : { ...prev, sentence: true },
        );
      };
      rec.onerror = (event) => {
        const code = event.error ?? "";
        if (code === "not-allowed" || code === "service-not-allowed") {
          setVoiceCheckError(
            "Chưa có quyền micro. Gùa bấm cho phép micro trên trình duyệt rồi thử lại nhé.",
          );
        } else if (code === "no-speech") {
          setVoiceCheckError(
            "Chưa nghe thấy tiếng nào — Gùa nói rõ vào micro trong khoảng 3 giây nhé.",
          );
        } else if (code !== "aborted") {
          setVoiceCheckError(
            "Mạng hoặc micro vừa bị gián đoạn. Gùa bấm thử lại hoặc dùng nút Tự thu & nghe lại nhé.",
          );
        }
        setVoiceListeningMode(null);
        recognitionRef.current = null;
      };
      rec.onend = () => {
        setVoiceListeningMode(null);
        recognitionRef.current = null;
        if (!gotResult) {
          setVoiceCheckError((prev) =>
            prev
              ? prev
              : "Chưa nhận được tiếng rõ — Gùa bấm nút và đọc to rõ hơn chút nhé.",
          );
        }
      };
      recognitionRef.current = rec;
      setVoiceListeningMode(mode);
      rec.start();
    } catch {
      setVoiceListeningMode(null);
      setVoiceCheckError(
        "Không khởi động được nhận diện giọng nói. Gùa thử lại hoặc dùng nút Tự thu & nghe lại nhé.",
      );
    }
  };

  const startPairVoiceCheck = (side: "a" | "b") => {
    const mode = side === "a" ? "pair-a" : "pair-b";
    if (voiceListeningMode === mode) {
      stopVoiceCheck();
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setPairVoiceError(
        "Trình duyệt này chưa có nhận diện giọng nói tự động. Gùa bấm nghe cặp rồi đọc theo hoặc mở bằng Chrome/Edge nhé.",
      );
      return;
    }
    const activePair =
      activePairGroup.pairs[pairSpeakIndex] ?? activePairGroup.pairs[0];
    stopVoiceCheck();
    stopAllSpeech();
    if (micRecording) mediaRecorderRef.current?.stop();
    setPairVoiceError("");
    setPairVoiceOutcome(null);

    try {
      const rec = new Ctor();
      rec.lang = "en-GB";
      rec.interimResults = false;
      rec.maxAlternatives = 5;
      rec.continuous = false;
      let gotResult = false;
      rec.onresult = (event) => {
        gotResult = true;
        const alternatives: string[] = [];
        for (let r = 0; r < event.results.length; r++) {
          const res = event.results[r];
          for (let a = 0; a < res.length; a++) {
            const t = res[a]?.transcript?.trim();
            if (t) alternatives.push(t);
          }
        }
        const pairEval = evaluateMinimalPairSpeech(
          activePairGroup,
          activePair,
          side,
          alternatives,
        );
        setPairVoiceOutcome(pairEval);
        recordPracticeEvent({
          label: side === "a" ? activePair.a.word : activePair.b.word,
          ok: pairEval.status === "matched",
          errorKind: pairEval.errorKind,
          soundId:
            side === "a" ? activePairGroup.soundA : activePairGroup.soundB,
        });
      };
      rec.onerror = (event) => {
        const code = event.error ?? "";
        if (code === "not-allowed" || code === "service-not-allowed") {
          setPairVoiceError(
            "Chưa có quyền micro. Gùa bấm cho phép micro trên trình duyệt rồi thử lại nhé.",
          );
        } else if (code === "no-speech") {
          setPairVoiceError(
            "Chưa nghe thấy tiếng nào — Gùa đọc rõ từ vào micro nhé.",
          );
        } else if (code !== "aborted") {
          setPairVoiceError(
            "Mạng hoặc micro vừa bị gián đoạn. Gùa thử lại sau một nhịp nhé.",
          );
        }
        setVoiceListeningMode(null);
        recognitionRef.current = null;
      };
      rec.onend = () => {
        setVoiceListeningMode(null);
        recognitionRef.current = null;
        if (!gotResult) {
          setPairVoiceError((prev) =>
            prev
              ? prev
              : "Chưa nhận được tiếng rõ — Gùa bấm lại và đọc rõ hơn chút nhé.",
          );
        }
      };
      recognitionRef.current = rec;
      setVoiceListeningMode(mode);
      rec.start();
    } catch {
      setVoiceListeningMode(null);
      setPairVoiceError(
        "Không khởi động được nhận diện giọng nói. Gùa thử lại nhé.",
      );
    }
  };

  const startCustomSentenceVoiceCheck = () => {
    if (voiceListeningMode === "custom-sentence") {
      stopVoiceCheck();
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setCustomVoiceError(
        "Trình duyệt này chưa hỗ trợ nhận diện giọng nói tự động — Gùa bấm “Tự thu & nghe lại” ngay bên cạnh nhé.",
      );
      return;
    }
    stopVoiceCheck();
    stopAllSpeech();
    setReadingTokenIndex(null);
    if (micRecording) mediaRecorderRef.current?.stop();
    setCustomVoiceError("");
    setCustomSentenceReview(null);

    try {
      const rec = new Ctor();
      rec.lang = "en-GB";
      rec.interimResults = false;
      rec.maxAlternatives = 5;
      rec.continuous = false;
      let gotResult = false;
      rec.onresult = (event) => {
        gotResult = true;
        const alternatives: string[] = [];
        for (let r = 0; r < event.results.length; r++) {
          const res = event.results[r];
          for (let a = 0; a < res.length; a++) {
            const t = res[a]?.transcript?.trim();
            if (t) alternatives.push(t);
          }
        }
        const sentenceEval = evaluateCustomSentenceSpeech(tokens, alternatives);
        setCustomSentenceReview(sentenceEval);
        recordPracticeEvent({
          label: `Câu ${sentenceEval.matchedCount}/${sentenceEval.totalCount} từ`,
          ok: sentenceEval.status === "matched",
          errorKind:
            sentenceEval.droppedEndingWords.length > 0
              ? "final-drop"
              : sentenceEval.status === "matched"
                ? "exact"
                : "stress-or-pace",
        });
      };
      rec.onerror = (event) => {
        const code = event.error ?? "";
        if (code === "not-allowed" || code === "service-not-allowed") {
          setCustomVoiceError(
            "Chưa có quyền micro. Gùa bấm cho phép micro trên trình duyệt rồi thử lại nhé.",
          );
        } else if (code === "no-speech") {
          setCustomVoiceError(
            "Chưa nghe thấy tiếng nào — Gùa đọc chậm rãi cả câu vào micro nhé.",
          );
        } else if (code !== "aborted") {
          setCustomVoiceError(
            "Mạng hoặc micro vừa bị gián đoạn. Gùa thử lại hoặc bấm “Tự thu & nghe lại” nhé.",
          );
        }
        setVoiceListeningMode(null);
        recognitionRef.current = null;
      };
      rec.onend = () => {
        setVoiceListeningMode(null);
        recognitionRef.current = null;
        if (!gotResult) {
          setCustomVoiceError((prev) =>
            prev
              ? prev
              : "Chưa nhận được tiếng rõ — Gùa bấm nút và đọc thong thả cả câu nhé.",
          );
        }
      };
      recognitionRef.current = rec;
      setVoiceListeningMode("custom-sentence");
      rec.start();
    } catch {
      setVoiceListeningMode(null);
      setCustomVoiceError(
        "Không khởi động được nhận diện giọng nói. Gùa thử dùng nút “Tự thu & nghe lại” nhé.",
      );
    }
  };

  const speakSentenceWithFollow = (inputText: string, customRate: number) => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      speakText(trimmed, customRate);
      return;
    }
    stopVoiceCheck();
    stopAllSpeech();
    setReadingTokenIndex(tokens.length > 0 ? 0 : null);
    const { voice, missingEnglish } = pickEnglishVoice();
    setVoiceWarning(
      missingEnglish
        ? "Thiết bị hiện chưa cài giọng tiếng Anh nên trình duyệt có thể đọc chưa chuẩn. Gùa vẫn xem được trọn vẹn phiên âm IPA và khẩu hình từng âm."
        : "",
    );

    // Precompute approximate start offsets for each resolved token in the spoken sentence
    const offsets: number[] = [];
    let searchPos = 0;
    const lowerText = trimmed.toLowerCase();
    for (const tok of tokens) {
      const needle = (tok.clean || tok.raw).toLowerCase();
      const found = needle ? lowerText.indexOf(needle, searchPos) : -1;
      if (found >= 0) {
        offsets.push(found);
        searchPos = found + needle.length;
      } else {
        offsets.push(searchPos);
      }
    }

    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = "en-GB";
    try {
      if (voice) utterance.voice = voice;
    } catch {
      // Ignore shimmed voice objects.
    }
    utterance.rate = customRate;
    utterance.onboundary = (event) => {
      if (event.name && event.name !== "word") return;
      const charIdx = event.charIndex;
      let activeIdx = 0;
      for (let i = 0; i < offsets.length; i++) {
        if (offsets[i] <= charIdx + 1) activeIdx = i;
        else break;
      }
      setReadingTokenIndex(activeIdx);
    };
    utterance.onend = () => {
      activeUtterances.delete(utterance);
      setReadingTokenIndex(null);
    };
    utterance.onerror = () => {
      activeUtterances.delete(utterance);
      setReadingTokenIndex(null);
    };
    activeUtterances.add(utterance);
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      activeUtterances.delete(utterance);
      setReadingTokenIndex(null);
    }
  };

  const toggleMastered = useCallback(
    (id: string) => {
      const next = masteredIds.includes(id)
        ? masteredIds.filter((item) => item !== id)
        : [...masteredIds, id];
      setLegacyMastered([]);
      writeMasteredPhonemes(next);
      update((s) => ({ ...s, ipaMastered: next }));
    },
    [masteredIds, update],
  );

  const jumpToPhonemeFromOtherTab = useCallback(
    (id: string, fromTranscribe = false) => {
      const target = findIpaById(id);
      if (!target) return;
      setReturnToTranscribe(fromTranscribe);
      setChartFilter("all");
      setActiveStageId(null);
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
      if (activeStage) {
        const stageSet = new Set(activeStage.phonemeIds);
        return list.filter((p) => stageSet.has(p.id));
      }
      if (chartFilter === "tricky") return list.filter((p) => p.trickyForVi);
      if (chartFilter === "remaining")
        return list.filter((p) => !masteredSet.has(p.id));
      return list;
    },
    [activeStage, chartFilter, masteredSet],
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

  // Pre-warm Chrome voices, restore legacy mastered IDs, and honor optional `?sound=<id>` or `?tab=transcribe&sentence=...` links.
  useEffect(() => {
    const synth = window.speechSynthesis;
    synth?.getVoices();
    const onVoicesChanged = () => {
      synth?.getVoices();
    };
    synth?.addEventListener?.("voiceschanged", onVoicesChanged);

    const params = new URLSearchParams(window.location.search);
    const initialSound = params.get("sound");
    const initialTab = params.get("tab");
    const initialSentence = params.get("sentence")?.trim();
    const savedMastered = readMasteredPhonemes();
    const savedMemory = readIpaCoachMemory();
    const initRaf = window.requestAnimationFrame(() => {
      if (savedMastered.length > 0) setLegacyMastered(savedMastered);
      setCoachMemory(savedMemory);
      if (initialSound && findIpaById(initialSound)) {
        setSelectedId(initialSound);
      }
      if (initialTab === "pairs") {
        setTab("pairs");
      } else if (initialTab === "transcribe" || initialSentence) {
        const textToTranscribe =
          initialSentence || PRONUNCIATION_DRILLS[0].sentence;
        if (initialSentence) setSentence(initialSentence);
        setTab("transcribe");
        const seq = ++lookupSeqRef.current;
        const rawWords = textToTranscribe
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 40);
        if (rawWords.length > 0) {
          setLookupBusy(true);
          void Promise.all(
            rawWords.map((raw) =>
              resolveWordPronunciation(raw, lookupSelection),
            ),
          ).then((resolved) => {
            if (seq !== lookupSeqRef.current) return;
            setTokens(
              resolved.filter(
                (item): item is ResolvedPronunciationToken => item !== null,
              ),
            );
            setLookupCount((c) => c + 1);
            setLookupBusy(false);
          });
        }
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
      stopEchoDrill();
      stopContrastAndCompare();
      stopWordStep();
      stopAnimation();
      stopAllSpeech();
      clearMic();
    };
  }, [
    clearMic,
    stopAnimation,
    stopContrastAndCompare,
    stopEchoDrill,
    stopWordStep,
  ]);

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

  // Quick ephemeral self-check recording with live volume meter + instant Web Audio acoustic analysis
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
    stopVoiceCheck();
    stopMicMeter();
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    setAiBusy(false);
    setAiReview(null);
    setAiError("");
    setAcousticReview(null);
    setMicError("");
    stopAllSpeech();
    const recordTab = tab;
    const targetWordSnapshot = activePracticeWord;
    const phonemeSnapshot = phoneme;
    const sentenceWordCount = Math.max(
      1,
      tokens.filter((t) => /[A-Za-z]/.test(t.clean)).length ||
        sentence.trim().split(/\s+/).filter(Boolean).length,
    );
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // Start lightweight live volume meter so learners know immediately their mic is capturing clearly
      const AudioCtx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        try {
          const meterCtx = new AudioCtx();
          const source = meterCtx.createMediaStreamSource(stream);
          const analyser = meterCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          micMeterCtxRef.current = meterCtx;
          const data = new Uint8Array(analyser.fftSize);
          const tickLevel = () => {
            if (!micMeterCtxRef.current) return;
            analyser.getByteTimeDomainData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i++) {
              const v = (data[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / data.length);
            setMicLevel(Math.min(100, Math.round(rms * 280)));
            micMeterRafRef.current = window.requestAnimationFrame(tickLevel);
          };
          micMeterRafRef.current = window.requestAnimationFrame(tickLevel);
        } catch {
          // Live meter is progressive enhancement only.
        }
      }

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
        stopMicMeter();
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
          micBlobRef.current = blob;
          setMicUrl(nextUrl);
          setMicOwnerTab(recordTab === "transcribe" ? "transcribe" : "chart");
          setWarmupSteps((prev) => ({ ...prev, speak: true }));
          const ctx =
            recordTab === "transcribe"
              ? ({
                  kind: "sentence",
                  wordCount: sentenceWordCount,
                } as const)
              : ({
                  kind: "word",
                  word: targetWordSnapshot,
                  phonemeSymbol: phonemeSnapshot.symbol,
                  longVowel: phonemeSnapshot.longVowel,
                  shortVowel:
                    phonemeSnapshot.group === "monophthong" &&
                    !phonemeSnapshot.longVowel,
                } as const);
          void analyzeRecordedBlob(blob, ctx).then((review) => {
            if (micBlobRef.current === blob && review) {
              setAcousticReview(review);
            }
          });
        }
      };
      recorder.onerror = () => {
        stopMicMeter();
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
      stopMicMeter();
      setMicError(
        "Chưa mở được micro. Gùa cho phép quyền micro trên trình duyệt nếu muốn tự nghe lại giọng mình.",
      );
    }
  };

  // Optional real-audio Gemini AI pronunciation coach (uses existing Mây AI passcode)
  const runAiAudioCoach = async (
    mode: "word" | "sentence",
    passcodeOverride?: string,
  ) => {
    const blob = micBlobRef.current;
    if (!blob) return;
    if (acousticReview?.clarity === "silent") {
      setAiError(
        "Đoạn thu vừa rồi chưa có tiếng nói rõ — Gùa kiểm tra micro rồi bấm “Tự thu & nghe lại” trước khi nhờ AI nhé!",
      );
      return;
    }
    const code = (passcodeOverride ?? aiSettings.passcode).trim();
    if (!code) {
      setAiAskPasscode(true);
      return;
    }
    aiAbortRef.current?.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;
    setAiAskPasscode(false);
    setAiError("");
    setAiReview(null);
    setAiBusy(true);

    const activeEx =
      phoneme.examples.find((ex) => ex.word === activePracticeWord) ??
      phoneme.anchor;
    const targetText =
      mode === "sentence" ? sentence.trim() : activePracticeWord;
    const targetIpa = mode === "sentence" ? sentenceIpaLine : activeEx.ipa;

    try {
      const review = await requestIpaAiCoach(
        {
          mode,
          target: targetText,
          ipa: targetIpa || undefined,
          soundSymbol: mode === "word" ? phoneme.symbol : undefined,
          audio: blob,
        },
        code,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      if (passcodeOverride) {
        saveAiSettings({ consent: true, passcode: code });
      }
      setAiReview(review);
      recordPracticeEvent({
        label:
          mode === "word"
            ? `AI · /${phoneme.symbol}/ (${targetText})`
            : `AI · Câu VSTEP (${review.clarityScore}/10)`,
        ok: review.status === "reviewed" && review.verdict === "chuan",
        errorKind:
          review.status === "silent"
            ? "quiet"
            : review.verdict === "chuan"
              ? "exact"
              : "consonant-sub",
        soundId: mode === "word" ? phoneme.id : undefined,
      });
    } catch (error) {
      if (error instanceof GradeRequestError) {
        if (error.kind === "aborted") return;
        if (error.kind === "passcode") {
          setAiAskPasscode(true);
          setAiError(
            "Mã chấm AI chưa khớp — Gùa kiểm tra lại mã giống ở phần chấm Viết/Nói nhé.",
          );
        } else if (error.kind === "rate") {
          setAiError(
            "AI vừa chấm nhiều lượt liên tiếp — Gùa đợi một chút rồi bấm lại nhé.",
          );
        } else {
          setAiError(
            "Chưa kết nối được AI Mây lúc này. Gùa vẫn xem được nhận xét âm lượng và so sánh mẫu ở trên nhé.",
          );
        }
      } else {
        setAiError(
          "Không thể gửi đoạn thu tới AI lúc này. Gùa thử lại sau nhé.",
        );
      }
    } finally {
      setAiBusy(false);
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
    const nextCorrect = quiz.correctCount + (correct ? 1 : 0);
    const nextTotal = quiz.totalCount + 1;
    setQuiz({
      ...quiz,
      picked: choice,
      correctCount: nextCorrect,
      totalCount: nextTotal,
    });
    if (nextTotal >= 5 && nextCorrect / nextTotal >= 0.8) {
      updateCoachMemory((prev) =>
        prev.passedPairIds.includes(activePairGroup.id)
          ? prev
          : {
              ...prev,
              passedPairIds: [...prev.passedPairIds, activePairGroup.id],
            },
      );
    }
  };

  // Sentence IPA lookup using Mây's built-in 94k-word dictionary + RP inflection rules
  const runTranscribe = useCallback(
    async (inputText: string) => {
      const seq = ++lookupSeqRef.current;
      clearRecordingOnly();
      setCustomSentenceReview(null);
      setCustomVoiceError("");
      setReadingTokenIndex(null);
      setShowAllTrickyChips(false);
      const rawWords = inputText
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 40);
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
    },
    [clearRecordingOnly],
  );

  const openTranscribeTab = () => {
    stopVoiceCheck();
    stopEchoDrill();
    stopContrastAndCompare();
    clearRecordingOnly();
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
      <div className="page-heading ipa-compact-heading">
        <div>
          <h1>Bảng IPA &amp; Khẩu hình phát âm</h1>
          <p>
            Chạm âm để xem khẩu hình động, nghe chuẩn Anh-Anh và nói thử cùng
            Mây.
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
          onClick={() => {
            stopWordStep();
            clearRecordingOnly();
            setTab("chart");
          }}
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
          onClick={() => {
            stopVoiceCheck();
            stopEchoDrill();
            stopContrastAndCompare();
            stopWordStep();
            clearRecordingOnly();
            setTab("pairs");
          }}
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

      {/* ─────────────────── TAB 1: BEGINNER ROADMAP + 44 IPA CHART + MOUTH STUDIO ─────────────────── */}
      {tab === "chart" && (
        <div
          id="ipa-panel-chart"
          role="tabpanel"
          aria-labelledby="ipa-tab-chart"
          className="ipa-chart-panel"
        >
          {/* Beginner 5-Stage Roadmap & 3-Sound Daily Warm-Up */}
          <section
            className="panel ipa-roadmap-card"
            aria-label="Lộ trình học IPA không bị ngợp cho người mới"
          >
            <div className="ipa-roadmap-head">
              <div className="ipa-roadmap-copy">
                <h2 className="ipa-roadmap-title">Lộ trình 5 chặng nhỏ</h2>
                <p className="ipa-roadmap-sub">
                  {confidenceMessageForMastered(masteredIds.length)}
                </p>
              </div>
              <div className="ipa-roadmap-ctas">
                <button
                  type="button"
                  className={`button secondary small ipa-diag-cta ${diagOpen ? "active" : ""}`}
                  onClick={() =>
                    diagOpen ? setDiagOpen(false) : openQuickDiagnostic()
                  }
                >
                  <Ear size={14} />
                  {diagOpen ? "Đóng kiểm tra" : "Kiểm tra 1 phút"}
                </button>
                <button
                  type="button"
                  className="button primary small ipa-warmup-cta"
                  onClick={() => startDailyWarmup(false)}
                >
                  <Sparkles size={15} />
                  Luyện nhanh 3 âm hôm nay
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>

            <div
              className="ipa-stage-pills"
              role="group"
              aria-label="Chọn chặng học phát âm IPA"
            >
              {roadmapProgress.map(
                ({ stage, done, total, completed, nextPhonemeId }) => {
                  const selectedStage = activeStageId === stage.id;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      className={`ipa-stage-pill ${selectedStage ? "active" : ""} ${completed ? "is-complete" : ""}`}
                      aria-pressed={selectedStage}
                      onClick={() => {
                        if (selectedStage) {
                          setActiveStageId(null);
                        } else {
                          setActiveStageId(stage.id);
                          setChartFilter("all");
                          const nextInStage = findIpaById(nextPhonemeId);
                          if (nextInStage) selectPhoneme(nextInStage, false);
                        }
                      }}
                    >
                      <span className="ipa-stage-top">
                        <span className="ipa-stage-badge">
                          Chặng {stage.order}
                        </span>
                        <span className="ipa-stage-count">
                          {completed ? (
                            <Check
                              size={12}
                              strokeWidth={3}
                              aria-hidden="true"
                            />
                          ) : null}
                          {done}/{total}
                        </span>
                      </span>
                      <strong className="ipa-stage-name">
                        {stage.shortTitle}
                      </strong>
                      <span className="ipa-stage-bar" aria-hidden="true">
                        <span
                          className="ipa-stage-fill"
                          style={{
                            width: `${Math.round((done / total) * 100)}%`,
                          }}
                        />
                      </span>
                    </button>
                  );
                },
              )}
            </div>

            {activeStage && (
              <div className="ipa-stage-active-bar">
                <span>
                  <strong>{activeStage.title}:</strong> {activeStage.subtitle} (
                  {activeStage.minutes} phút)
                </span>
                <button
                  type="button"
                  className="ipa-mini-reset"
                  onClick={() => setActiveStageId(null)}
                >
                  Hiện lại đủ 44 âm
                </button>
              </div>
            )}

            {remainingFocusIds.length > 0 && !diagOpen && !warmupIds && (
              <div
                className="ipa-focus-memory-bar"
                role="region"
                aria-label="Nhóm âm ưu tiên đã lưu từ Kiểm tra 1 phút"
              >
                <div className="ipa-focus-memory-left">
                  <span className="ipa-warmup-kicker">Âm ưu tiên của Gùa:</span>
                  <div className="ipa-warmup-chips">
                    {remainingFocusIds.map((id) => {
                      const item = findIpaById(id);
                      if (!item) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          className={`ipa-warmup-chip ${item.id === phoneme.id ? "active" : ""}`}
                          onClick={() => selectPhoneme(item, true, true)}
                        >
                          <span lang="en">/{item.symbol}/</span>
                          <span>{item.anchor.word}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="ipa-focus-memory-actions">
                  <button
                    type="button"
                    className="button primary small"
                    onClick={() => startDailyWarmup(false, remainingFocusIds)}
                  >
                    <Sparkles size={13} />
                    Luyện tiếp ưu tiên
                    <ArrowRight size={13} />
                  </button>
                  <button
                    type="button"
                    className="ipa-mini-reset"
                    aria-label="Xóa danh sách âm ưu tiên đã lưu"
                    onClick={() =>
                      updateCoachMemory((prev) => ({ ...prev, focusIds: [] }))
                    }
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>
            )}

            {diagOpen && (
              <div
                className="ipa-diag-banner"
                role="region"
                aria-label="Kiểm tra nhanh 1 phút tìm âm hay nhầm"
              >
                {diagSummary ? (
                  <div className="ipa-diag-summary">
                    <div className="ipa-warmup-done-text">
                      <CheckCircle2 size={18} aria-hidden="true" />
                      <div>
                        <strong>{diagSummary.headline}</strong>
                        <p>{diagSummary.guidance}</p>
                        <div className="ipa-diag-priority-chips">
                          {diagSummary.recommendedSoundIds.map((id) => {
                            const item = findIpaById(id);
                            if (!item) return null;
                            return (
                              <span key={id} className="ipa-diag-chip">
                                <span lang="en">/{item.symbol}/</span> ·{" "}
                                <span lang="en">{item.anchor.word}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="ipa-warmup-actions">
                      <button
                        type="button"
                        className="button primary small"
                        onClick={() =>
                          startDailyWarmup(
                            false,
                            diagSummary.recommendedSoundIds,
                          )
                        }
                      >
                        <Sparkles size={14} />
                        Luyện ngay {diagSummary.recommendedSoundIds.length} âm
                        ưu tiên
                        <ArrowRight size={14} />
                      </button>
                      <button
                        type="button"
                        className="button ghost small"
                        onClick={() => setDiagOpen(false)}
                      >
                        Đóng
                      </button>
                    </div>
                  </div>
                ) : (
                  (() => {
                    const item = QUICK_DIAGNOSTIC_ITEMS[diagStep];
                    if (!item) return null;
                    const optA =
                      item.targetSide === "a" ? item.target : item.distractor;
                    const optB =
                      item.targetSide === "b" ? item.target : item.distractor;
                    const isRight = diagPicked === item.targetSide;
                    return (
                      <div className="ipa-diag-question">
                        <div className="ipa-diag-top">
                          <div className="ipa-diag-meta">
                            <span className="ipa-warmup-kicker">
                              Kiểm tra tai 1 phút · Câu {diagStep + 1}/
                              {QUICK_DIAGNOSTIC_ITEMS.length}
                            </span>
                            <span className="ipa-diag-sub">
                              Không cần micro — nghe rồi chọn từ Mây vừa đọc:
                            </span>
                          </div>
                          <div className="ipa-diag-top-actions">
                            <button
                              type="button"
                              className="button secondary small"
                              onClick={() => speakText(item.target.word, 0.75)}
                            >
                              <Volume2 size={14} />
                              Nghe lại
                            </button>
                            <button
                              type="button"
                              className="button ghost small"
                              onClick={() => setDiagOpen(false)}
                            >
                              Đóng
                            </button>
                          </div>
                        </div>

                        <div className="ipa-diag-options">
                          {(
                            [
                              { side: "a" as const, data: optA },
                              { side: "b" as const, data: optB },
                            ] as const
                          ).map(({ side, data }) => {
                            const rightSlot =
                              diagPicked !== null && side === item.targetSide;
                            const wrongSlot =
                              diagPicked === side && side !== item.targetSide;
                            return (
                              <button
                                key={side}
                                type="button"
                                disabled={diagPicked !== null}
                                className={`ipa-diag-choice ${rightSlot ? "is-correct" : wrongSlot ? "is-wrong" : ""}`}
                                onClick={() => answerQuickDiagnostic(side)}
                              >
                                <strong lang="en">{data.word}</strong>
                                <span className="ipa-example-ipa" lang="en">
                                  {data.ipa}
                                </span>
                                <span className="ipa-example-vi">
                                  {data.meaning}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {diagPicked !== null && (
                          <div className="ipa-diag-foot" role="status">
                            <p
                              className={`ipa-diag-feedback ${isRight ? "is-correct" : "is-wrong"}`}
                            >
                              {isRight ? (
                                <CheckCircle2 size={15} aria-hidden="true" />
                              ) : (
                                <Lightbulb size={15} aria-hidden="true" />
                              )}
                              <span>
                                <strong>
                                  {isRight
                                    ? `Chuẩn rồi — đó là “${item.target.word}” (${item.target.ipa})!`
                                    : `Mây vừa đọc “${item.target.word}” (${item.target.ipa}) — lưu âm ${item.soundLabel} vào ưu tiên nhé!`}
                                </strong>{" "}
                                {item.hint}
                              </span>
                            </p>
                            <button
                              type="button"
                              className="button primary small"
                              onClick={nextQuickDiagnosticStep}
                            >
                              {diagStep + 1 >= QUICK_DIAGNOSTIC_ITEMS.length
                                ? "Xem kết quả ưu tiên"
                                : "Câu tiếp theo"}
                              <ArrowRight size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()
                )}
              </div>
            )}

            {warmupIds && (
              <div className="ipa-warmup-banner" role="status">
                {warmupDone ? (
                  <div className="ipa-warmup-done">
                    <div className="ipa-warmup-done-text">
                      <CheckCircle2 size={18} aria-hidden="true" />
                      <div>
                        <strong>
                          Tuyệt vời! Gùa vừa luyện xong cả 3 âm của lượt hôm nay
                          rồi!
                        </strong>
                        <p>
                          {sessionReport
                            ? `${sessionReport.headline} ${sessionReport.focusAdvice[0] ?? ""}`
                            : "Mỗi ngày đều đặn 3 phút là đủ để miệng quen khẩu hình mà không hề mệt."}
                        </p>
                      </div>
                    </div>
                    <div className="ipa-warmup-actions">
                      <button
                        type="button"
                        className="button primary small"
                        onClick={() => startDailyWarmup(true)}
                      >
                        Luyện thêm 3 âm nữa
                      </button>
                      <button
                        type="button"
                        className="button ghost small"
                        onClick={exitWarmup}
                      >
                        Đóng gợi ý
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="ipa-warmup-active">
                    <div className="ipa-warmup-info">
                      <span className="ipa-warmup-kicker">
                        Lượt luyện nhanh · Âm {warmupIndex + 1}/
                        {warmupIds.length}
                      </span>
                      <div className="ipa-warmup-chips">
                        {warmupIds.map((id, idx) => {
                          const item = findIpaById(id);
                          if (!item) return null;
                          const isCurrent = idx === warmupIndex;
                          const isDoneChip = masteredSet.has(id);
                          return (
                            <button
                              key={id}
                              type="button"
                              className={`ipa-warmup-chip ${isCurrent ? "active" : ""} ${isDoneChip ? "is-mastered" : ""}`}
                              aria-current={isCurrent ? "step" : undefined}
                              onClick={() => {
                                setWarmupIndex(idx);
                                selectPhoneme(item, true, true);
                              }}
                            >
                              <span lang="en">/{item.symbol}/</span>
                              <span>{item.anchor.word}</span>
                              {isDoneChip && (
                                <Check
                                  size={11}
                                  strokeWidth={3}
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="ipa-warmup-actions">
                      {!isMastered && (
                        <button
                          type="button"
                          className="button primary small"
                          onClick={() => {
                            toggleMastered(phoneme.id);
                            advanceWarmup();
                          }}
                        >
                          <Check size={14} />
                          {warmupIndex + 1 >= warmupIds.length
                            ? "Đã vững & hoàn thành"
                            : "Đã vững & qua âm tiếp"}
                        </button>
                      )}
                      <button
                        type="button"
                        className={`button ${isMastered ? "primary" : "secondary"} small`}
                        onClick={advanceWarmup}
                      >
                        {warmupIndex + 1 >= warmupIds.length
                          ? "Hoàn thành lượt 3 âm"
                          : "Qua âm tiếp theo"}
                        <ArrowRight size={14} />
                      </button>
                      <button
                        type="button"
                        className="button ghost small"
                        onClick={exitWarmup}
                      >
                        Thoát lượt
                      </button>
                    </div>
                    <div
                      className="ipa-warmup-checklist"
                      aria-label="3 bước nhỏ cho âm đang luyện"
                    >
                      <button
                        type="button"
                        className={`ipa-step-pill ${warmupSteps.listen ? "is-done" : "is-next"}`}
                        onClick={() => playPhonemeDemo(phoneme)}
                      >
                        {warmupSteps.listen ? (
                          <Check size={12} strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <span>1</span>
                        )}
                        Nghe &amp; xem miệng
                      </button>
                      <button
                        type="button"
                        className={`ipa-step-pill ${warmupSteps.speak ? "is-done" : warmupSteps.listen ? "is-next" : ""}`}
                        onClick={toggleEchoDrill}
                      >
                        {warmupSteps.speak ? (
                          <Check size={12} strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <span>2</span>
                        )}
                        Đọc nhại / thử nói
                      </button>
                      <button
                        type="button"
                        className={`ipa-step-pill ${warmupSteps.sentence ? "is-done" : warmupSteps.listen && warmupSteps.speak ? "is-next" : ""}`}
                        onClick={() => {
                          setWarmupSteps((prev) => ({
                            ...prev,
                            sentence: true,
                          }));
                          speakText(coach.miniSentence.text, 0.7);
                          shadowCardRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "nearest",
                          });
                        }}
                      >
                        {warmupSteps.sentence ? (
                          <Check size={12} strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <span>3</span>
                        )}
                        Đọc câu ngắn
                      </button>
                      {warmupSteps.listen &&
                        warmupSteps.speak &&
                        warmupSteps.sentence && (
                          <span className="ipa-step-all-done">
                            Đủ cả 3 bước rồi — rất chắc tay!
                          </span>
                        )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {sessionReport && !diagOpen && !warmupIds && (
              <div
                className="ipa-session-report"
                role="region"
                aria-label="Nhận xét tổng hợp phiên luyện phát âm hôm nay"
              >
                <div className="ipa-session-report-head">
                  <div>
                    <span className="ipa-warmup-kicker">
                      Nhận xét phiên luyện của Gùa
                    </span>
                    <strong className="ipa-session-headline">
                      {sessionReport.headline}
                    </strong>
                  </div>
                  <div className="ipa-session-report-actions">
                    <button
                      type="button"
                      className="button secondary small"
                      onClick={() => {
                        if (
                          sessionReport.nextAction.tab === "chart" &&
                          sessionReport.nextAction.soundId
                        ) {
                          jumpToPhonemeFromOtherTab(
                            sessionReport.nextAction.soundId,
                          );
                        } else if (
                          sessionReport.nextAction.tab === "transcribe"
                        ) {
                          openTranscribeTab();
                        } else {
                          setTab(sessionReport.nextAction.tab);
                        }
                      }}
                    >
                      {sessionReport.nextAction.label}
                      <ArrowRight size={13} />
                    </button>
                    <button
                      type="button"
                      className="ipa-mini-reset"
                      title="Làm mới nhật ký phiên luyện này"
                      aria-label="Làm mới nhận xét phiên luyện"
                      onClick={() => setSessionEvents([])}
                    >
                      <RotateCcw size={12} />
                    </button>
                  </div>
                </div>
                {sessionReport.strengths.length > 0 && (
                  <div className="ipa-session-strengths">
                    <span>Điểm sáng:</span>
                    {sessionReport.strengths.map((s) => (
                      <span key={s} className="ipa-session-chip">
                        <Check size={11} strokeWidth={3} aria-hidden="true" />
                        {s}
                      </span>
                    ))}
                  </div>
                )}
                <ul className="ipa-session-tips">
                  {sessionReport.focusAdvice.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <div
            className={`ipa-studio-layout ${focusMode ? "is-focus-mode" : ""}`}
          >
            {!focusMode && (
              <div ref={chartColRef} className="ipa-chart-col">
                <div className="ipa-chart-toolbar">
                  <div className="ipa-filter-group">
                    <button
                      type="button"
                      className={`ipa-mini-pill ${!activeStageId && chartFilter === "all" ? "active" : ""}`}
                      aria-pressed={!activeStageId && chartFilter === "all"}
                      onClick={() => {
                        setActiveStageId(null);
                        setChartFilter("all");
                      }}
                    >
                      Đủ 44 âm
                    </button>
                    <button
                      type="button"
                      className={`ipa-mini-pill ${!activeStageId && chartFilter === "tricky" ? "active" : ""}`}
                      aria-pressed={!activeStageId && chartFilter === "tricky"}
                      onClick={() => {
                        setActiveStageId(null);
                        setChartFilter("tricky");
                      }}
                    >
                      {TRICKY_VI_PHONEMES.length} âm người Việt hay sai
                    </button>
                    {masteredIds.length > 0 && (
                      <button
                        type="button"
                        className={`ipa-mini-pill ${!activeStageId && chartFilter === "remaining" ? "active" : ""}`}
                        aria-pressed={
                          !activeStageId && chartFilter === "remaining"
                        }
                        onClick={() => {
                          setActiveStageId(null);
                          setChartFilter("remaining");
                        }}
                      >
                        Chưa vững ({44 - masteredIds.length})
                      </button>
                    )}
                  </div>
                  <div className="ipa-chart-subbar">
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
                    <button
                      type="button"
                      className="ipa-focus-toggle-btn"
                      onClick={() => setFocusMode(true)}
                    >
                      <Maximize2 size={12} aria-hidden="true" />
                      Tập trung 1 âm
                    </button>
                  </div>
                </div>

                {orderedVisible.length === 0 ? (
                  <section className="panel empty-state">
                    <CheckCircle2 size={36} />
                    <h2>Gùa đã đánh dấu vững toàn bộ 44 âm IPA!</h2>
                    <p>
                      Gùa có thể chuyển sang tab “Cặp âm dễ nhầm” hoặc “Tra
                      phiên âm câu nói” để luyện ghép vào câu Speaking VSTEP
                      thực tế nhé.
                    </p>
                    <button
                      type="button"
                      className="button primary small"
                      onClick={() => {
                        setActiveStageId(null);
                        setChartFilter("all");
                      }}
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
                            {visibleMonophthongs.length} âm · luôn rung dây
                            thanh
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
                            {visibleDiphthongs.length} âm · lướt mượt 2 khẩu
                            hình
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
                            {visibleConsonants.length} âm · xếp theo cặp vô
                            thanh / hữu thanh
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
            )}

            <aside
              ref={detailPanelRef}
              className="panel ipa-detail-col"
              aria-label="Mô phỏng khẩu hình và cách phát âm chi tiết"
            >
              {(returnToTranscribe || focusMode) && (
                <div className="ipa-detail-top-pills">
                  {focusMode && (
                    <button
                      type="button"
                      className="ipa-return-transcribe"
                      onClick={() => setFocusMode(false)}
                    >
                      <Minimize2 size={13} />
                      Hiện lại bảng 44 âm
                    </button>
                  )}
                  {returnToTranscribe && (
                    <button
                      type="button"
                      className="ipa-return-transcribe"
                      onClick={() => {
                        setReturnToTranscribe(false);
                        openTranscribeTab();
                      }}
                    >
                      <ArrowLeft size={14} />
                      Quay lại câu đang luyện ở Tab 3
                    </button>
                  )}
                </div>
              )}
              <div className="ipa-detail-head">
                <div className="ipa-detail-title">
                  <span className="ipa-hero-symbol" lang="en">
                    /{phoneme.symbol}/
                  </span>
                  <div>
                    <h2>
                      <span className="ipa-anchor-prefix">Từ mẫu:</span>{" "}
                      <span lang="en">{phoneme.anchor.word}</span>{" "}
                      <span className="ipa-anchor-ipa" lang="en">
                        {phoneme.anchor.ipa}
                      </span>
                    </h2>
                    <p className="ipa-detail-sub">
                      {phoneme.anchor.meaning} · {soundFeel}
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
                    className="button primary small ipa-play-demo-btn"
                    onClick={() => playPhonemeDemo(phoneme)}
                  >
                    <Play size={14} />
                    Nghe &amp; xem miệng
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

              {/* Calm 3-step rhythm progress strip (sits below player so fold stays intact) */}
              <div
                className="ipa-step-rhythm"
                aria-label="Nhịp học 3 bước nhẹ nhàng cho âm này"
              >
                <button
                  type="button"
                  className={`ipa-rhythm-step ${warmupSteps.listen ? "is-done" : "is-next"}`}
                  onClick={() => playPhonemeDemo(phoneme)}
                >
                  <span className="ipa-rhythm-num" aria-hidden="true">
                    {warmupSteps.listen ? (
                      <Check size={11} strokeWidth={3} />
                    ) : (
                      "1"
                    )}
                  </span>
                  Nghe miệng
                </button>
                <span className="ipa-rhythm-sep" aria-hidden="true">
                  →
                </span>
                <button
                  type="button"
                  className={`ipa-rhythm-step ${warmupSteps.speak ? "is-done" : warmupSteps.listen ? "is-next" : ""}`}
                  onClick={toggleEchoDrill}
                >
                  <span className="ipa-rhythm-num" aria-hidden="true">
                    {warmupSteps.speak ? (
                      <Check size={11} strokeWidth={3} />
                    ) : (
                      "2"
                    )}
                  </span>
                  Nhại / nói từ
                </button>
                <span className="ipa-rhythm-sep" aria-hidden="true">
                  →
                </span>
                <button
                  type="button"
                  className={`ipa-rhythm-step ${warmupSteps.sentence ? "is-done" : warmupSteps.listen && warmupSteps.speak ? "is-next" : ""}`}
                  onClick={() => {
                    setWarmupSteps((prev) => ({ ...prev, sentence: true }));
                    speakText(coach.miniSentence.text, 0.7);
                    shadowCardRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "nearest",
                    });
                  }}
                >
                  <span className="ipa-rhythm-num" aria-hidden="true">
                    {warmupSteps.sentence ? (
                      <Check size={11} strokeWidth={3} />
                    ) : (
                      "3"
                    )}
                  </span>
                  Đọc câu VSTEP
                </button>
              </div>

              {/* Plain-Vietnamese sound bridge — zero phonetics jargon */}
              <div className="ipa-vi-bridge">
                <Lightbulb size={16} aria-hidden="true" />
                <p>
                  <strong>Nghe gần giống gì?</strong> {coach.viBridge}
                </p>
              </div>

              {(counterpart || wrongVsRight) && (
                <div className="ipa-pair-strip">
                  {wrongVsRight && (
                    <button
                      type="button"
                      className={`ipa-pair-listen ipa-contrast-btn ${contrastPhase ? "is-playing" : ""}`}
                      onClick={playWrongVsRight}
                    >
                      <Ear size={13} />
                      <span>
                        {contrastPhase === "wrong"
                          ? `Hay nhầm: “${wrongVsRight.wrongWord}” ${wrongVsRight.wrongIpa}`
                          : contrastPhase === "right"
                            ? `Chuẩn: “${wrongVsRight.rightWord}” ${wrongVsRight.rightIpa}`
                            : `Nghe sai → chuẩn (“${wrongVsRight.wrongWord}” → “${wrongVsRight.rightWord}”)`}
                      </span>
                    </button>
                  )}
                  {counterpart && (
                    <button
                      type="button"
                      className="ipa-pair-jump"
                      onClick={() => selectPhoneme(counterpart, true)}
                    >
                      <ArrowLeftRight size={14} />
                      <span>
                        So với{" "}
                        <span className="ipa-symbol-nowrap">
                          /{counterpart.symbol}/
                        </span>{" "}
                        ({counterpart.anchor.word})
                      </span>
                    </button>
                  )}
                  {!wrongVsRight && counterpart && (
                    <button
                      type="button"
                      className="ipa-pair-listen"
                      onClick={() =>
                        speakMinimalPair(
                          phoneme.anchor.word,
                          counterpart.anchor.word,
                        )
                      }
                    >
                      <Ear size={13} />
                      <span>
                        Nghe cặp{" "}
                        <span className="ipa-symbol-nowrap">
                          /{phoneme.symbol}/ ↔ /{counterpart.symbol}/
                        </span>
                      </span>
                    </button>
                  )}
                </div>
              )}

              {wrongVsRight &&
                (contrastPhase !== null || contrastTipForId === phoneme.id) && (
                  <p className="ipa-contrast-tip" role="status">
                    <strong>
                      Khác nhau ở đâu ({wrongVsRight.wrongWord}{" "}
                      {wrongVsRight.wrongIpa} → {wrongVsRight.rightWord}{" "}
                      {wrongVsRight.rightIpa}):
                    </strong>{" "}
                    {wrongVsRight.tip}
                  </p>
                )}

              {/* Tactile 3-second hand check + real-time voice checker + self-record fallback */}
              <div className="ipa-voice-card">
                <div className="ipa-hand-check">
                  <span className="ipa-hand-icon">
                    <HandCheckIcon kind={coach.handCheck.kind} />
                  </span>
                  <div>
                    <strong>
                      Tự kiểm tra 3 giây · {coach.handCheck.label}
                    </strong>
                    <p>{coach.handCheck.cue}</p>
                  </div>
                </div>

                <div className="ipa-voice-practice">
                  <div className="ipa-voice-words-header">
                    <span className="ipa-voice-label">
                      Từ mẫu — chạm để nghe &amp; chọn từ nói thử:
                    </span>
                    <button
                      type="button"
                      className={`ipa-echo-btn ${echoState ? "is-running" : ""}`}
                      onClick={toggleEchoDrill}
                    >
                      {echoState ? <Square size={11} /> : <Play size={11} />}
                      {echoState ? "Dừng đọc nhại" : "Đọc nhại 4 từ"}
                    </button>
                  </div>
                  {echoState && (
                    <div
                      className={`ipa-echo-cue is-${echoState.phase}`}
                      role="status"
                    >
                      <span className="ipa-live-dot" aria-hidden="true" />
                      <span>
                        {echoState.phase === "listen"
                          ? `Nghe Mây đọc (${echoState.index + 1}/${phoneme.examples.length}): “${echoState.word}”…`
                          : `Đến lượt Gùa đọc to theo: “${echoState.word}” (${echoState.index + 1}/${phoneme.examples.length})`}
                      </span>
                    </div>
                  )}
                  {echoCompleted && !echoState && (
                    <div className="ipa-echo-cue is-done" role="status">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      <span>
                        Xong vòng đọc nhại 4 từ rồi — miệng đang quen nhịp lắm!
                      </span>
                    </div>
                  )}
                  <div className="ipa-example-grid">
                    {phoneme.examples.map((ex) => {
                      const speakingNow = activeSpokenWord === ex.word;
                      const pickedForSpeech = activePracticeWord === ex.word;
                      return (
                        <button
                          key={ex.word}
                          type="button"
                          className={`ipa-example-btn ${pickedForSpeech ? "is-selected" : ""} ${speakingNow ? "is-speaking" : ""}`}
                          aria-pressed={pickedForSpeech}
                          onClick={() => {
                            stopEchoDrill();
                            stopContrastAndCompare();
                            if (ex.word !== activePracticeWord) {
                              clearRecordingOnly();
                              setWordMissStreak(0);
                            }
                            setVoiceTargetWord(ex.word);
                            setVoiceOutcome(null);
                            setVoiceCheckError("");
                            runMouthAnimation(speed);
                            speakText(ex.word);
                          }}
                        >
                          <span className="ipa-example-top">
                            <strong lang="en">
                              {renderHighlightedWord(ex.word, ex.highlight)}
                            </strong>
                            <Volume2 size={13} />
                          </span>
                          <span className="ipa-example-meta">
                            <span className="ipa-example-ipa" lang="en">
                              {ex.ipa}
                            </span>
                            <span className="ipa-example-vi">
                              · {ex.meaning}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="ipa-voice-actions">
                    {speechCheckSupported && (
                      <button
                        type="button"
                        className={`button primary small ${voiceListeningMode === "word" ? "is-listening" : ""}`}
                        onClick={() =>
                          startVoiceCheck("word", activePracticeWord)
                        }
                      >
                        {voiceListeningMode === "word" ? (
                          <Square size={14} />
                        ) : (
                          <Mic size={14} />
                        )}
                        {voiceListeningMode === "word"
                          ? "Đang nghe Gùa đọc… (bấm để dừng)"
                          : `Nói thử “${activePracticeWord}” để Mây nghe`}
                      </button>
                    )}
                    <button
                      type="button"
                      className={`button secondary small ${micRecording ? "is-recording" : ""}`}
                      onClick={toggleMicCheck}
                    >
                      {micRecording ? <Square size={14} /> : <Mic size={14} />}
                      {micRecording ? "Dừng ghi âm" : "Tự thu & nghe lại"}
                    </button>
                  </div>

                  {micRecording && (
                    <div
                      className="ipa-mic-meter"
                      role="status"
                      aria-label="Mức âm lượng micro đang thu"
                    >
                      <span className="ipa-live-dot" aria-hidden="true" />
                      <span>Đang thu giọng…</span>
                      <span className="ipa-mic-meter-track" aria-hidden="true">
                        <span
                          className="ipa-mic-meter-fill"
                          style={{ width: `${Math.max(8, micLevel)}%` }}
                        />
                      </span>
                    </div>
                  )}

                  {!speechCheckSupported && (
                    <p className="ipa-mic-hint">
                      Trình duyệt này chưa có nhận diện giọng nói tự động — Gùa
                      bấm “Tự thu &amp; nghe lại” để nhận phân tích âm lượng, độ
                      dài hơi và so giọng trực tiếp nhé.
                    </p>
                  )}

                  {voiceCheckError && (
                    <p className="ipa-mic-error" role="alert">
                      {voiceCheckError}
                    </p>
                  )}

                  {voiceOutcome?.mode === "word" && (
                    <VoiceFeedbackCard outcome={voiceOutcome.result}>
                      <div className="ipa-fb-actions">
                        {voiceOutcome.result.status === "matched" &&
                          !isMastered && (
                            <button
                              type="button"
                              className="ipa-voice-master-btn"
                              onClick={() => toggleMastered(phoneme.id)}
                            >
                              <Check size={13} />
                              Lưu âm /{phoneme.symbol}/ đã vững
                            </button>
                          )}
                        {voiceOutcome.result.status !== "matched" && (
                          <button
                            type="button"
                            className="ipa-rescue-btn"
                            onClick={() => speakText(activePracticeWord, 0.75)}
                          >
                            <Volume2 size={12} />
                            Nghe lại “{activePracticeWord}”
                          </button>
                        )}
                      </div>
                      {voiceOutcome.result.status !== "matched" &&
                        wordMissStreak >= 2 && (
                          <div className="ipa-rescue-box">
                            <p>
                              Đọc từ lẻ đôi khi máy nhận diện hơi khó tính —
                              không phải tại Gùa đâu! Thử tự thu nghe đối chiếu
                              hoặc đọc trong câu ngắn bên dưới nhé:
                            </p>
                            <div className="ipa-rescue-actions">
                              <button
                                type="button"
                                className="ipa-rescue-btn"
                                onClick={toggleMicCheck}
                              >
                                <Mic size={12} />
                                Tự thu đối chiếu
                              </button>
                              <button
                                type="button"
                                className="ipa-rescue-btn"
                                onClick={() => {
                                  shadowCardRef.current?.scrollIntoView({
                                    behavior: "smooth",
                                    block: "nearest",
                                  });
                                  speakText(coach.miniSentence.text, 0.7);
                                }}
                              >
                                <Volume2 size={12} />
                                Thử đọc câu ngắn
                              </button>
                            </div>
                          </div>
                        )}
                    </VoiceFeedbackCard>
                  )}

                  {micUrl && micOwnerTab === "chart" ? (
                    <div className="ipa-mic-playback">
                      <div className="ipa-mic-playback-head">
                        <span className="ipa-mic-hint">
                          {abComparePhase === "native"
                            ? `1/2 · Mây đang đọc mẫu “${activePracticeWord}”…`
                            : abComparePhase === "user"
                              ? "2/2 · Đang phát lại giọng của Gùa…"
                              : "Nghe đối chiếu liền kề để tai nhận rõ sự khác biệt:"}
                        </span>
                        <div className="ipa-mic-playback-btns">
                          <button
                            type="button"
                            className={`ipa-ab-btn ${abComparePhase ? "is-playing" : ""}`}
                            onClick={playAbCompare}
                          >
                            <ArrowLeftRight size={12} />
                            {abComparePhase
                              ? "Đang đối chiếu…"
                              : "Nghe mẫu → Giọng Gùa"}
                          </button>
                          {aiAvailable && (
                            <button
                              type="button"
                              className="ipa-ab-btn ipa-ai-coach-btn"
                              disabled={aiBusy}
                              onClick={() => void runAiAudioCoach("word")}
                            >
                              <Sparkles size={12} />
                              {aiBusy ? "AI đang nghe…" : "AI nghe & nhận xét"}
                            </button>
                          )}
                        </div>
                      </div>
                      <audio
                        ref={micAudioRef}
                        className="ipa-mic-audio"
                        controls
                        src={micUrl}
                        aria-label="Bản tự đọc thử của bạn"
                        onEnded={() => setAbComparePhase(null)}
                        onError={() => setAbComparePhase(null)}
                      />
                      {acousticReview && (
                        <AcousticReviewStrip review={acousticReview} />
                      )}
                      {aiAskPasscode && (
                        <div className="ipa-ai-passcode-row">
                          <input
                            type="password"
                            className="ipa-ai-passcode-input"
                            value={aiPasscodeDraft}
                            onChange={(e) => setAiPasscodeDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (
                                e.key === "Enter" &&
                                !aiBusy &&
                                aiPasscodeDraft.trim().length >=
                                  MIN_PASSCODE_LENGTH
                              ) {
                                e.preventDefault();
                                void runAiAudioCoach("word", aiPasscodeDraft);
                              } else if (e.key === "Escape") {
                                setAiAskPasscode(false);
                              }
                            }}
                            placeholder={`Nhập mã chấm AI (≥ ${MIN_PASSCODE_LENGTH} ký tự)`}
                            aria-label="Mã chấm AI của Mây"
                          />
                          <button
                            type="button"
                            className="button primary small"
                            disabled={
                              aiBusy ||
                              aiPasscodeDraft.trim().length <
                                MIN_PASSCODE_LENGTH
                            }
                            onClick={() =>
                              void runAiAudioCoach("word", aiPasscodeDraft)
                            }
                          >
                            Nghe &amp; nhận xét
                          </button>
                          <button
                            type="button"
                            className="button ghost small"
                            onClick={() => setAiAskPasscode(false)}
                          >
                            Đóng
                          </button>
                        </div>
                      )}
                      {aiError && (
                        <p className="ipa-mic-error" role="alert">
                          {aiError}
                        </p>
                      )}
                      {aiReview && <AiCoachReviewBox review={aiReview} />}
                    </div>
                  ) : (
                    speechCheckSupported &&
                    !voiceOutcome && (
                      <span className="ipa-mic-hint">
                        Mây nhận xét trực tiếp trên trình duyệt (không lưu âm
                        thanh). Phím R nghe lại, ←/→ đổi âm.
                      </span>
                    )
                  )}
                  {micError && (
                    <p className="ipa-mic-error" role="alert">
                      {micError}
                    </p>
                  )}
                </div>
              </div>

              {/* Everyday VSTEP Mini-Sentence Shadowing */}
              <div ref={shadowCardRef} className="ipa-shadow-card">
                <div className="ipa-shadow-head">
                  <h3>Ghép vào câu VSTEP ngắn</h3>
                  <span className="ipa-shadow-tag">Nói theo (Shadowing)</span>
                </div>
                <p className="ipa-shadow-text" lang="en">
                  {renderHighlightedSentence(
                    coach.miniSentence.text,
                    coach.miniSentence.focusWords,
                  )}
                </p>
                <p className="ipa-shadow-vi">{coach.miniSentence.vi}</p>
                <div className="ipa-shadow-actions">
                  <button
                    type="button"
                    className="button secondary small"
                    onClick={() => {
                      setWarmupSteps((prev) => ({ ...prev, sentence: true }));
                      speakText(coach.miniSentence.text, 0.7);
                    }}
                  >
                    <Volume2 size={14} />
                    Nghe chậm 0.7x
                  </button>
                  <button
                    type="button"
                    className="button secondary small"
                    onClick={() => {
                      setWarmupSteps((prev) => ({ ...prev, sentence: true }));
                      speakText(coach.miniSentence.text, 1);
                    }}
                  >
                    <Play size={14} />
                    Nghe tự nhiên 1x
                  </button>
                  {speechCheckSupported && (
                    <button
                      type="button"
                      className={`button ghost small ipa-shadow-speak-btn ${voiceListeningMode === "sentence" ? "is-listening" : ""}`}
                      onClick={() =>
                        startVoiceCheck("sentence", coach.miniSentence.text)
                      }
                    >
                      {voiceListeningMode === "sentence" ? (
                        <Square size={14} />
                      ) : (
                        <Mic size={14} />
                      )}
                      {voiceListeningMode === "sentence"
                        ? "Đang nghe câu…"
                        : "Nói theo câu này"}
                    </button>
                  )}
                </div>
                {voiceOutcome?.mode === "sentence" && (
                  <VoiceFeedbackCard outcome={voiceOutcome.result} />
                )}
              </div>

              {/* Collapsible deeper reference to keep the studio calm and uncluttered */}
              <details className="ipa-more-details">
                <summary className="ipa-more-summary">
                  <ChevronRight
                    size={15}
                    className="ipa-more-chevron"
                    aria-hidden="true"
                  />
                  <span>
                    Xem chi tiết: mẹo người Việt, đặt miệng 3 bước, mặt chữ
                    &amp; từ VSTEP
                  </span>
                </summary>
                <div className="ipa-more-body">
                  <p className="ipa-tech-meta">
                    <strong>Phân loại ngữ âm:</strong> {phoneme.category} ·{" "}
                    {phoneme.mouth.velumOpen
                      ? "Nắp chắn mũi hạ (âm mũi)"
                      : "Nắp chắn mũi nâng (âm miệng)"}
                  </p>
                  {/* Targeted Vietnamese L1 tip */}
                  <div className="ipa-vi-tip">
                    <h3>Mẹo tránh lỗi người Việt hay gặp</h3>
                    <p>{phoneme.viTip}</p>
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

                  {/* Words from Mây's VSTEP vocabulary deck (including Gùa's custom words) */}
                  {matchedVocab.length > 0 && (
                    <div className="ipa-section">
                      <h3>
                        Từ VSTEP trong Vườn từ Mây có âm /{phoneme.symbol}/
                      </h3>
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
                      Xem video bản xứ (BBC Learning English) cho âm /
                      {phoneme.symbol}/
                      <ArrowUpRight size={14} />
                    </a>
                  </div>
                </div>
              </details>

              {/* Bottom forward-momentum footer so learners glide to the next sound without scrolling back up */}
              <div className="ipa-studio-footer">
                {!isMastered ? (
                  <>
                    <button
                      type="button"
                      className="button primary small ipa-footer-complete-btn"
                      onClick={() => {
                        toggleMastered(phoneme.id);
                        stepPhoneme(1);
                      }}
                    >
                      <Check size={14} />
                      Xong /{phoneme.symbol}/ &amp; qua âm tiếp
                      <ArrowRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="button secondary small"
                      onClick={() => stepPhoneme(1)}
                    >
                      Xem âm tiếp
                      <ArrowRight size={13} />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="ipa-footer-mastered-tag">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      Đã xong âm /{phoneme.symbol}/
                    </span>
                    <button
                      type="button"
                      className="button primary small"
                      onClick={() => stepPhoneme(1)}
                    >
                      Sang âm tiếp theo
                      <ArrowRight size={14} />
                    </button>
                  </>
                )}
              </div>
            </aside>
          </div>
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
              <span>
                {passedPairSet.size > 0
                  ? `Đã vượt qua ${passedPairSet.size}/${MINIMAL_PAIRS.length} cặp · chạm để đối chiếu & luyện tai`
                  : "Chọn một cặp để đối chiếu khẩu hình và luyện tai"}
              </span>
            </div>
            <div className="ipa-pair-selector">
              {MINIMAL_PAIRS.map((group) => {
                const passed = passedPairSet.has(group.id);
                return (
                  <button
                    key={group.id}
                    type="button"
                    className={`ipa-mini-pill ${activePairGroup.id === group.id ? "active" : ""} ${passed ? "is-passed" : ""}`}
                    aria-pressed={activePairGroup.id === group.id}
                    onClick={() => {
                      stopVoiceCheck();
                      setSelectedPairId(group.id);
                      setQuiz(null);
                      setPairSpeakIndex(0);
                      setPairVoiceOutcome(null);
                      setPairVoiceError("");
                    }}
                  >
                    {passed && (
                      <Check
                        size={12}
                        strokeWidth={3}
                        className="ipa-pill-check"
                        aria-hidden="true"
                      />
                    )}
                    {group.title}
                  </button>
                );
              })}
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
                {activePairGroup.pairs.map((pair, idx) => (
                  <div
                    key={`${pair.a.word}-${pair.b.word}`}
                    className={`ipa-pair-row ${pairSpeakIndex === idx ? "is-selected-pair" : ""}`}
                  >
                    <button
                      type="button"
                      className={`ipa-pair-word ${activeSpokenWord === pair.a.word ? "is-speaking" : ""}`}
                      onClick={() => {
                        setPairSpeakIndex(idx);
                        speakText(pair.a.word);
                      }}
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
                      onClick={() => {
                        setPairSpeakIndex(idx);
                        speakMinimalPair(pair.a.word, pair.b.word);
                      }}
                    >
                      <ArrowLeftRight size={14} />
                      <span>Nghe cặp</span>
                    </button>

                    <button
                      type="button"
                      className={`ipa-pair-word ${activeSpokenWord === pair.b.word ? "is-speaking" : ""}`}
                      onClick={() => {
                        setPairSpeakIndex(idx);
                        speakText(pair.b.word);
                      }}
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

              {/* Speak-test the active minimal pair to verify production, not just listening */}
              {(() => {
                const speakPair =
                  activePairGroup.pairs[pairSpeakIndex] ??
                  activePairGroup.pairs[0];
                return (
                  <div className="ipa-pair-speak-box">
                    <div className="ipa-pair-speak-head">
                      <h3>
                        Thử miệng: Nói phân biệt{" "}
                        <span lang="en">
                          “{speakPair.a.word}” / “{speakPair.b.word}”
                        </span>
                      </h3>
                      <span>
                        Chạm một hàng ở trên để đổi cặp từ muốn nói thử
                      </span>
                    </div>
                    <div className="ipa-pair-speak-actions">
                      {speechCheckSupported ? (
                        <>
                          <button
                            type="button"
                            className={`button primary small ${voiceListeningMode === "pair-a" ? "is-listening" : ""}`}
                            onClick={() => startPairVoiceCheck("a")}
                          >
                            {voiceListeningMode === "pair-a" ? (
                              <Square size={14} />
                            ) : (
                              <Mic size={14} />
                            )}
                            {voiceListeningMode === "pair-a"
                              ? `Đang nghe “${speakPair.a.word}”…`
                              : `Nói thử “${speakPair.a.word}”`}
                          </button>
                          <button
                            type="button"
                            className={`button secondary small ${voiceListeningMode === "pair-b" ? "is-listening" : ""}`}
                            onClick={() => startPairVoiceCheck("b")}
                          >
                            {voiceListeningMode === "pair-b" ? (
                              <Square size={14} />
                            ) : (
                              <Mic size={14} />
                            )}
                            {voiceListeningMode === "pair-b"
                              ? `Đang nghe “${speakPair.b.word}”…`
                              : `Nói thử “${speakPair.b.word}”`}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className={`button secondary small ${micRecording ? "is-recording" : ""}`}
                          onClick={toggleMicCheck}
                        >
                          {micRecording ? (
                            <Square size={14} />
                          ) : (
                            <Mic size={14} />
                          )}
                          {micRecording
                            ? "Dừng ghi âm"
                            : `Tự thu đọc cặp “${speakPair.a.word} / ${speakPair.b.word}”`}
                        </button>
                      )}
                    </div>
                    {pairVoiceError && (
                      <p className="ipa-mic-error" role="alert">
                        {pairVoiceError}
                      </p>
                    )}
                    {pairVoiceOutcome && (
                      <VoiceFeedbackCard outcome={pairVoiceOutcome} />
                    )}
                  </div>
                );
              })()}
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
                        <p>{activePairGroup.difference}</p>
                      </div>
                    </div>
                  )}

                  {quiz.picked !== null &&
                    quiz.totalCount > 0 &&
                    quiz.totalCount % 5 === 0 && (
                      <div className="ipa-quiz-milestone" role="status">
                        <Sparkles size={16} aria-hidden="true" />
                        <div>
                          <strong>
                            {quiz.correctCount / quiz.totalCount >= 0.7
                              ? `Hoàn thành lượt ${quiz.totalCount} câu · Tai Gùa phân biệt rất tinh (${quiz.correctCount}/${quiz.totalCount})!`
                              : `Hoàn thành lượt ${quiz.totalCount} câu (${quiz.correctCount}/${quiz.totalCount}) — tai đang quen dần rồi đó!`}
                          </strong>
                          <p>
                            {quiz.correctCount / quiz.totalCount >= 0.7
                              ? "Thử nói phân biệt cặp này ở khung bên trái để cả tai lẫn miệng đều chắc luôn nhé."
                              : "Nghe lẫn ở lượt đầu là chuyện cực bình thường — Gùa bấm nghe lại từng cặp rồi thử thêm 5 câu sẽ thấy khác hẳn!"}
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
                      {quiz.picked !== null &&
                      quiz.totalCount > 0 &&
                      quiz.totalCount % 5 === 0
                        ? "Luyện thêm 5 câu nữa"
                        : "Câu tiếp theo"}
                    </button>
                  </div>
                </div>
              )}
            </aside>
          </div>

          {/* 60-Second VSTEP -s/-es & -ed Endings Mastery Kit */}
          <section
            className="panel ipa-endings-card"
            aria-label="Bí kíp 60 giây đọc chuẩn đuôi -s/-es và -ed cho Speaking VSTEP"
          >
            <div className="ipa-endings-head">
              <div>
                <h2>Bí kíp 60 giây: Đọc chuẩn đuôi -s/-es và -ed</h2>
                <p className="help-copy">
                  Lỗi rớt hoặc đọc sai âm cuối là chỗ người Việt dễ mất điểm
                  Speaking VSTEP nhất — chạm từng từ mẫu để nghe chuẩn ngay.
                </p>
              </div>
              <div
                className="ipa-ending-switch"
                role="group"
                aria-label="Chọn quy tắc âm cuối"
              >
                {VSTEP_ENDING_RULES.map((group) => (
                  <button
                    key={group.id}
                    type="button"
                    className={`ipa-mini-pill ${endingTab === group.id ? "active" : ""}`}
                    aria-pressed={endingTab === group.id}
                    onClick={() => {
                      setEndingTab(group.id);
                      if (endingQuiz) openEndingQuiz(group.id, 0);
                    }}
                  >
                    {group.id === "s-es" ? "Đuôi -s / -es" : "Đuôi -ed"}
                  </button>
                ))}
                <button
                  type="button"
                  className={`button ${endingQuiz ? "secondary" : "primary"} small`}
                  onClick={() =>
                    endingQuiz
                      ? setEndingQuiz(null)
                      : openEndingQuiz(endingTab, 0)
                  }
                >
                  <Sparkles size={13} />
                  {endingQuiz ? "Đóng bài phản xạ" : "Thử phản xạ 5 từ"}
                </button>
              </div>
            </div>

            {endingQuiz && (
              <div
                className="ipa-ending-quiz"
                role="region"
                aria-label="Bài thử phản xạ 5 từ đuôi -s/-es và -ed"
              >
                {!activeEndingQuizItem ? (
                  <div className="ipa-warmup-done">
                    <div className="ipa-warmup-done-text">
                      <CheckCircle2 size={18} aria-hidden="true" />
                      <div>
                        <strong>
                          Xong lượt phản xạ 5 từ đuôi{" "}
                          {endingQuiz.kind === "s-es" ? "-s / -es" : "-ed"} (
                          {endingQuiz.correctCount}/{endingQuiz.items.length}{" "}
                          đúng)!
                        </strong>
                        <p>
                          {endingQuiz.correctCount >= 4
                            ? "Phản xạ cổ họng cực nhạy rồi — áp thẳng vào bài nói VSTEP để ăn trọn điểm âm cuối nhé!"
                            : "Rất tốt! Cứ nhớ mẹo sờ cổ 3 giây ở trên và thử thêm 5 từ nữa là thuộc làu ngay."}
                        </p>
                      </div>
                    </div>
                    <div className="ipa-warmup-actions">
                      <button
                        type="button"
                        className="button primary small"
                        onClick={() =>
                          openEndingQuiz(
                            endingQuiz.kind,
                            endingQuiz.roundOffset + 3,
                          )
                        }
                      >
                        Thử thêm 5 từ khác
                      </button>
                      <button
                        type="button"
                        className="button ghost small"
                        onClick={() => setEndingQuiz(null)}
                      >
                        Đóng
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="ipa-ending-quiz-body">
                    <div className="ipa-ending-quiz-top">
                      <span className="ipa-warmup-kicker">
                        Phản xạ 30 giây · Từ {endingQuiz.index + 1}/
                        {endingQuiz.items.length}
                      </span>
                      <span className="pill">
                        Đúng {endingQuiz.correctCount}/
                        {endingQuiz.index + (endingQuiz.picked ? 1 : 0)}
                      </span>
                    </div>
                    <div className="ipa-ending-quiz-prompt">
                      <div>
                        <span className="ipa-ending-quiz-label">
                          Đuôi của từ này đọc là âm nào?
                        </span>
                        <strong className="ipa-ending-quiz-word" lang="en">
                          {activeEndingQuizItem.word}
                        </strong>
                      </div>
                      <div className="ipa-ending-quiz-choices">
                        {activeEndingQuizChoices.map((opt) => {
                          const rightBtn =
                            endingQuiz.picked !== null &&
                            opt === activeEndingQuizItem.answer;
                          const wrongBtn =
                            endingQuiz.picked === opt &&
                            opt !== activeEndingQuizItem.answer;
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={endingQuiz.picked !== null}
                              className={`ipa-ending-choice ${rightBtn ? "is-correct" : wrongBtn ? "is-wrong" : ""}`}
                              onClick={() => answerEndingQuiz(opt)}
                              lang="en"
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {endingQuiz.picked !== null && (
                      <div className="ipa-diag-foot" role="status">
                        <p
                          className={`ipa-diag-feedback ${endingQuiz.picked === activeEndingQuizItem.answer ? "is-correct" : "is-wrong"}`}
                        >
                          {endingQuiz.picked === activeEndingQuizItem.answer ? (
                            <CheckCircle2 size={15} aria-hidden="true" />
                          ) : (
                            <Lightbulb size={15} aria-hidden="true" />
                          )}
                          <span>
                            <strong>
                              {endingQuiz.picked === activeEndingQuizItem.answer
                                ? `Chính xác! ${activeEndingQuizItem.word} ${activeEndingQuizItem.ipa}`
                                : `Đáp án là ${activeEndingQuizItem.answer} (${activeEndingQuizItem.word} ${activeEndingQuizItem.ipa})`}
                            </strong>{" "}
                            — {activeEndingQuizItem.reason}
                          </span>
                        </p>
                        <div className="ipa-warmup-actions">
                          <button
                            type="button"
                            className="button secondary small"
                            onClick={() =>
                              speakText(activeEndingQuizItem.word, 0.75)
                            }
                          >
                            <Volume2 size={13} />
                            Nghe lại
                          </button>
                          <button
                            type="button"
                            className="button primary small"
                            onClick={() =>
                              setEndingQuiz((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      index: prev.index + 1,
                                      picked: null,
                                    }
                                  : null,
                              )
                            }
                          >
                            {endingQuiz.index + 1 >= endingQuiz.items.length
                              ? "Xem kết quả"
                              : "Từ tiếp theo"}
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="ipa-vi-bridge">
              <Lightbulb size={16} aria-hidden="true" />
              <p>
                <strong>Mẹo sờ cổ 3 giây:</strong> {activeEnding.memoryTrick}
              </p>
            </div>

            <div className="ipa-ending-grid">
              {activeEnding.rules.map((rule) => (
                <div key={rule.sound} className="ipa-ending-rule">
                  <div className="ipa-ending-rule-top">
                    <span className="ipa-ending-sound" lang="en">
                      {rule.sound}
                    </span>
                    <span className="ipa-ending-tactile">{rule.tactile}</span>
                  </div>
                  <p className="ipa-ending-when">{rule.when}</p>
                  <div className="ipa-ending-examples">
                    {rule.examples.map((ex) => (
                      <button
                        key={ex.word}
                        type="button"
                        className={`ipa-ending-word ${activeSpokenWord === ex.word ? "is-speaking" : ""}`}
                        onClick={() => speakText(ex.word, speed)}
                      >
                        <Volume2 size={12} aria-hidden="true" />
                        <strong lang="en">{ex.word}</strong>
                        <span lang="en">{ex.ipa}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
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
                rows={2}
                lang="en"
                value={sentence}
                onChange={(event) => {
                  setSentence(event.target.value);
                  if (micOwnerTab === "transcribe") clearRecordingOnly();
                }}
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
                  className={`button secondary small ${wordStepping ? "is-listening" : ""}`}
                  disabled={tokens.length === 0}
                  onClick={speakSentenceWordByWord}
                >
                  {wordStepping ? (
                    <Square size={14} />
                  ) : (
                    <AudioLines size={14} />
                  )}
                  {wordStepping ? "Đang tách từng từ…" : "Đọc tách từng từ"}
                </button>
                <button
                  type="button"
                  className="button secondary small"
                  disabled={!sentence.trim()}
                  onClick={() => {
                    stopWordStep();
                    speakSentenceWithFollow(sentence, 0.75);
                  }}
                >
                  <Volume2 size={15} />
                  Đọc chậm 0.75x
                </button>
                <button
                  type="button"
                  className="button secondary small"
                  disabled={!sentence.trim()}
                  onClick={() => {
                    stopWordStep();
                    speakSentenceWithFollow(sentence, 1);
                  }}
                >
                  <Play size={14} />
                  Đọc tự nhiên 1x
                </button>
                <button
                  type="button"
                  className={`button secondary small ${micRecording ? "is-recording" : ""}`}
                  onClick={toggleMicCheck}
                >
                  {micRecording ? <Square size={14} /> : <Mic size={14} />}
                  {micRecording ? "Dừng ghi âm" : "Tự thu & nghe lại"}
                </button>
                {speechCheckSupported && tokens.length > 0 && (
                  <button
                    type="button"
                    className={`button secondary small ipa-transcribe-wide ${voiceListeningMode === "custom-sentence" ? "is-listening" : ""}`}
                    onClick={startCustomSentenceVoiceCheck}
                  >
                    {voiceListeningMode === "custom-sentence" ? (
                      <Square size={14} />
                    ) : (
                      <Mic size={14} />
                    )}
                    {voiceListeningMode === "custom-sentence"
                      ? "Đang nghe cả câu…"
                      : "Nói thử cả câu để Mây nghe"}
                  </button>
                )}
                {(readingTokenIndex !== null ||
                  wordStepping ||
                  voiceListeningMode === "custom-sentence" ||
                  micRecording) && (
                  <button
                    type="button"
                    className="button ghost small"
                    onClick={() => {
                      stopVoiceCheck();
                      stopWordStep();
                      stopAllSpeech();
                      if (micRecording) mediaRecorderRef.current?.stop();
                    }}
                  >
                    <Square size={13} />
                    Dừng
                  </button>
                )}
              </div>
            </form>

            {customVoiceError && (
              <p
                className="ipa-mic-error"
                style={{ marginTop: 10 }}
                role="alert"
              >
                {customVoiceError}
              </p>
            )}

            {micRecording && (
              <div
                className="ipa-mic-meter"
                style={{ marginTop: 10 }}
                role="status"
                aria-label="Mức âm lượng micro đang thu câu"
              >
                <span className="ipa-live-dot" aria-hidden="true" />
                <span>Đang thu giọng đọc cả câu…</span>
                <span className="ipa-mic-meter-track" aria-hidden="true">
                  <span
                    className="ipa-mic-meter-fill"
                    style={{ width: `${Math.max(8, micLevel)}%` }}
                  />
                </span>
              </div>
            )}

            {customSentenceReview && (
              <div
                className={`ipa-voice-feedback is-${customSentenceReview.status} ipa-sentence-review`}
                role="status"
              >
                {customSentenceReview.status === "matched" ? (
                  <CheckCircle2 size={18} aria-hidden="true" />
                ) : (
                  <Lightbulb size={18} aria-hidden="true" />
                )}
                <div className="ipa-voice-feedback-body">
                  <div className="ipa-fb-head">
                    <strong>{customSentenceReview.headline}</strong>
                    {customSentenceReview.droppedEndingWords.length > 0 && (
                      <span className="ipa-fb-tag is-trap">
                        Rớt âm cuối (
                        {customSentenceReview.droppedEndingWords.length} từ)
                      </span>
                    )}
                  </div>
                  <p className="ipa-fb-line">
                    {customSentenceReview.strengthNote}
                  </p>
                  {customSentenceReview.fixChecklist.length > 0 ? (
                    <ul className="ipa-fb-checklist">
                      {customSentenceReview.fixChecklist.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>{customSentenceReview.guidance}</p>
                  )}
                  {customSentenceReview.missedTokens.length > 0 && (
                    <div className="ipa-focus-retry-row">
                      <span>Chạm để nghe chậm từ cần luyện thêm:</span>
                      {customSentenceReview.missedTokens.map((tok, i) => (
                        <button
                          key={`${tok.clean}-${i}`}
                          type="button"
                          className="ipa-focus-retry-chip"
                          onClick={() => speakText(tok.clean || tok.raw, 0.7)}
                        >
                          <Volume2 size={12} />
                          <span lang="en">{tok.clean}</span>
                          {tok.ipa && <small lang="en">{tok.ipa}</small>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {micUrl && micOwnerTab === "transcribe" && (
              <div className="ipa-mic-playback" style={{ marginTop: 10 }}>
                <div className="ipa-mic-playback-head">
                  <span className="ipa-mic-hint">
                    {tab3AbPhase === "native"
                      ? "1/2 · Mây đang đọc mẫu cả câu (0.75x)…"
                      : tab3AbPhase === "user"
                        ? "2/2 · Đang phát lại giọng của Gùa…"
                        : "Bản tự thu của Gùa — bấm đối chiếu liền kề để nghe rõ nhịp câu:"}
                  </span>
                  <div className="ipa-mic-playback-btns">
                    <button
                      type="button"
                      className={`ipa-ab-btn ${tab3AbPhase ? "is-playing" : ""}`}
                      onClick={playTab3AbCompare}
                    >
                      <ArrowLeftRight size={12} />
                      {tab3AbPhase ? "Đang đối chiếu…" : "Nghe mẫu → Giọng Gùa"}
                    </button>
                    {aiAvailable && (
                      <button
                        type="button"
                        className="ipa-ab-btn ipa-ai-coach-btn"
                        disabled={aiBusy}
                        onClick={() => void runAiAudioCoach("sentence")}
                      >
                        <Sparkles size={12} />
                        {aiBusy ? "AI đang nghe…" : "AI nghe & nhận xét"}
                      </button>
                    )}
                  </div>
                </div>
                <audio
                  ref={tab3MicAudioRef}
                  className="ipa-mic-audio"
                  controls
                  src={micUrl}
                  aria-label="Bản tự đọc câu nói của bạn"
                  onEnded={() => setTab3AbPhase(null)}
                  onError={() => setTab3AbPhase(null)}
                />
                {acousticReview && (
                  <AcousticReviewStrip review={acousticReview} />
                )}
                {aiAskPasscode && (
                  <div className="ipa-ai-passcode-row">
                    <input
                      type="password"
                      className="ipa-ai-passcode-input"
                      value={aiPasscodeDraft}
                      onChange={(e) => setAiPasscodeDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !aiBusy &&
                          aiPasscodeDraft.trim().length >= MIN_PASSCODE_LENGTH
                        ) {
                          e.preventDefault();
                          void runAiAudioCoach("sentence", aiPasscodeDraft);
                        } else if (e.key === "Escape") {
                          setAiAskPasscode(false);
                        }
                      }}
                      placeholder={`Nhập mã chấm AI (≥ ${MIN_PASSCODE_LENGTH} ký tự)`}
                      aria-label="Mã chấm AI của Mây"
                    />
                    <button
                      type="button"
                      className="button primary small"
                      disabled={
                        aiBusy ||
                        aiPasscodeDraft.trim().length < MIN_PASSCODE_LENGTH
                      }
                      onClick={() =>
                        void runAiAudioCoach("sentence", aiPasscodeDraft)
                      }
                    >
                      Nghe &amp; nhận xét
                    </button>
                    <button
                      type="button"
                      className="button ghost small"
                      onClick={() => setAiAskPasscode(false)}
                    >
                      Đóng
                    </button>
                  </div>
                )}
                {aiError && (
                  <p className="ipa-mic-error" role="alert">
                    {aiError}
                  </p>
                )}
                {aiReview && <AiCoachReviewBox review={aiReview} />}
              </div>
            )}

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
                    Âm hay sai ưu tiên trong câu này (
                    {sentenceTrickyPhonemes.length}):
                  </span>
                  <div className="ipa-tricky-summary-list">
                    {(showAllTrickyChips
                      ? sentenceTrickyPhonemes
                      : sentenceTrickyPhonemes.slice(0, 5)
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="ipa-phoneme-jump is-tricky"
                        title={`Xem khẩu hình âm /${item.symbol}/ (${item.anchor.word})`}
                        onClick={() => jumpToPhonemeFromOtherTab(item.id, true)}
                      >
                        /{item.symbol}/ · {item.anchor.word}
                      </button>
                    ))}
                    {sentenceTrickyPhonemes.length > 5 && (
                      <button
                        type="button"
                        className="ipa-mini-reset"
                        onClick={() => setShowAllTrickyChips((prev) => !prev)}
                      >
                        {showAllTrickyChips
                          ? "Thu gọn"
                          : `+${sentenceTrickyPhonemes.length - 5} âm khác`}
                      </button>
                    )}
                    <button
                      type="button"
                      className="ipa-sentence-sprint-btn"
                      onClick={() => {
                        const targetIds = sentenceTrickyPhonemes
                          .slice(0, 3)
                          .map((item) => item.id);
                        setReturnToTranscribe(true);
                        setTab("chart");
                        startDailyWarmup(false, targetIds);
                      }}
                    >
                      <Sparkles size={13} aria-hidden="true" />
                      Luyện nhanh {Math.min(
                        3,
                        sentenceTrickyPhonemes.length,
                      )}{" "}
                      âm khó trong câu này
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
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
                  const isReadingNow = readingTokenIndex === index;
                  const isHeardClearly =
                    customSentenceReview?.matchedIndices.includes(index) ??
                    false;
                  const stress = detectPrimaryStressSyllable(tok.ipa);
                  return (
                    <div
                      key={`${tok.raw}-${index}`}
                      className={`ipa-token-card ${isReadingNow ? "is-reading" : ""} ${isHeardClearly ? "is-heard" : ""}`}
                    >
                      <button
                        type="button"
                        className="ipa-token-word"
                        onClick={() => speakText(tok.clean || tok.raw)}
                      >
                        <strong lang="en">{tok.clean || tok.raw}</strong>
                        {isHeardClearly ? (
                          <Check
                            size={14}
                            className="ipa-token-heard-icon"
                            aria-label="Mây nghe rõ từ này"
                          />
                        ) : (
                          <Volume2 size={13} />
                        )}
                      </button>
                      <div className="ipa-token-ipa-row">
                        <span className="ipa-token-ipa" lang="en">
                          {tok.ipa || "—"}
                        </span>
                        {stress && (
                          <span
                            className="ipa-stress-pill"
                            title={`Từ có ${stress.syllableCount} âm tiết — nhấn rõ vào âm tiết số ${stress.stressedIndex}`}
                          >
                            <span
                              className="ipa-rhythm-dots"
                              aria-hidden="true"
                            >
                              {formatStressPattern(
                                stress.syllableCount,
                                stress.stressedIndex,
                              )}
                            </span>
                            Nhấn âm {stress.stressedIndex}
                          </span>
                        )}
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
                              onClick={() =>
                                jumpToPhonemeFromOtherTab(item.id, true)
                              }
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

          {/* 20 Classic Mispronounced VSTEP Words (Silent letters, swallowed syllables, shifted stress) */}
          <section
            className="panel ipa-traps-card"
            aria-label="20 từ VSTEP người Việt hay đọc sai kinh điển"
          >
            <div className="ipa-endings-head">
              <div>
                <h2>20 từ VSTEP người Việt hay đọc sai kinh điển</h2>
                <p className="help-copy">
                  Những từ gặp rất nhiều khi nói nhưng cực dễ bị bẫy mặt chữ (âm
                  câm, thừa âm tiết, sai trọng âm) — sửa xong là giọng nghe tự
                  nhiên hẳn!
                </p>
              </div>
              <span className="pill">
                Đã luyện {practicedTrapSet.size}/
                {VSTEP_MISPRONOUNCED_WORDS.length} từ
              </span>
            </div>

            <div
              className="ipa-filter-group"
              role="group"
              aria-label="Lọc nhóm từ hay đọc sai"
            >
              {(
                [
                  { id: "all", label: "Tất cả (20)" },
                  { id: "silent", label: "Âm câm (7)" },
                  { id: "swallow", label: "Nuốt âm tiết (7)" },
                  { id: "stress", label: "Sai trọng âm (6)" },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`ipa-mini-pill ${trapFilter === cat.id ? "active" : ""}`}
                  aria-pressed={trapFilter === cat.id}
                  onClick={() => setTrapFilter(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {trapVoiceError && (
              <p className="ipa-mic-error" role="alert">
                {trapVoiceError}
              </p>
            )}

            <div className="ipa-trap-grid">
              {visibleTrapWords.map((item) => {
                const isChecked = practicedTrapSet.has(item.word);
                const isListeningThis =
                  voiceListeningMode === "trap-word" &&
                  trapListeningWord === item.word;
                const speakingNow = activeSpokenWord === item.word;
                const keySound = findIpaById(item.focusPhonemeId);
                const outcomeForThis =
                  trapOutcome?.word === item.word ? trapOutcome.result : null;
                return (
                  <article
                    key={item.word}
                    className={`ipa-trap-item ${isChecked ? "is-practiced" : ""} ${speakingNow ? "is-speaking" : ""}`}
                  >
                    <div className="ipa-trap-top">
                      <div className="ipa-trap-word-meta">
                        <strong lang="en">{item.word}</strong>
                        <span className="ipa-example-ipa" lang="en">
                          {item.ipa}
                        </span>
                        <span
                          className="ipa-stress-pill"
                          title={`Nhịp đọc từ ${item.word}`}
                        >
                          <span className="ipa-rhythm-dots" aria-hidden="true">
                            {item.rhythm}
                          </span>
                        </span>
                      </div>
                      <span className="ipa-trap-vi">{item.meaning}</span>
                    </div>

                    <div className="ipa-trap-compare">
                      <p className="ipa-trap-wrong">
                        <span>Hay nhầm:</span> {item.wrongHabit}
                      </p>
                      <p className="ipa-trap-right">
                        <span>Đọc chuẩn:</span> {item.rightCue}
                      </p>
                    </div>

                    <div className="ipa-trap-actions">
                      <button
                        type="button"
                        className="ipa-trap-btn"
                        onClick={() => speakText(item.word, 0.75)}
                      >
                        <Volume2 size={13} />
                        Nghe chuẩn
                      </button>
                      {speechCheckSupported && (
                        <button
                          type="button"
                          className={`ipa-trap-btn ${isListeningThis ? "is-listening" : ""}`}
                          onClick={() => startTrapWordVoiceCheck(item)}
                        >
                          {isListeningThis ? (
                            <Square size={12} />
                          ) : (
                            <Mic size={13} />
                          )}
                          {isListeningThis ? "Đang nghe…" : "Nói thử"}
                        </button>
                      )}
                      {keySound && (
                        <button
                          type="button"
                          className="ipa-trap-btn"
                          onClick={() =>
                            jumpToPhonemeFromOtherTab(keySound.id, true)
                          }
                        >
                          Mở /{keySound.symbol}/
                        </button>
                      )}
                      <button
                        type="button"
                        className={`ipa-trap-check ${isChecked ? "active" : ""}`}
                        aria-pressed={isChecked}
                        onClick={() => toggleTrapWordPracticed(item.word)}
                      >
                        <Check size={12} strokeWidth={3} />
                        {isChecked ? "Đã nhớ" : "Đánh dấu nhớ"}
                      </button>
                    </div>

                    {outcomeForThis && (
                      <VoiceFeedbackCard outcome={outcomeForThis} compact />
                    )}
                  </article>
                );
              })}
            </div>

            {trapFilter === "all" &&
              filteredTrapWords.length > visibleTrapWords.length && (
                <div className="ipa-trap-more">
                  <button
                    type="button"
                    className="button secondary small"
                    onClick={() => setShowAllTraps(true)}
                  >
                    Xem đủ {VSTEP_MISPRONOUNCED_WORDS.length} từ hay đọc sai
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}
          </section>
        </div>
      )}
    </div>
  );
}
