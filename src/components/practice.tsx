"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Lightbulb,
  Search,
  Sparkles,
  BadgeCheck,
} from "lucide-react";
import {
  lessons,
  skillNames,
  type Lesson,
  type Question,
  type Skill,
} from "@/lib/content";
import {
  nextPlanned,
  nextStep,
  objectiveInsights,
  insightAdvice,
  scoreAnswers,
  searchFold,
  wordCount,
  type Attempt,
  type Confidence,
  type NextStep,
} from "@/lib/learning";
import { provenanceFor, provenanceLabel } from "@/lib/provenance";
import {
  criteriaFor,
  selfCheckLevels,
  SELF_CHECK_DISCLAIMER,
} from "@/lib/criteria";
import { useStudy } from "./study-provider";
import { SkillIcon } from "./icons";
import { AudioPlayer, Recorder } from "./audio-tools";
import { deleteRecording, getRecording, saveRecording } from "@/lib/recordings";
import { attemptGradeId } from "@/lib/grades";
import { readQuizDraft } from "@/lib/quiz-draft";
import { lessonQuestionPlace, lessonWholePlace } from "@/lib/note-anchors";
import {
  draftWork,
  setDraftScratch,
  takeDraftWork,
  toggleAttemptMark,
  toggleDraftMark,
} from "@/lib/work";
import { applyChange } from "./apply-change";
import { GradePanel } from "./grade-panel";
import { LessonSpeakingGrade } from "./speaking-grade-panel";
import { AiGradeHint } from "./grade-parts";
import { MarkablePassage } from "./marked-text";
import { QuestionNotes } from "./note-box";
import { SCRATCH_HINTS } from "./paper-work";
import { HighlightNotes, ScratchPad, ScratchReview } from "./scratch-pad";
const VI_SKILL_KEYWORDS: Record<Skill, string> = {
  listening: "nghe",
  reading: "doc",
  writing: "viet",
  speaking: "noi",
};

export function PracticeLibrary() {
  const params = useSearchParams();
  const initial = params.get("skill");
  const [skill, setSkill] = useState(
    initial && ["listening", "reading", "writing", "speaking"].includes(initial)
      ? initial
      : "all",
  );
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  // With 42 lessons, "which ones have I not done yet" stopped being something
  // the eye can answer from a grid of cards.
  const [status, setStatus] = useState<"all" | "new" | "done">("all");
  const { state } = useStudy();
  const met = new Set(state.attempts.map((attempt) => attempt.lessonId));
  const unseen = lessons.filter((lesson) => !met.has(lesson.id)).length;
  const queryWords = searchFold(query).split(" ").filter(Boolean);
  const filtered = lessons.filter((l) => {
    if (skill !== "all" && l.skill !== skill) return false;
    if (level !== "all" && l.level !== level) return false;
    if (status !== "all" && (status === "new" ? met.has(l.id) : !met.has(l.id)))
      return false;
    if (!queryWords.length) return true;
    const baseText = searchFold(
      `${l.title} ${l.topic} ${l.subtitle} ${l.part} ${skillNames[l.skill]} ${VI_SKILL_KEYWORDS[l.skill]}`,
    );
    const haystack = /\bcafe\b|\bcoffee\b/.test(baseText)
      ? `${baseText} ca phe quan ca phe`
      : baseText;
    return queryWords.every((word) => haystack.includes(word));
  });
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow" lang="en">
            <BookOpen size={15} />
            PRACTICE MAKES PROGRESS
          </div>
          <h1>Mỗi kỹ năng, một chút vững vàng.</h1>
          <p>Chọn một bài vừa sức. Học chậm cũng được, miễn là mình hiểu.</p>
        </div>
        <span className="pill">
          {lessons.length} bài tự biên soạn
          {unseen ? ` · còn ${unseen} bài chưa học` : " · đã học hết"}
        </span>
      </div>
      <div className="filters practice-filters-primary">
        <div className="filter-group">
          {(
            ["all", "listening", "reading", "writing", "speaking"] as const
          ).map((s) => (
            <button
              type="button"
              className={`filter ${skill === s ? "active" : ""}`}
              onClick={() => setSkill(s)}
              key={s}
              aria-pressed={skill === s}
            >
              {s === "all" ? "Tất cả" : skillNames[s]}
            </button>
          ))}
        </div>
        <input
          className="search-input"
          aria-label="Tìm bài học"
          placeholder="Tìm chủ đề, bài học…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="filters practice-filters-secondary">
        <div className="filter-group">
          {(
            [
              ["all", "Tất cả bài"],
              ["new", "Chưa học"],
              ["done", "Đã học"],
            ] as const
          ).map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={`filter ${status === value ? "active" : ""}`}
              onClick={() => setStatus(value)}
              aria-pressed={status === value}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="inline-select">
          <span>Mức bài</span>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            aria-label="Mức bài"
          >
            <option value="all">B1 và B2</option>
            <option>B1</option>
            <option>B2</option>
          </select>
        </label>
      </div>
      {filtered.length ? (
        <div className="lesson-grid">
          {filtered.map((l) => {
            const done = state.attempts.some((a) => a.lessonId === l.id);
            return (
              <Link
                className="lesson-card"
                href={`/practice/${l.id}`}
                key={l.id}
              >
                <div className="card-top">
                  <SkillIcon skill={l.skill} />
                  <span className="pill">
                    {l.level} · {l.topic}
                  </span>
                </div>
                <div className="lesson-kicker">
                  {skillNames[l.skill]} · {l.part}
                </div>
                <h2 lang="en">{l.title}</h2>
                <p>{l.subtitle}</p>
                <div className="card-bottom">
                  <span>
                    {done
                      ? "✓ Đã khám phá"
                      : `${l.minutes} phút · ${l.questions.length ? `${l.questions.length} câu` : "Thực hành"}`}
                  </span>
                  <ArrowRight size={16} />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={32} />
          <h2>Chưa có bài phù hợp</h2>
          <p>Thử một từ khóa ngắn hơn hoặc đổi bộ lọc nhé.</p>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              setQuery("");
              setSkill("all");
              setLevel("all");
              setStatus("all");
            }}
          >
            Xoá bộ lọc
          </button>
        </div>
      )}
      <p className="help-copy">
        Bài ngắn phục vụ học kỹ năng, không phải đề thi chính thức. Mức B1/B2 là
        mức biên soạn dự kiến, chưa được chuẩn hoá bằng khảo thí.
      </p>
    </div>
  );
}
export function QuestionCard({
  question,
  index,
  chosen,
  submitted,
  onChoose,
  confidence,
  onConfidence,
  skill,
  step,
  notes: noteBox,
}: {
  question: Question;
  index: number;
  chosen?: number;
  submitted: boolean;
  onChoose: (value: number) => void;
  confidence?: Confidence;
  onConfidence?: (value: Confidence) => void;
  skill?: Skill;
  /** One concrete thing to do about this question, shown only when wrong. */
  step?: NextStep;
  /** Her own notes on the question; shown only once the answer is known. */
  notes?: React.ReactNode;
}) {
  const notes = question.optionNotes;
  const others = notes
    ? notes
        .map((note, option) => ({ note, option }))
        .filter(
          (item) => item.option !== question.answer && item.option !== chosen,
        )
    : [];
  return (
    <fieldset className="question">
      <legend>
        {index + 1}. <span lang="en">{question.text}</span>
      </legend>
      {question.options.map((option, i) => (
        <label
          key={i}
          className={`option ${chosen === i ? "chosen" : ""} ${submitted && i === question.answer ? "correct" : ""} ${submitted && chosen === i && i !== question.answer ? "wrong" : ""}`}
        >
          <input
            type="radio"
            name={question.id}
            value={i}
            checked={chosen === i}
            disabled={submitted}
            onChange={() => onChoose(i)}
          />
          <span>
            <strong style={{ fontWeight: 500 }}>{"ABCD"[i]}.</strong>{" "}
            <span lang="en">{option}</span>
          </span>
        </label>
      ))}
      {onConfidence && chosen !== undefined && !submitted && (
        <div
          className="confidence-check"
          role="group"
          aria-label={`Mức độ chắc chắn cho câu ${index + 1}`}
        >
          <span>Bạn chắc đến đâu?</span>
          <div>
            {(
              [
                ["guess", "Đoán"],
                ["unsure", "Chưa chắc"],
                ["sure", "Rất chắc"],
              ] as const
            ).map(([value, label]) => (
              <button
                type="button"
                key={value}
                className={confidence === value ? "selected" : ""}
                aria-pressed={confidence === value}
                onClick={() => onConfidence(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {submitted && (
        <div className="explanation">
          <strong>
            {chosen === question.answer
              ? "Chính xác."
              : chosen === undefined
                ? "Bạn chưa chọn đáp án."
                : "Mình xem lại một chút nhé."}
          </strong>{" "}
          {question.explanation}
        </div>
      )}
      {submitted && question.evidence && (
        <div className="evidence-block">
          <span className="panel-label">
            {skill === "listening"
              ? "CÂU NÓI QUYẾT ĐỊNH ĐÁP ÁN"
              : "CÂU TRONG BÀI QUYẾT ĐỊNH ĐÁP ÁN"}
          </span>
          <q lang="en">{question.evidence}</q>
          {skill === "listening" && (
            <AudioPlayer
              text={question.evidence}
              variant="inline"
              allowSpeed={false}
              label="Nghe lại câu này"
            />
          )}
        </div>
      )}
      {submitted && notes && (
        <div className="option-notes">
          {chosen !== undefined && chosen !== question.answer && (
            <p>
              <strong>Vì sao {"ABCD"[chosen]} chưa đúng:</strong>{" "}
              {notes[chosen]}
            </p>
          )}
          <p>
            <strong>Vì sao {"ABCD"[question.answer]} đúng:</strong>{" "}
            {notes[question.answer].replace(/^Đúng:\s*/, "")}
          </p>
          {others.length > 0 && (
            <details>
              <summary>Phân tích các phương án còn lại</summary>
              <ul className="tips-list">
                {others.map((item) => (
                  <li key={item.option}>
                    <strong>{"ABCD"[item.option]}.</strong> {item.note}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      {submitted && step && chosen !== question.answer && (
        <p className="next-step">
          <strong>Bước tiếp theo:</strong> {step.text}{" "}
          <Link className="text-link" href={step.href}>
            {step.label}
            <ArrowRight size={15} />
          </Link>
        </p>
      )}
      {submitted && noteBox}
    </fieldset>
  );
}
export function PracticeSession({ lesson }: { lesson: Lesson }) {
  const { state, update, addAttempt, toast } = useStudy();
  const [result, setResult] = useState<Attempt | null>(null);
  const draft = readQuizDraft(state.drafts[`quiz:${lesson.id}`], lesson);
  const answers = result?.answers ?? draft.answers;
  const confidence = result?.confidence ?? draft.confidence;
  const seconds = result?.seconds ?? draft.seconds;
  const [selfCheck, setSelfCheck] = useState<Record<string, number>>({});
  const [takeSavedAt, setTakeSavedAt] = useState(0);
  // The microphone is on, or the take is still being written to the device.
  const [recorderBusy, setRecorderBusy] = useState(false);
  // Without a microphone every Speaking lesson stays unfinished for ever, keeps
  // its "never practised" bonus and holds a slot in the daily plan. Answering
  // out loud is still practice; the session is filed, just with no take.
  const [withoutRecording, setWithoutRecording] = useState(false);
  // A take counts only if it was captured after the last session already filed
  // for this lesson, so an old recording cannot be submitted again as new work.
  const lastFiled = state.attempts
    .filter((a) => a.lessonId === lesson.id)
    .reduce((latest, a) => Math.max(latest, Date.parse(a.date)), 0);
  const hasRecording = takeSavedAt > lastFiled;
  const text = state.drafts[lesson.id] ?? "";
  // What was jotted and highlighted: in the lesson's draft while it is open,
  // on the filed attempt once it is done.
  const filed = result
    ? (state.attempts.find((entry) => entry.id === result.id) ?? result)
    : undefined;
  const worked = filed ?? draftWork(state, lesson.id);
  const scratch = worked.scratch?.main ?? "";
  const toggleSentence = (sentence: number) =>
    applyChange(update, (s) =>
      result
        ? toggleAttemptMark(s, result.id, "text", lesson.text, sentence)
        : toggleDraftMark(s, lesson.id, "text", lesson.text, sentence),
    )?.error;
  const started = useRef(0);
  const lock = useRef(false);
  /** Active seconds counted since the last write to the stored draft. */
  const pending = useRef(0);
  // The seconds counted but not yet written, mirrored so the clock on screen
  // moves every second instead of every ten.
  const [unwritten, setUnwritten] = useState(0);
  const flush = useCallback(() => {
    const elapsed = pending.current;
    if (!elapsed) return;
    pending.current = 0;
    setUnwritten(0);
    update((s) => {
      const current = readQuizDraft(s.drafts[`quiz:${lesson.id}`], lesson);
      return {
        ...s,
        drafts: {
          ...s.drafts,
          [`quiz:${lesson.id}`]: JSON.stringify({
            ...current,
            contentVersion: lesson.version,
            seconds: Math.min(18000, current.seconds + elapsed),
          }),
        },
      };
    });
  }, [lesson, update]);
  const [error, setError] = useState("");
  // What is left of today's plan, asked only once a lesson is filed: the end of
  // a lesson is when "what now?" comes back.
  const upNext = result ? nextPlanned(state, lesson.id) : null;
  const insights = result?.total
    ? objectiveInsights(lesson.questions, result.answers, result.confidence)
    : null;
  useEffect(() => {
    started.current = Date.now();
    const activity = () => {
      started.current = Date.now();
    };
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    window.addEventListener("scroll", activity, true);
    const t = setInterval(() => {
      if (
        !document.hidden &&
        !lock.current &&
        Date.now() - started.current < 120000
      )
        pending.current += 1;
      setUnwritten(pending.current);
      // Every stored second used to cost a full read, parse and validation of
      // the whole profile. The count is kept in memory and written in batches;
      // leaving the page flushes whatever has not been written yet.
      if (pending.current >= 10) flush();
    }, 1000);
    const leave = () => flush();
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", leave);
    return () => {
      clearInterval(t);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", leave);
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
      window.removeEventListener("scroll", activity, true);
      flush();
    };
  }, [lesson, update, flush]);
  const criteria = criteriaFor(lesson);
  const provenance = provenanceFor(lesson.id);
  async function submit() {
    if (lock.current) return;
    setError("");
    if (
      lesson.questions.length &&
      lesson.questions.some((q) => answers[q.id] === undefined)
    ) {
      setError(
        "Bạn còn câu chưa trả lời. Chọn đáp án cho từng câu trước khi xem kết quả nhé.",
      );
      return;
    }
    if (
      lesson.questions.length &&
      lesson.questions.some((q) => confidence[q.id] === undefined)
    ) {
      setError(
        "Chọn mức độ chắc chắn cho từng câu để Mây nhận ra phần Gùa đang hiểu nhầm và xếp lịch ôn đúng hơn.",
      );
      return;
    }
    if (lesson.skill === "writing" && wordCount(text) < 10) {
      setError("Hãy viết ít nhất một đoạn ngắn (10 từ) trước khi hoàn thành.");
      return;
    }
    if (lesson.skill === "speaking" && recorderBusy) {
      setError(
        "Bản ghi chưa xong: bấm “Dừng ghi âm” và đợi một chút để bản ghi được lưu, rồi hoàn thành buổi luyện.",
      );
      return;
    }
    if (lesson.skill === "speaking" && !hasRecording && !withoutRecording) {
      setError(
        "Ghi âm câu trả lời trước khi hoàn thành để có thể nghe lại và cải thiện nhé. Nếu thiết bị không ghi âm được, hãy đánh dấu ô bên dưới phần ghi âm.",
      );
      return;
    }
    if (
      criteria &&
      criteria.items.some((item) => selfCheck[item.id] === undefined)
    ) {
      setError(
        "Chấm cho mình từng tiêu chí trong phần tự kiểm tra trước khi hoàn thành nhé. Đây là tự đánh giá, không phải điểm chấm.",
      );
      return;
    }
    const a: Attempt = {
      id: crypto.randomUUID(),
      lessonId: lesson.id,
      skill: lesson.skill,
      date: new Date().toISOString(),
      answers,
      confidence,
      ...scoreAnswers(lesson.id, answers),
      // Seconds counted since the last batch write belong to this session too.
      seconds: Math.min(18000, seconds + pending.current),
      text: lesson.skill === "writing" ? text : undefined,
      selfCheck: criteria ? selfCheck : undefined,
      ...(worked.scratch ? { scratch: worked.scratch } : {}),
      ...(worked.marks ? { marks: worked.marks } : {}),
    };
    lock.current = true;
    if (lesson.skill === "speaking" && hasRecording) {
      try {
        const stored = await getRecording(lesson.id);
        if (!stored) throw Error("missing");
        await saveRecording(a.id, stored.blob);
        a.recordingId = a.id;
        // The draft copy has done its job. Leaving it behind kept two copies
        // of the same audio on the device — measured at 33 KB for a single
        // two-second take — and the spare one can never be filed again,
        // because a take only counts if it was captured after the last
        // session filed for this lesson.
        await deleteRecording(lesson.id).catch(() => {});
      } catch {
        lock.current = false;
        setError(
          "Chưa lưu được bản ghi vào lịch sử. Tải bản ghi xuống, kiểm tra dung lượng thiết bị rồi thử lại.",
        );
        return;
      }
    }
    // Only once the attempt is really filed: a failed save above returns to a
    // session whose counted seconds must still be there.
    pending.current = 0;
    setUnwritten(0);
    addAttempt(a);
    setResult(a);
    update((s) => {
      // The scratch page and highlights are now on the attempt.
      const cleared = takeDraftWork(s, lesson.id).state;
      return {
        ...cleared,
        drafts: { ...cleared.drafts, [`quiz:${lesson.id}`]: "" },
      };
    });
    toast(`Đã lưu buổi học. Một bước tiến nhỏ của ${state.profile.name}!`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function retry() {
    lock.current = false;
    pending.current = 0;
    setUnwritten(0);
    setResult(null);
    update((s) => ({
      ...s,
      drafts: { ...s.drafts, [`quiz:${lesson.id}`]: "" },
    }));
    setError("");
    setSelfCheck({});
    setWithoutRecording(false);
    started.current = Date.now();
  }
  return (
    <div className="page">
      <Link className="back-link" href="/practice">
        <ArrowLeft size={15} />
        Về kho bài học
      </Link>
      <div className="study-header">
        <div>
          <div className="eyebrow">
            {skillNames[lesson.skill]} · {lesson.part} · {lesson.level}
          </div>
          <h1 lang="en">{lesson.title}</h1>
          <p>{lesson.subtitle}</p>
          <p className="provenance">
            <BadgeCheck size={13} />
            {provenanceLabel(provenance)} · {provenance.author}
          </p>
        </div>
        <span className="timer" role="timer" aria-live="off">
          <Clock3 size={16} />
          {Math.floor((seconds + unwritten) / 60)}:
          {String((seconds + unwritten) % 60).padStart(2, "0")}
          <span className="muted" style={{ fontSize: 11 }}>
            {" "}
            / {lesson.minutes} phút gợi ý
          </span>
        </span>
      </div>
      {result && (
        <div className="result-banner">
          <span className="result-score">
            {result.total ? (
              `${result.correct}/${result.total}`
            ) : (
              <CheckCircle2 size={35} />
            )}
          </span>
          <div>
            <h2>
              {result.total
                ? result.correct === result.total
                  ? "Một bài luyện thật vững vàng!"
                  : "Mỗi lỗi sai là một điều mình vừa học."
                : `${state.profile.name} đã dành thời gian để luyện tập.`}
            </h2>
            <p>
              {result.total
                ? "Đây là kết quả bài ngắn, không quy đổi thành điểm VSTEP. Câu sai đã vào sổ tay."
                : "Đã lưu bài làm và phần tự kiểm tra. Chưa có điểm chấm cho bài này."}
              {!result.total &&
                (lesson.skill === "writing" || lesson.skill === "speaking") && (
                  <AiGradeHint />
                )}
            </p>
            <div className="result-actions">
              {upNext?.next && (
                <Link
                  className="button primary small"
                  href={`/practice/${upNext.next.id}`}
                >
                  Bài tiếp theo hôm nay
                  <ArrowRight size={14} />
                </Link>
              )}
              <Link
                className={`button small ${upNext?.next ? "secondary" : "primary"}`}
                href={result.total ? "/mistakes" : "/progress"}
              >
                {result.total ? "Mở sổ tay lỗi sai" : "Xem lịch sử"}
                <ArrowRight size={14} />
              </Link>
              <button
                type="button"
                className="button secondary small"
                onClick={retry}
              >
                Luyện lại
              </button>
            </div>
            {upNext && (
              <p className="help-copy">
                {upNext.next ? (
                  <>
                    <span lang="en">{upNext.next.title}</span> ·{" "}
                    {upNext.next.minutes} phút. Hôm nay còn {upNext.remaining}{" "}
                    bài trong kế hoạch.
                  </>
                ) : (
                  `Kế hoạch hôm nay đã xong. Nghỉ một chút cũng là học.`
                )}{" "}
                {!upNext.next && (
                  <Link className="text-link" href="/">
                    Về góc học hôm nay
                  </Link>
                )}
              </p>
            )}
          </div>
        </div>
      )}
      {result && lesson.skill === "writing" && (
        <GradePanel
          id={attemptGradeId(result.id)}
          task={lesson.part.includes("2") ? 2 : 1}
          slotId={lesson.id}
          prompt={lesson.text}
          text={result.text ?? ""}
          samples={lesson.sample ? [lesson.sample] : undefined}
        />
      )}
      {result && lesson.skill === "speaking" && (
        <LessonSpeakingGrade lesson={lesson} attemptId={result.id} />
      )}
      {insights && (
        <section
          className="panel learning-insights"
          aria-labelledby="insight-title"
        >
          <div className="panel-heading">
            <div>
              <span className="panel-label">PHẢN HỒI CÁ NHÂN</span>
              <h2 id="insight-title">Mình vừa học được gì?</h2>
            </div>
            <span className="pill">Theo dạng câu & độ chắc chắn</span>
          </div>
          <div className="insight-summary">
            <div>
              <strong>{insights.secureCorrect}</strong>
              <span>Đúng và rất chắc</span>
            </div>
            <div>
              <strong>{insights.fragileCorrect}</strong>
              <span>Đúng nhưng còn phân vân</span>
            </div>
            <div className={insights.confidentErrors ? "needs-attention" : ""}>
              <strong>{insights.confidentErrors}</strong>
              <span>Sai dù đã rất chắc</span>
            </div>
          </div>
          <div className="tag-breakdown" aria-label="Kết quả theo dạng câu hỏi">
            {insights.byTag.map((item) => (
              <div key={item.tag}>
                <span>{item.tag}</span>
                <strong>
                  {item.correct}/{item.total}
                </strong>
                <span
                  className="tag-meter"
                  aria-hidden="true"
                  style={
                    {
                      "--score": `${Math.round((item.correct / item.total) * 100)}%`,
                    } as React.CSSProperties
                  }
                />
              </div>
            ))}
          </div>
          <p className="help-copy">{insightAdvice(insights)}</p>
        </section>
      )}
      {result && (
        <section className="panel" aria-label="Ghi chú về cả bài">
          <h2>Ghi chú về cả bài</h2>
          <QuestionNotes place={lessonWholePlace(lesson)} noun="cả bài này" />
        </section>
      )}
      <div className="practice-layout">
        <div
          className={`practice-side ${
            lesson.skill === "reading" ||
            (lesson.skill === "listening" && Boolean(result))
              ? "passage-side"
              : lesson.skill === "listening"
                ? "audio-side"
                : ""
          }`}
        >
          <div
            className="panel reading-panel"
            tabIndex={0}
            role="region"
            aria-label="Ngữ liệu và hướng dẫn bài học"
          >
            <div className="panel-label" lang="en">
              {lesson.skill === "reading"
                ? "READ THE PASSAGE"
                : lesson.skill === "listening"
                  ? "LISTEN CAREFULLY"
                  : "YOUR TASK"}
            </div>
            {lesson.skill === "listening" ? (
              <>
                <AudioPlayer text={lesson.text} />
                {result && (
                  <details open>
                    <summary>Bản chép lời</summary>
                    <MarkablePassage
                      text={lesson.text}
                      className="passage"
                      marks={worked.marks?.text}
                      onToggle={toggleSentence}
                    />
                  </details>
                )}
              </>
            ) : (
              <MarkablePassage
                text={lesson.text}
                className="passage"
                marks={worked.marks?.text}
                onToggle={toggleSentence}
              />
            )}
            {result && (
              <>
                <HighlightNotes
                  text={lesson.text}
                  marks={worked.marks?.text}
                  place={lessonWholePlace(lesson)}
                />
                <ScratchReview
                  text={scratch}
                  place={lessonWholePlace(lesson)}
                />
              </>
            )}
            {lesson.tips.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <div className="section-title" style={{ marginBottom: 0 }}>
                  <Lightbulb size={18} />
                  <h2 className="heading-small">Một gợi ý nhỏ</h2>
                </div>
                <ul className="tips-list">
                  {lesson.tips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {/* Outside the panel's own scroll: a page that sits below the end of
              a long passage is a page nobody finds. */}
          {!result && (
            <ScratchPad
              value={scratch}
              onChange={(value) =>
                applyChange(update, (s) =>
                  setDraftScratch(s, lesson.id, "main", value),
                )?.error
              }
              label={
                lesson.skill === "listening"
                  ? "Nháp khi nghe"
                  : lesson.skill === "reading"
                    ? "Nháp khi đọc"
                    : "Dàn ý"
              }
              placeholder={SCRATCH_HINTS[lesson.skill]}
              defaultOpen={lesson.skill === "reading" ? undefined : true}
            />
          )}
        </div>
        <div>
          {lesson.questions.map((q, i) => (
            <QuestionCard
              key={q.id}
              question={q}
              index={i}
              chosen={answers[q.id]}
              submitted={Boolean(result)}
              skill={lesson.skill}
              confidence={confidence[q.id]}
              // The suggestion reads the history as it was before this
              // session was filed, so it never cites the attempt she is
              // looking at as evidence about herself.
              step={
                result
                  ? nextStep(state, q, lesson.id, confidence[q.id])
                  : undefined
              }
              notes={
                result ? (
                  <QuestionNotes place={lessonQuestionPlace(lesson, q)} />
                ) : undefined
              }
              onChoose={(value) => {
                update((s) => {
                  const current = readQuizDraft(
                    s.drafts[`quiz:${lesson.id}`],
                    lesson,
                  );
                  return {
                    ...s,
                    drafts: {
                      ...s.drafts,
                      [`quiz:${lesson.id}`]: JSON.stringify({
                        contentVersion: lesson.version,
                        answers: { ...current.answers, [q.id]: value },
                        // "How sure are you?" was about the earlier answer; a
                        // different answer has to be rated again.
                        confidence:
                          current.answers[q.id] === value
                            ? current.confidence
                            : Object.fromEntries(
                                Object.entries(current.confidence).filter(
                                  ([id]) => id !== q.id,
                                ),
                              ),
                        seconds: current.seconds,
                      }),
                    },
                  };
                });
              }}
              onConfidence={(value) => {
                update((s) => {
                  const current = readQuizDraft(
                    s.drafts[`quiz:${lesson.id}`],
                    lesson,
                  );
                  return {
                    ...s,
                    drafts: {
                      ...s.drafts,
                      [`quiz:${lesson.id}`]: JSON.stringify({
                        contentVersion: lesson.version,
                        answers: current.answers,
                        confidence: { ...current.confidence, [q.id]: value },
                        seconds: current.seconds,
                      }),
                    },
                  };
                });
              }}
            />
          ))}
          {lesson.skill === "writing" && (
            <>
              <textarea
                className="writing-area"
                aria-label="Bài viết của bạn"
                lang="en"
                placeholder="Start with one sentence. The rest will follow…"
                value={text}
                readOnly={Boolean(result)}
                maxLength={30000}
                onChange={(e) =>
                  update((s) => ({
                    ...s,
                    drafts: { ...s.drafts, [lesson.id]: e.target.value },
                  }))
                }
              />
              <div className="editor-status">
                <span>
                  {wordCount(text)} / {lesson.minWords} từ tối thiểu
                </span>
                <span>Nháp được lưu trên thiết bị</span>
              </div>
              {wordCount(text) > 0 &&
                wordCount(text) < (lesson.minWords ?? 0) && (
                  <p className="help-copy">
                    Còn thiếu {(lesson.minWords ?? 0) - wordCount(text)} từ so
                    với yêu cầu đề. Bạn vẫn có thể lưu một bài đang tập viết.
                  </p>
                )}
            </>
          )}
          {lesson.skill === "speaking" && (
            <section className="panel">
              <h2>Giọng nói của mình</h2>
              <Recorder
                id={lesson.id}
                onBusy={setRecorderBusy}
                onReady={(take) =>
                  setTakeSavedAt(take.ready ? take.savedAt : 0)
                }
              />
              {!hasRecording && (
                <label className="without-recording">
                  <input
                    type="checkbox"
                    checked={withoutRecording}
                    disabled={Boolean(result)}
                    onChange={(e) => setWithoutRecording(e.target.checked)}
                  />
                  <span>
                    Thiết bị này không ghi âm được. Mình đã trả lời thành tiếng
                    và muốn lưu buổi luyện mà không kèm bản ghi — sẽ không có gì
                    để nghe lại.
                  </span>
                </label>
              )}
            </section>
          )}
          {!lesson.questions.length && criteria && (
            <section className="panel self-check" style={{ marginTop: 20 }}>
              <div className="section-heading">
                <div>
                  <h2>{criteria.title}</h2>
                  <p>{SELF_CHECK_DISCLAIMER}</p>
                </div>
              </div>
              <ul className="criteria-list">
                {criteria.items.map((item) => (
                  <li key={item.id}>
                    <strong>{item.label}</strong>
                    <span>{item.question}</span>
                    <small>{item.look}</small>
                    <div
                      className="criteria-levels"
                      role="group"
                      aria-label={item.label}
                    >
                      {selfCheckLevels.map((level) => (
                        <button
                          type="button"
                          key={level.value}
                          disabled={Boolean(result)}
                          aria-pressed={selfCheck[item.id] === level.value}
                          className={`filter ${selfCheck[item.id] === level.value ? "active" : ""}`}
                          onClick={() =>
                            setSelfCheck((prev) => ({
                              ...prev,
                              [item.id]: level.value,
                            }))
                          }
                        >
                          {level.label}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
              {lesson.sample && (
                <details>
                  <summary>
                    {lesson.skill === "speaking"
                      ? "Xem một câu trả lời mẫu và đối chiếu từng tiêu chí"
                      : "Đọc bài mẫu và đối chiếu từng tiêu chí"}
                  </summary>
                  <div className="passage" lang="en">
                    {lesson.sample}
                  </div>
                  {lesson.skill === "speaking" && (
                    <Link
                      href={`/ipa?tab=transcribe&sentence=${encodeURIComponent(
                        lesson.sample
                          .replace(/\s+/g, " ")
                          .trim()
                          .split(/(?<=[.!?])\s+/)
                          .slice(0, 2)
                          .join(" ")
                          .slice(0, 200),
                      )}`}
                      className="text-link"
                      prefetch={false}
                      style={{ marginTop: 10, display: "inline-flex" }}
                    >
                      Luyện phát âm &amp; xem IPA câu mẫu ở Bảng IPA
                      <ArrowRight size={14} />
                    </Link>
                  )}
                  <p className="help-copy">
                    {lesson.skill === "speaking"
                      ? "Câu trả lời mẫu tự biên soạn, viết theo lối nói chứ không phải văn viết. Đây là một cách trả lời để đối chiếu, không phải đáp án duy nhất hay bài được giám khảo chứng nhận."
                      : "Bài mẫu tự biên soạn để đối chiếu cách triển khai, không phải đáp án duy nhất hay bài được giám khảo chứng nhận."}
                  </p>
                </details>
              )}
            </section>
          )}
          {error && (
            <p className="notice error" role="alert" style={{ marginTop: 15 }}>
              {error}
            </p>
          )}
          {!result && (
            <div className="answer-submit">
              <p role="status" aria-live="polite">
                {lesson.questions.length
                  ? `${Object.keys(answers).length}/${lesson.questions.length} câu đã trả lời · ${Object.keys(confidence).length}/${lesson.questions.length} mức chắc chắn`
                  : "Một lần thực hành là một lần tiến bộ."}
              </p>
              <button type="button" className="button primary" onClick={submit}>
                {lesson.questions.length
                  ? "Xem kết quả"
                  : "Hoàn thành buổi luyện"}
                <Sparkles size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
