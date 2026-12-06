"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Headphones,
  Timer,
} from "lucide-react";
import { useStudy } from "./study-provider";
import {
  advanceExam,
  examMinutes,
  getExamStages,
  matchingActiveExam,
  nextStep,
  recordAttempt,
  wordCount,
  type ExamSession,
} from "@/lib/learning";
import { allLessons as lessons } from "@/lib/full-exam-content";
import { SkillIcon } from "./icons";
import { GradePanel } from "./grade-panel";
import { useAvailable } from "./grade-parts";
import { WritingTotal } from "./writing-total";
import { ExamSpeakingGrade } from "./speaking-grade-panel";
import { attemptGradeId } from "@/lib/grades";
import { AudioPlayer, Recorder } from "./audio-tools";
import { QuestionCard } from "./practice";
import { QuestionNotes } from "./note-box";
import { lessonQuestionPlace, lessonWholePlace } from "@/lib/note-anchors";
import { setExamScratch, toggleExamMark } from "@/lib/work";
import { applyChange } from "./apply-change";
import { MarkablePassage } from "./marked-text";
import { SCRATCH_HINTS } from "./paper-work";
import { HighlightNotes, ScratchPad, ScratchReview } from "./scratch-pad";
export function ExamPage() {
  const { state, update } = useStudy();
  const aiAvailable = useAvailable();
  const [now, setNow] = useState(() => Date.now());
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"mini" | "full" | "full2">("mini");
  const [wrongOnly, setWrongOnly] = useState(false);
  const exam = state.exam;
  const examLessons = exam?.lessonSnapshots ?? lessons;
  const examStages = exam?.stagePlan ?? getExamStages(exam?.mode ?? mode);
  const sitting = exam?.mode ?? mode;
  /** Task 2 is the second writing lesson of the paper, not a fixed id. */
  const isTask2 = (lessonId: string) =>
    examStages.some(
      (stage) =>
        stage.skill === "writing" && stage.lessonIds.indexOf(lessonId) === 1,
    );
  const full = sitting !== "mini";
  // The second paper shares nothing with the first, so its warning differs.
  const paper2 = sitting === "full2";
  const deadline = exam && !exam.finished ? exam.deadline : 0;
  useEffect(() => {
    const tick = () => {
      const time = Date.now();
      setNow(time);
      // The clock only has to redraw every second; the stored profile changes
      // once a part runs out. Calling update anyway would re-validate the whole
      // history every second, which a phone feels long before a laptop does.
      if (!deadline || time < deadline) return;
      update((s) =>
        s.exam && !s.exam.finished && time >= s.exam.deadline
          ? advanceExam(s, time)
          : s,
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [update, deadline]);
  const examInProgress = Boolean(exam && !exam.finished);
  useEffect(() => {
    if (!examInProgress) return;
    const leave = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [examInProgress]);
  function start(time: number) {
    update((s) =>
      s.exam
        ? s
        : {
            ...s,
            exam: {
              id: crypto.randomUUID(),
              mode,
              startedAt: time,
              stage: 0,
              deadline: time + examStages[0].seconds * 1000,
              answers: {},
              writing: "",
              writingTask2: "",
              finished: false,
              stagePlan: structuredClone(examStages),
              lessonSnapshots: structuredClone(
                [
                  ...new Set(examStages.flatMap((stage) => stage.lessonIds)),
                ].map((id) => lessons.find((lesson) => lesson.id === id)!),
              ),
            },
          },
    );
    setNow(time);
  }
  function finishStage() {
    const submitting = exam;
    if (!submitting || submitting.finished) return;
    const currentStage = examStages[submitting.stage];
    const stageQuestions = currentStage.lessonIds.flatMap(
      (id) => examLessons.find((lesson) => lesson.id === id)?.questions ?? [],
    );
    const unanswered = stageQuestions.filter(
      (question) => submitting.answers[question.id] === undefined,
    ).length;
    // Writing and Speaking carry no questions, so an untouched task used to be
    // dropped in silence. Name what is still blank before it is given up.
    const blank = currentStage.lessonIds.filter((id) => {
      const lesson = examLessons.find((entry) => entry.id === id);
      if (!lesson || lesson.questions.length) return false;
      if (lesson.skill === "writing")
        return !(
          isTask2(id) ? (submitting.writingTask2 ?? "") : submitting.writing
        ).trim();
      return (
        !state.attempts.some((a) => a.id === `exam:${submitting.id}:${id}`) &&
        !(submitting.spoken ?? []).includes(id)
      );
    });
    const notice =
      (unanswered
        ? `Còn ${unanswered}/${stageQuestions.length} câu chưa trả lời. `
        : "") +
      (blank.length
        ? `Chưa có bài làm cho: ${blank
            .map(
              (id) => examLessons.find((entry) => entry.id === id)?.part ?? id,
            )
            .join(", ")}. Phần bỏ trống sẽ không được lưu. `
        : "");
    if (
      !window.confirm(
        exam?.stage === 3
          ? `${notice}Kết thúc buổi luyện và lưu kết quả hiện có?`
          : `${notice}Nộp phần này và chuyển tiếp? Bạn sẽ không quay lại sửa phần đã nộp.`,
      )
    )
      return;
    update((s) =>
      matchingActiveExam(s.exam, submitting)
        ? advanceExam(s, Date.now(), true)
        : s,
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (!exam)
    return (
      <div className="page">
        <div className="page-heading">
          <div>
            <div className="eyebrow" lang="en">
              <Timer size={15} />A QUIET PLACE TO CHALLENGE YOURSELF
            </div>
            <h1>Tập bình tĩnh, trước ngày thi thật.</h1>
            <p>
              Luyện chuyển kỹ năng và phân bổ thời gian trong một buổi có đồng
              hồ.
            </p>
          </div>
        </div>
        <div className="content-grid">
          <section className="panel">
            <div className="notice" style={{ marginBottom: 20 }}>
              Đã có thêm 5 đề được nhập từ bộ dữ liệu của bạn.{" "}
              <Link href="/papers">Mở kho đề 132–135 và Review 13/09</Link> để
              làm với audio và lưu tiến độ riêng từng lượt.
            </div>
            <div className="filters">
              <button
                type="button"
                className={`filter ${!full ? "active" : ""}`}
                onClick={() => setMode("mini")}
                aria-pressed={!full}
              >
                Rút gọn · {examMinutes("mini")} phút
              </button>
              <button
                type="button"
                className={`filter ${full && !paper2 ? "active" : ""}`}
                onClick={() => setMode("full")}
                aria-pressed={full && !paper2}
              >
                Đề 01 · {examMinutes("full")} phút
              </button>
              <button
                type="button"
                className={`filter ${paper2 ? "active" : ""}`}
                onClick={() => setMode("full2")}
                aria-pressed={paper2}
              >
                Đề 02 · {examMinutes("full2")} phút
              </button>
            </div>
            <span className="pill">
              {paper2
                ? "Đề tự biên soạn số 02 · Đủ cấu trúc"
                : full
                  ? "Đề tự biên soạn số 01 · Đủ cấu trúc"
                  : `Mô phỏng rút gọn · ${examMinutes("mini")} phút`}
            </span>
            <h2 style={{ fontSize: 26, margin: "17px 0" }}>
              Một vòng luyện, đủ bốn kỹ năng.
            </h2>
            <p className="body-text muted">
              {full
                ? "35 câu Nghe qua 3 phần, 40 câu Đọc qua 4 văn bản, email và essay, cả 3 phần Nói. Luyện sức bền và cách phân bổ thời gian theo khung VSTEP bậc 3–5."
                : "8 câu Nghe, 10 câu Đọc, 1 email và một phần Nói tương tác xã hội. Bài tập lấy từ kho bài Mây để luyện thao tác, không dùng đo trình độ đầu vào."}
            </p>
            <div className="stack" style={{ marginTop: 22 }}>
              {examStages.map((s, i) => (
                <div className="history-row" key={s.skill}>
                  <SkillIcon skill={s.skill} />
                  <div>
                    <h3>
                      {i + 1}. {s.label}
                    </h3>
                    <small>
                      {s.seconds / 60} phút ·{" "}
                      {full
                        ? [
                            "35 câu · 8 / 12 / 15 câu từng phần",
                            "40 câu · 4 bài đọc",
                            "Email 120 từ + essay 250 từ",
                            "3 phần · tương tác, giải pháp, chủ đề",
                          ][i]
                        : i === 0
                          ? "2 bài nghe"
                          : i === 1
                            ? "2 bài đọc"
                            : i === 2
                              ? "Email tối thiểu 120 từ"
                              : "Ghi âm câu trả lời"}
                    </small>
                  </div>
                </div>
              ))}
            </div>
            <div className="notice" style={{ marginTop: 22 }}>
              {paper2
                ? "Đề số 02 không dùng chung ngữ liệu, câu hỏi, đề Viết hay đề Nói nào với đề 01 và với thư viện, nên có thể dùng để đo lại sau một giai đoạn học. Nội dung chưa được giáo viên thẩm định độ khó. Bài nghe dùng giọng tổng hợp; không phải bản thu kỳ thi thật. Bài Viết và bài Nói có thể chấm bằng AI sau khi nộp (chưa phải điểm thi thật)."
                : full
                  ? "Đủ số câu và thời lượng theo khung, nhưng nội dung chưa được giáo viên thẩm định độ khó. Bốn bài Đọc mở rộng từ bốn bài ngắn trong thư viện, nhưng cả 40 câu hỏi đều là câu riêng của đề; nếu đã luyện các bài ngắn thì phần đầu mỗi văn bản sẽ quen, còn câu hỏi thì chưa gặp. Phần Nghe gồm 35 câu hoàn toàn mới. Bài nghe dùng giọng tổng hợp, cho phép nghe lại; không phải bản thu kỳ thi thật. Bài Viết và bài Nói có thể chấm bằng AI sau khi nộp (chưa phải điểm thi thật)."
                  : "Đây chưa phải một đề VSTEP đầy đủ. Bài thi chính thức dài hơn, có 35 câu Nghe, 40 câu Đọc, 2 bài Viết và 3 phần Nói."}{" "}
              Không quy đổi kết quả buổi này sang B1/B2/C1.
            </div>
            <label className="paper-agree">
              <input
                type="checkbox"
                checked={ready}
                onChange={(e) => setReady(e.target.checked)}
              />
              <span>
                Mình có thời gian, đã kiểm tra âm thanh và hiểu đồng hồ vẫn chạy
                khi rời trang hoặc tải lại.
              </span>
            </label>
            <button
              type="button"
              className="button primary"
              disabled={!ready}
              // The interval clock is throttled in a hidden tab, so the
              // deadline is anchored to the real time of the tap.
              onClick={() => start(Date.now())}
            >
              Bắt đầu {examMinutes(sitting)} phút của mình
              <ArrowRight size={16} />
            </button>
          </section>
          <aside className="stack" aria-label="Chuẩn bị và gợi ý">
            <section className="panel">
              <h2>
                <Headphones
                  size={19}
                  style={{ display: "inline", marginRight: 8 }}
                />
                Kiểm tra trước khi bắt đầu
              </h2>
              <p className="help-copy">
                Chuẩn bị tai nghe, chỗ ngồi yên tĩnh và cho phép micro khi đến
                phần Nói. Bấm phát để kiểm tra giọng tiếng Anh trên thiết bị.
              </p>
              <div style={{ marginTop: 16 }}>
                <AudioPlayer text="Welcome to your practice session. Please check that you can hear this sentence clearly." />
              </div>
            </section>
            <section className="vocab-teaser">
              <h2>Một lần tập, bớt một chút lo.</h2>
              <p>
                Đừng tra đáp án giữa buổi. Sau khi hoàn thành, mình sẽ cùng nhìn
                lại các câu cần ôn.
              </p>
              <Link className="button secondary" href="/guide">
                Tìm hiểu kỳ thi chính thức
                <ArrowRight size={14} />
              </Link>
            </section>
          </aside>
        </div>
      </div>
    );
  if (exam.finished) {
    const result = state.attempts.filter((a) =>
      a.id.startsWith(`exam:${exam.id}:`),
    );
    // Each essay that was filed is kept as an attempt with its text, so it can be
    // graded like a lesson's; the sitting's own copy goes when "new sitting" is pressed.
    const writingGrades = examStages
      .filter((stage) => stage.skill === "writing")
      .flatMap((stage) => stage.lessonIds)
      .flatMap((id) => {
        const attempt = result.find((a) => a.id === `exam:${exam.id}:${id}`);
        const lesson = examLessons.find((l) => l.id === id);
        return attempt?.text?.trim() && lesson
          ? [
              {
                attempt,
                lesson,
                task: isTask2(id) ? (2 as const) : (1 as const),
              },
            ]
          : [];
      });
    const objective = result.filter((a) => a.total > 0);
    const listeningObjective = objective.filter((a) => a.skill === "listening");
    const readingObjective = objective.filter((a) => a.skill === "reading");
    const lCorrect = listeningObjective.reduce((s, a) => s + a.correct, 0);
    const lTotal = listeningObjective.reduce((s, a) => s + a.total, 0);
    const rCorrect = readingObjective.reduce((s, a) => s + a.correct, 0);
    const rTotal = readingObjective.reduce((s, a) => s + a.total, 0);
    const reviewLessons = examStages
      .slice(0, 2)
      .flatMap((s) => s.lessonIds)
      .map((id) => examLessons.find((l) => l.id === id)!);
    const totalQuestions = reviewLessons.reduce(
      (sum, lesson) => sum + lesson.questions.length,
      0,
    );
    const missedTotal = reviewLessons.reduce(
      (sum, lesson) =>
        sum +
        lesson.questions.filter((q) => exam.answers[q.id] !== q.answer).length,
      0,
    );
    return (
      <div className="page">
        <div className="result-banner">
          <CheckCircle2 size={42} />
          <div>
            <h1>Buổi luyện đã khép lại.</h1>
            <p>Mình xem lại điều đã làm được và chỗ cần thêm thời gian nhé.</p>
          </div>
        </div>
        <div className="stat-grid">
          <div className="stat-card">
            <span>Nghe</span>
            <strong>
              {lCorrect}/{lTotal}
            </strong>
            <small>
              {lTotal > 0
                ? "Câu đúng · không phải điểm VSTEP"
                : "Chưa nộp câu nào"}
            </small>
          </div>
          <div className="stat-card">
            <span>Đọc</span>
            <strong>
              {rCorrect}/{rTotal}
            </strong>
            <small>
              {rTotal > 0
                ? "Câu đúng · không phải điểm VSTEP"
                : "Chưa nộp câu nào"}
            </small>
          </div>
          <div className="stat-card">
            <span>Bài viết</span>
            <strong>
              {wordCount(exam.writing) + wordCount(exam.writingTask2 ?? "")}
              <small> từ</small>
            </strong>
            <small>
              {exam.writing || exam.writingTask2
                ? aiAvailable
                  ? "Đã lưu · có thể chấm bằng AI bên dưới"
                  : "Đã lưu trong lịch sử"
                : "Chưa có bài làm"}
            </small>
          </div>
        </div>
        <div className="button-row">
          <Link className="button primary" href="/mistakes">
            Xem các câu cần ôn
            <ArrowRight size={16} />
          </Link>
          <Link className="button secondary" href="/progress">
            Lịch sử bài làm
          </Link>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              update((s) =>
                s.exam?.id === exam.id && s.exam.finished
                  ? { ...s, exam: null }
                  : s,
              );
              setReady(false);
            }}
          >
            Chuẩn bị lượt mới
          </button>
        </div>
        <p className="help-copy">
          Kết quả lượt cũ vẫn nằm trong lịch sử. Bài Nói được lưu trên thiết bị
          nếu bạn đã ghi âm
          {aiAvailable
            ? "; muốn có điểm ước lượng thì dùng khung chấm bên dưới."
            : "."}
        </p>
        <section className="panel" style={{ marginTop: 25 }}>
          <h2>Nghe lại phần Nói</h2>
          {examStages[3].lessonIds.map((id) => (
            <div key={id}>
              <p className="help-copy">
                {examLessons.find((l) => l.id === id)?.part}
              </p>
              <Recorder
                id={full ? `exam-${exam.id}-${id}` : `exam-${exam.id}`}
                readOnly
              />
            </div>
          ))}
        </section>
        <ExamSpeakingGrade
          examId={exam.id}
          full={full}
          lessons={examStages[3].lessonIds.flatMap((id) => {
            const lesson = examLessons.find((l) => l.id === id);
            return lesson ? [lesson] : [];
          })}
        />
        {exam.writing && (
          <details>
            <summary>Xem bài email đã nộp</summary>
            <div className="passage" lang="en">
              {exam.writing}
            </div>
          </details>
        )}
        {exam.writingTask2 && (
          <details>
            <summary>Xem bài essay đã nộp</summary>
            <div className="passage" lang="en">
              {exam.writingTask2}
            </div>
          </details>
        )}
        {writingGrades.map(({ attempt, lesson, task }) => {
          const gradeId = attemptGradeId(attempt.id);
          const hasStoredGrade = Boolean(
            (state.grades as Record<string, unknown> | undefined)?.[gradeId],
          );
          return (
            <div key={attempt.id} style={{ marginTop: 18 }}>
              {(aiAvailable === true || hasStoredGrade) && (
                <h2>Chấm bài {task === 2 ? "essay" : "email"} bằng AI</h2>
              )}
              <GradePanel
                id={gradeId}
                task={task}
                slotId={lesson.id}
                prompt={lesson.text}
                text={attempt.text ?? ""}
                samples={lesson.sample ? [lesson.sample] : undefined}
              />
            </div>
          );
        })}
        {writingGrades.length === 2 && (
          <WritingTotal
            task1Id={attemptGradeId(writingGrades[0].attempt.id)}
            task2Id={attemptGradeId(writingGrades[1].attempt.id)}
          />
        )}
        <div
          className="filters"
          style={{ marginTop: 22 }}
          role="group"
          aria-label="Lọc câu xem lại"
        >
          <button
            type="button"
            className={`filter ${!wrongOnly ? "active" : ""}`}
            aria-pressed={!wrongOnly}
            onClick={() => setWrongOnly(false)}
          >
            Tất cả câu ({totalQuestions})
          </button>
          <button
            type="button"
            className={`filter ${wrongOnly ? "active" : ""}`}
            aria-pressed={wrongOnly}
            onClick={() => setWrongOnly(true)}
          >
            Chỉ câu sai và bỏ trống ({missedTotal})
          </button>
        </div>
        {reviewLessons.map((lesson) => {
          const lessonCorrect = lesson.questions.filter(
            (q) => exam.answers[q.id] === q.answer,
          ).length;
          const shownQuestions = wrongOnly
            ? lesson.questions.filter((q) => exam.answers[q.id] !== q.answer)
            : lesson.questions;
          if (wrongOnly && shownQuestions.length === 0) return null;
          return (
            <details key={lesson.id}>
              <summary>
                <span className="exam-review-summary">
                  <span>
                    <span lang="en">{lesson.title}</span> · Xem đáp án và giải
                    thích
                  </span>
                  <span className="pill">
                    {lessonCorrect}/{lesson.questions.length} đúng
                  </span>
                </span>
              </summary>
              <section
                className="exam-transcript"
                role="group"
                aria-label={`${
                  lesson.skill === "listening"
                    ? "Bản chép lời"
                    : "Ngữ liệu bài đọc"
                }: ${lesson.title}`}
              >
                <h3>
                  {lesson.skill === "listening"
                    ? "Bản chép lời để đối chiếu sau khi nộp"
                    : "Bài đọc để đối chiếu sau khi nộp"}
                </h3>
                <MarkablePassage
                  text={lesson.text}
                  className="passage"
                  marks={exam.marks?.[lesson.id]}
                  onToggle={(sentence) =>
                    applyChange(update, (s) =>
                      s.exam?.id === exam.id && s.exam.finished
                        ? toggleExamMark(
                            s,
                            exam.id,
                            lesson.id,
                            lesson.text,
                            sentence,
                          )
                        : { state: s },
                    )?.error
                  }
                />
                <HighlightNotes
                  text={lesson.text}
                  marks={exam.marks?.[lesson.id]}
                  place={lessonWholePlace(lesson)}
                />
              </section>
              <ScratchReview
                text={exam.scratch?.[lesson.id]}
                place={lessonWholePlace(lesson)}
              />
              {shownQuestions.map((q) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  index={lesson.questions.indexOf(q)}
                  chosen={exam.answers[q.id]}
                  submitted
                  skill={lesson.skill}
                  step={nextStep(state, q, lesson.id)}
                  notes={
                    <QuestionNotes place={lessonQuestionPlace(lesson, q)} />
                  }
                  onChoose={() => {}}
                />
              ))}
            </details>
          );
        })}
      </div>
    );
  }
  const editStage = (
    change: (current: ExamSession) => ExamSession,
    { beforeDeadline = false } = {},
  ) =>
    update((s) => {
      // The store refreshes from other tabs before this callback runs.
      const current = matchingActiveExam(s.exam, exam);
      if (!current) return s;
      if (beforeDeadline && Date.now() >= current.deadline) return s;
      return { ...s, exam: change(current) };
    });
  // Persist the open material so a reload resumes at the same place.
  const openMaterial = (index: number) =>
    editStage((current) => ({ ...current, material: index }));
  const stage = examStages[exam.stage];
  const remaining = Math.max(0, Math.ceil((exam.deadline - now) / 1000));
  const currentLessons = stage.lessonIds.map((id) =>
    examLessons.find((l) => l.id === id)!,
  );
  const activeIndex = Math.min(exam.material ?? 0, currentLessons.length - 1);
  return (
    <div className="page">
      <div className="study-header">
        <div>
          <div className="eyebrow">
            {full ? "ĐỀ ĐỦ CẤU TRÚC" : "MÔ PHỎNG RÚT GỌN"} · PHẦN{" "}
            {exam.stage + 1}/4
          </div>
          <h1>{stage.label}: cứ tập trung từng bước.</h1>
        </div>
        <span
          className={`timer ${remaining < 60 ? "urgent" : ""}`}
          role="timer"
        >
          <Clock3 size={18} />
          {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
        </span>
      </div>
      <div className="exam-stages">
        {examStages.map((s, i) => (
          <div
            key={s.skill}
            className={`exam-stage ${i === exam.stage ? "current" : i < exam.stage ? "complete" : ""}`}
          >
            <SkillIcon skill={s.skill} size={18} />
            {i + 1}. {s.label}
            {i < exam.stage ? " ✓" : ""}
          </div>
        ))}
      </div>
      <p className="help-copy" style={{ marginBottom: 20 }}>
        Hết giờ sẽ tự lưu và chuyển phần. Các đáp án được lưu ngay trên thiết
        bị. Đồng hồ không dừng khi rời trang.
      </p>
      <label className="field" style={{ marginBottom: 22 }}>
        <span>
          {stage.skill === "writing"
            ? "Chọn bài viết"
            : stage.skill === "speaking"
              ? "Chọn phần Nói"
              : "Chọn ngữ liệu"}
        </span>
        <select
          value={activeIndex}
          onChange={(e) => openMaterial(Number(e.target.value))}
        >
          {currentLessons.map((l, i) => (
            <option key={l.id} value={i}>
              {i + 1}. {l.part} · {l.title}
              {l.questions.length
                ? ` (${l.questions.filter((q) => exam.answers[q.id] !== undefined).length}/${l.questions.length} đã chọn)`
                : ""}
            </option>
          ))}
        </select>
      </label>
      {currentLessons.slice(activeIndex, activeIndex + 1).map((lesson) => (
        <div
          className="practice-layout"
          key={lesson.id}
          style={{ marginBottom: 30 }}
        >
          <div
            className={`practice-side ${
              lesson.skill === "reading"
                ? "passage-side"
                : lesson.skill === "listening"
                  ? "audio-side"
                  : ""
            }`}
          >
            <section className="panel reading-panel">
              <div className="panel-label" lang="en">
                {lesson.title}
              </div>
              {lesson.skill === "listening" ? (
                <AudioPlayer text={lesson.text} allowSpeed={false} />
              ) : (
                <MarkablePassage
                  text={lesson.text}
                  className="passage"
                  region="Ngữ liệu của phần thi"
                  marks={exam.marks?.[lesson.id]}
                  onToggle={(sentence) =>
                    applyChange(update, (s) =>
                      matchingActiveExam(s.exam, exam)
                        ? toggleExamMark(
                            s,
                            exam.id,
                            lesson.id,
                            lesson.text,
                            sentence,
                          )
                        : { state: s },
                    )?.error
                  }
                />
              )}
            </section>
            <ScratchPad
              value={exam.scratch?.[lesson.id] ?? ""}
              onChange={(value) =>
                applyChange(update, (s) =>
                  matchingActiveExam(s.exam, exam)
                    ? setExamScratch(s, exam.id, lesson.id, value)
                    : { state: s },
                )?.error
              }
              label={`Nháp cho ${lesson.title}`}
              placeholder={SCRATCH_HINTS[lesson.skill]}
              defaultOpen={lesson.skill === "reading" ? undefined : true}
            />
          </div>
          <div>
            {lesson.questions.map((q, i) => (
              <QuestionCard
                key={q.id}
                question={q}
                index={
                  currentLessons
                    .slice(0, activeIndex)
                    .reduce((n, l) => n + l.questions.length, 0) + i
                }
                chosen={exam.answers[q.id]}
                submitted={false}
                onChoose={(value) =>
                  editStage(
                    (current) => ({
                      ...current,
                      answers: { ...current.answers, [q.id]: value },
                    }),
                    { beforeDeadline: true },
                  )
                }
              />
            ))}
            {lesson.skill === "writing" && (
              <>
                <textarea
                  className="writing-area"
                  aria-label="Bài viết trong phòng thi"
                  lang="en"
                  placeholder={
                    isTask2(lesson.id)
                      ? "Write your essay here…"
                      : "Write your letter here…"
                  }
                  value={
                    isTask2(lesson.id)
                      ? (exam.writingTask2 ?? "")
                      : exam.writing
                  }
                  maxLength={30000}
                  onChange={(e) =>
                    editStage(
                      (current) => ({
                        ...current,
                        [isTask2(lesson.id) ? "writingTask2" : "writing"]:
                          e.target.value,
                      }),
                      { beforeDeadline: true },
                    )
                  }
                />
                <div className="editor-status">
                  <span>
                    {wordCount(
                      isTask2(lesson.id)
                        ? (exam.writingTask2 ?? "")
                        : exam.writing,
                    )}{" "}
                    / {lesson.minWords} từ tối thiểu
                  </span>
                  <span>Đang lưu trên thiết bị</span>
                </div>
              </>
            )}
            {lesson.skill === "speaking" && (
              <section className="panel">
                <h2>Phần trả lời của bạn</h2>
                <Recorder
                  id={full ? `exam-${exam.id}-${lesson.id}` : `exam-${exam.id}`}
                  onReady={({ ready, duration }) => {
                    // Only a take just captured files an attempt: a restored
                    // one carries no duration and would log the part as 0 phút.
                    if (!ready || duration === undefined) return;
                    const attemptId = `exam:${exam.id}:${lesson.id}`;
                    update((s) =>
                      s.attempts.some((a) => a.id === attemptId)
                        ? // A new take replaces the audio, so the time
                          // filed beside it has to be that take's, not the
                          // microphone test before it.
                          {
                            ...s,
                            attempts: s.attempts.map((a) =>
                              a.id === attemptId
                                ? { ...a, seconds: Math.min(18000, duration) }
                                : a,
                            ),
                          }
                        : recordAttempt(s, {
                            id: attemptId,
                            lessonId: lesson.id,
                            skill: "speaking",
                            date: new Date().toISOString(),
                            answers: {},
                            correct: 0,
                            total: 0,
                            recordingId: full
                              ? `exam-${exam.id}-${lesson.id}`
                              : `exam-${exam.id}`,
                            seconds: Math.min(18000, duration),
                          }),
                    );
                  }}
                />
                {!state.attempts.some(
                  (a) => a.id === `exam:${exam.id}:${lesson.id}`,
                ) && (
                  <label className="without-recording">
                    <input
                      type="checkbox"
                      checked={(exam.spoken ?? []).includes(lesson.id)}
                      onChange={(e) =>
                        editStage((current) => ({
                          ...current,
                          spoken: e.target.checked
                            ? [
                                ...new Set([
                                  ...(current.spoken ?? []),
                                  lesson.id,
                                ]),
                              ]
                            : (current.spoken ?? []).filter(
                                (id) => id !== lesson.id,
                              ),
                        }))
                      }
                    />
                    <span>
                      Thiết bị này không ghi âm được. Mình đã trả lời thành
                      tiếng — lưu phần này khi nộp, không kèm bản ghi.
                    </span>
                  </label>
                )}
                <p className="help-copy">
                  Dừng ghi âm trước khi nộp để lưu bản trả lời. Bạn được nghe
                  lại sau buổi luyện. Không có micro thì đánh dấu ô trên, phần
                  Nói vẫn được tính là đã luyện.
                </p>
              </section>
            )}
          </div>
        </div>
      ))}
      <div className="answer-submit">
        <div>
          <p>Phần đã nộp sẽ khoá đáp án.</p>
          {activeIndex < currentLessons.length - 1 && (
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                openMaterial(activeIndex + 1);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Ngữ liệu tiếp theo
              <ArrowRight size={15} />
            </button>
          )}
        </div>
        <button type="button" className="button primary" onClick={finishStage}>
          {exam.stage === 3 ? "Kết thúc buổi luyện" : "Nộp phần này & tiếp tục"}
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
