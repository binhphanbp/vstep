"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Coffee,
  Headphones,
  Heart,
  Leaf,
  Plus,
  Sparkles,
  Sun,
  Target,
  Zap,
} from "lucide-react";
import { BackupNudge } from "./backup-nudge";
import { useStudy } from "./study-provider";
import {
  todayPlan,
  spareStep,
  whatsNext,
  localDay,
  skillStats,
  dayOffset,
  milestones,
  quickSession,
  QUICK_SESSION_MINUTES,
  vocabularyDeck,
  dueVocabulary,
  studyMinutesOnDay,
  hasStudiedOnDay,
} from "@/lib/learning";
import { skillNames, type Skill } from "@/lib/content";
import { SkillIcon } from "./icons";
import { TurtleMascot } from "./guided-tour";
import { readSeenTours, requestGuidedTour } from "@/lib/tour";
import { useNow } from "@/lib/use-now";

function subscribeHomeTourSeen(onChange: () => void) {
  window.addEventListener("may:tour-seen", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("may:tour-seen", onChange);
    window.removeEventListener("storage", onChange);
  };
}
function getHomeTourSeen() {
  return readSeenTours().has("home");
}
export function Dashboard() {
  const { state, update } = useStudy();
  const homeTourSeen = useSyncExternalStore(
    subscribeHomeTourSeen,
    getHomeTourSeen,
    () => true,
  );
  const now = useNow();
  const plan = todayPlan(state, new Date(now));
  // Only once there is nothing new left in the library; null the rest of the
  // time, so it never nags.
  const big = whatsNext(state);
  // The minutes the plan could not fill: said out loud, or not at all.
  const spare = spareStep(state);
  const today = localDay(new Date(now));
  const todayAttempts = state.attempts.filter(
    (a) => localDay(a.date) === today,
  );
  const nextLesson = plan.lessons.find(
    (l) => !todayAttempts.some((a) => a.lessonId === l.id),
  );
  const learnedMinutes = studyMinutesOnDay(state, today);
  const studiedToday = hasStudiedOnDay(state, today);
  const deck = vocabularyDeck(state);
  const due = dueVocabulary(state, now).length;
  const week = Array.from({ length: 7 }, (_, i) => dayOffset(today, i - 6));
  // Only milestones that really happened; an empty list shows the quote
  // instead, because a congratulation she did not earn is worse than none.
  const earned = milestones(state, new Date(now)).slice(0, 2);
  // A tired day used to mean the same lessons in a smaller budget; this is
  // a shape of session shorter than a single lesson.
  const quick = plan.mood === "low" ? quickSession(state, new Date(now)) : null;
  const completed = new Set(state.attempts.map((a) => a.lessonId));
  const dateLabel = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(now));
  return (
    <div className="page dashboard">
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            <Sun size={15} />
            {dateLabel}
          </div>
          <h1>
            Một ngày mới, một bước tiến<span className="mint-text">.</span>
          </h1>
          <p>
            Chào {state.profile.name}, cùng dành một chút thời gian cho chính
            mình nhé.
          </p>
        </div>
        <Link
          href="/settings"
          prefetch={false}
          className="button secondary small"
        >
          <Target size={16} />
          Mục tiêu của mình
          <ArrowUpRight size={15} />
        </Link>
      </div>
      <BackupNudge />
      <div className="dashboard-grid">
        <div className="dashboard-main">
          <section className="welcome-card">
            <div className="welcome-content">
              <span className="capsule">
                <Sparkles size={14} />
                DÀNH RIÊNG CHO GÙA
              </span>
              <h2>
                Không cần hoàn hảo.
                <br />
                Chỉ cần bắt đầu.
              </h2>
              <p>
                {!nextLesson
                  ? `${state.profile.name} đã hoàn thành kế hoạch nhỏ hôm nay. Nghỉ một chút và tự hào về mình nhé.`
                  : state.profile.onboarded
                    ? `Buổi học ${plan.budget} phút đã được gợi ý theo mục tiêu của ${state.profile.name}. Một bài nhỏ cũng là một bước tiến.`
                    : `Góc học này được làm riêng cho ${state.profile.name}. Chọn mục tiêu, tìm nhịp học vừa sức và bắt đầu từ một bài nhỏ.`}
              </p>
              <div className="welcome-actions">
                <Link
                  href={
                    state.profile.onboarded
                      ? nextLesson
                        ? `/practice/${nextLesson.id}`
                        : "/progress"
                      : "/settings"
                  }
                  prefetch={false}
                  className="button primary"
                >
                  {state.profile.onboarded
                    ? nextLesson
                      ? "Bắt đầu buổi học"
                      : "Nhìn lại buổi học"
                    : "Thiết kế hành trình của mình"}
                  <ArrowRight size={17} />
                </Link>
                <button
                  type="button"
                  className="button secondary welcome-tour-btn"
                  onClick={() => requestGuidedTour("home")}
                >
                  <TurtleMascot pose="wave" className="welcome-turtle-icon" />
                  <span>Hướng dẫn nhanh</span>
                  {!homeTourSeen && (
                    <span className="welcome-tour-dot" aria-hidden="true" />
                  )}
                </button>
              </div>
              <span className="welcome-foot">
                <Heart size={13} />
                Chậm mà chắc. {state.profile.name} luôn có thể thử lại.
              </span>
            </div>
            <div
              className="goal-orbit"
              role="img"
              aria-label={`Mục tiêu ${state.profile.target}`}
            >
              <div className="orbit-ring outer" />
              <div className="orbit-ring inner" />
              <div className="orbit-label top" lang="en">
                <Sparkles size={15} />a little every day
              </div>
              <div className="orbit-center">
                <span lang="en">GÙA · NEXT CHAPTER</span>
                <strong>{state.profile.target}</strong>
                <span lang="en">I can. I will.</span>
              </div>
              <span className="orbit-badge headphones">
                <Headphones size={22} />
              </span>
              <span className="orbit-badge leaf">
                <Leaf size={22} />
              </span>
              <span className="orbit-star">
                <Plus size={22} />
              </span>
              <span className="orbit-label bottom" lang="en">
                one step closer <ArrowUpRight size={14} />
              </span>
            </div>
          </section>
          <section className="mood-bar" aria-labelledby="mood-title">
            <div>
              <Coffee size={21} />
              <div>
                <strong id="mood-title">
                  Hôm nay {state.profile.name} thấy thế nào?
                </strong>
                <span>Mình sẽ điều chỉnh nhịp học cho vừa sức.</span>
              </div>
            </div>
            <div className="mood-options">
              {(
                [
                  { key: "low", emoji: "☁️", text: "Hơi mệt" },
                  { key: "okay", emoji: "🌤️", text: "Ổn nè" },
                  { key: "great", emoji: "☀️", text: "Đầy năng lượng" },
                ] as const
              ).map((m) => (
                <button
                  type="button"
                  key={m.key}
                  aria-pressed={state.mood[today] === m.key}
                  className={`mood-button ${state.mood[today] === m.key ? "selected" : ""}`}
                  onClick={() =>
                    update((s) => ({
                      ...s,
                      mood: { ...s.mood, [today]: m.key },
                    }))
                  }
                >
                  <span>{m.emoji}</span>
                  {m.text}
                </button>
              ))}
            </div>
          </section>
          {quick && (
            <section className="panel quick-session">
              <div className="section-title">
                <Clock3 size={20} />
                <h2>Buổi {QUICK_SESSION_MINUTES} phút cho hôm nay</h2>
              </div>
              <p className="help-copy">
                Hôm nay {state.profile.name} đang mệt. Ba việc nhỏ này vẫn được
                ghi vào lịch sử như một buổi học bình thường.
              </p>
              <ol className="quick-list">
                <li>
                  <Link href={`/practice/${quick.lesson.id}`}>
                    <strong lang="en">{quick.lesson.title}</strong>
                    <span>
                      {skillNames[quick.lesson.skill]} · {quick.lesson.minutes}{" "}
                      phút
                    </span>
                  </Link>
                </li>
                <li>
                  <Link href="/vocabulary">
                    <strong>
                      {quick.words.length
                        ? `Ôn ${quick.words.length} thẻ từ đã đến hạn`
                        : "Chưa có thẻ từ nào đến hạn"}
                    </strong>
                    <span>
                      {quick.words.length ? (
                        <span lang="en">
                          {quick.words.map((word) => word.word).join(" · ")}
                        </span>
                      ) : (
                        "Ghé vườn từ vựng nếu còn sức"
                      )}
                    </span>
                  </Link>
                </li>
                <li>
                  <Link href="/mistakes">
                    <strong>
                      {quick.mistake
                        ? "Sửa một câu đã sai"
                        : "Chưa có lỗi nào đến hạn ôn"}
                    </strong>
                    <span>
                      {quick.mistake ? (
                        <>
                          <span lang="en">{quick.mistake.lesson.title}</span> ·
                          sai {quick.mistake.wrongCount} lần
                        </>
                      ) : (
                        "Sổ lỗi đang trống, nghỉ sớm cũng được"
                      )}
                    </span>
                  </Link>
                </li>
              </ol>
            </section>
          )}
          <section>
            <div className="section-heading">
              <div>
                <h2>
                  Kế hoạch nhỏ hôm nay{" "}
                  <span className="soft-badge">
                    {plan.lessons.length} hoạt động
                  </span>
                </h2>
                <p>
                  {plan.mood === "low"
                    ? "Hôm nay học nhẹ thôi. Nghỉ ngơi cũng là một phần của hành trình."
                    : "Một chút tập trung, một chút thử thách. Vừa đủ để tiến bộ."}
                </p>
              </div>
              <Link className="text-link" href="/journey">
                Xem lộ trình
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="plan-list">
              {plan.lessons.map((lesson, index) => {
                const done = todayAttempts.some(
                  (a) => a.lessonId === lesson.id,
                );
                return (
                  <Link
                    className="plan-row"
                    key={lesson.id}
                    href={`/practice/${lesson.id}`}
                  >
                    <span className={`step-number ${done ? "done" : ""}`}>
                      {done ? (
                        <Check size={15} />
                      ) : (
                        String(index + 1).padStart(2, "0")
                      )}
                    </span>
                    <SkillIcon skill={lesson.skill} />
                    <div className="plan-row-main">
                      <div className="lesson-kicker">
                        {skillNames[lesson.skill]}
                        <span>·</span>
                        {lesson.part}
                        <span className="mini-tag">{lesson.level}</span>
                      </div>
                      <h3 lang="en">{lesson.title}</h3>
                      <p>{lesson.subtitle}</p>
                      <div className="plan-reasons" aria-label="Lý do chọn bài">
                        {(plan.reasons[lesson.id] ?? []).map((reason) => (
                          <span key={reason}>
                            <Sparkles size={11} />
                            {reason}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="plan-row-end">
                      <span>
                        <Clock3 size={14} />
                        {lesson.minutes} phút
                        {plan.longer.includes(lesson.id) && " · chia buổi"}
                      </span>
                      <span className={`row-action ${done ? "finished" : ""}`}>
                        {done ? "Đã học" : "Vào học"}
                        <ArrowRight size={15} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
            {spare ? (
              <p className="next-step">
                <strong>Thời gian còn lại:</strong> {spare.text}{" "}
                <Link className="text-link" href={spare.href}>
                  {spare.label}
                  <ArrowRight size={15} />
                </Link>
              </p>
            ) : null}
            {big ? (
              <p className="next-step">
                <strong>Bước lớn tiếp theo:</strong> {big.text}{" "}
                <Link className="text-link" href={big.href}>
                  {big.label}
                  <ArrowRight size={15} />
                </Link>
              </p>
            ) : null}
          </section>
          <section>
            <div className="section-heading">
              <div>
                <h2>Bốn kỹ năng, một mục tiêu</h2>
                <p>Đi đều từng bước, vững vàng cả bốn kỹ năng.</p>
              </div>
              <Link href="/practice" className="text-link">
                Tất cả bài tập
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className="skills-grid">
              {(["listening", "reading", "writing", "speaking"] as Skill[]).map(
                (skill) => {
                  const stat = skillStats(state, skill);
                  return (
                    <Link
                      key={skill}
                      href={`/practice?skill=${skill}`}
                      className={`skill-card ${skill}`}
                    >
                      <div className="skill-card-top">
                        <SkillIcon skill={skill} />
                        <ArrowUpRight size={16} />
                      </div>
                      <h3>{skillNames[skill]}</h3>
                      <p>
                        {stat.count
                          ? `${stat.count} lượt luyện tập`
                          : "Bắt đầu khám phá"}
                      </p>
                      <div className="skill-progress-track">
                        <span
                          style={{
                            width: `${stat.accuracy ?? Math.min(100, stat.count * 10)}%`,
                          }}
                        />
                      </div>
                      <div className="skill-card-foot">
                        <span>
                          {stat.accuracy !== null
                            ? "Độ chính xác lần đầu"
                            : "Bài luyện đã hoàn thành"}
                        </span>
                        <strong>
                          {stat.accuracy !== null
                            ? `${stat.accuracy}%`
                            : stat.count}
                        </strong>
                      </div>
                    </Link>
                  );
                },
              )}
            </div>
          </section>
        </div>
        <aside className="dashboard-aside" aria-label="Nhịp học và lời nhắc">
          <section className="panel daily-progress">
            <div className="panel-heading">
              <h2>Nhịp học của mình</h2>
              <span className="icon-soft">
                <Zap size={17} />
              </span>
            </div>
            <div
              className="progress-ring"
              style={
                {
                  "--progress": `${Math.min(100, (learnedMinutes / plan.budget) * 100)}%`,
                } as React.CSSProperties
              }
            >
              <div>
                <strong>
                  {learnedMinutes}
                  <span> / {plan.budget}</span>
                </strong>
                <small>phút học hôm nay</small>
              </div>
            </div>
            <div className="week-days">
              {week.map((day, i) => {
                const active = hasStudiedOnDay(state, day);
                return (
                  <div key={day}>
                    <span>
                      {new Intl.DateTimeFormat("vi-VN", { weekday: "short" })
                        .format(new Date(`${day}T12:00:00+07:00`))
                        .replace(/Thứ\s*|Th\s*/, "T")}
                    </span>
                    <span
                      className={`day-dot ${active ? "complete" : ""} ${i === 6 ? "today" : ""}`}
                    >
                      {active ? <Check size={12} /> : i === 6 ? <span /> : null}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="small-note">
              {studiedToday
                ? `${state.profile.name} đã dành thời gian cho mình hôm nay. Tốt lắm!`
                : "Bắt đầu chuỗi ngày của mình từ hôm nay nhé."}
            </p>
          </section>
          <section className="vocab-teaser">
            <div className="panel-heading">
              <span className="icon-soft">
                <Leaf size={20} />
              </span>
              <span className="capsule" lang="en">
                SPACED REPETITION
              </span>
            </div>
            <h2>
              Chăm một chút,
              <br />
              nhớ lâu hơn.
            </h2>
            <p>
              <strong>{due} từ</strong>{" "}
              {due === deck.length
                ? `sẵn sàng để ${state.profile.name} khám phá.`
                : `đang chờ ${state.profile.name} ôn lại.`}
              <br />
              Thử nhớ trước khi lật thẻ nhé.
            </p>
            <Link href="/vocabulary" className="button secondary">
              Ghé vườn từ vựng
              <ArrowRight size={16} />
            </Link>
          </section>
          <section className="panel small-win">
            <div className="panel-heading">
              <h2>
                {earned.length ? "Việc đã xảy ra thật" : "Một điều nho nhỏ"}
              </h2>
              <Heart size={17} />
            </div>
            {earned.length ? (
              <ul className="milestone-list">
                {earned.map((item) => (
                  <li key={item.id}>
                    <strong>{item.title}</strong>
                    <span>{item.detail}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <blockquote lang="en">
                  “You don’t have to be great to start. You have to start to
                  grow.”
                </blockquote>
                <p>
                  Không cần giỏi mới bắt đầu.
                  <br />
                  Bắt đầu rồi, mình sẽ giỏi hơn.
                </p>
              </>
            )}
            <div className="small-win-footer">
              <span className="status-dot" />
              {completed.size
                ? `${completed.size} bài học đã được khám phá`
                : `Trang đầu tiên đang chờ ${state.profile.name}`}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
