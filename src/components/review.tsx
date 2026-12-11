"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Leaf,
  NotebookPen,
  RotateCcw,
  Volume2,
} from "lucide-react";

import {
  CUSTOM_WORD_PREFIX,
  addSavedWord,
  customWords,
  dueLabel,
  lessonForType,
  mistakes,
  questionTypeStats,
  removeCustomWord,
  removeSavedWord,
  savedWords,
  scheduleReview,
  TYPE_EVIDENCE_MINIMUM,
  updateCustomWordMeaning,
  wordCardFor,
  vocabularyDeck,
  dueVocabulary,
  openVocabulary,
  searchFold,
  wordHasAuthoredCard,
  dayLabel,
} from "@/lib/learning";
import { vocabulary } from "@/lib/content";
import { parseIpaSymbols } from "@/lib/ipa";
import { useStudy } from "./study-provider";
import { QuestionCard } from "./practice";
import { QuestionNotes } from "./note-box";
import { lessonQuestionPlace } from "@/lib/note-anchors";
import { AudioPlayer } from "./audio-tools";
/** The clock, read by handlers (kept out of the component body). */
const clockNow = () => Date.now();
/** Held until `end` so Chrome does not garbage-collect a word mid-utterance. */
const speakingWords = new Set<SpeechSynthesisUtterance>();

export function VocabularyPage() {
  const { state, update, toast } = useStudy();
  const [flipped, setFlipped] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"review" | "all">("review");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  // Cards she added from mistakes or by highlighting words in passages sit in
  // the same deck and follow the same schedule; only the label says where they came from.
  const mine = [...savedWords(state), ...customWords(state)];
  // Cards quoting a lesson appear once that lesson has been worked.
  const deck = vocabularyDeck(state);
  const waiting = vocabulary.length - openVocabulary(state).length;
  const added = new Set(mine.map((word) => word.id));
  const due = dueVocabulary(state, now).sort(
    (a, b) => (state.reviews[a.id] ? 0 : 1) - (state.reviews[b.id] ? 0 : 1),
  );
  const card = due[0];
  const needle = searchFold(query);
  const listed = deck.filter((v) =>
    searchFold(`${v.word} ${v.meaning} ${v.topic}`).includes(needle),
  );
  const learned = deck.filter((v) => state.reviews[v.id]).length;
  // "Chưa nhớ" brings a card back in ten minutes; an empty deck should say so
  // rather than read like the end of the day.
  const returning = deck.filter((v) => {
    const review = state.reviews[v.id];
    return review && review.interval < 1 && Date.parse(review.due) > now;
  }).length;
  // While a card is on screen the queue stands still: a card she marked
  // "Chưa nhớ" coming due must not replace the one she is thinking about.
  const holding = useRef(false);
  useEffect(() => {
    holding.current = Boolean(card);
  });
  useEffect(() => {
    window.speechSynthesis?.getVoices();
    const tick = setInterval(() => {
      if (!holding.current) setNow(Date.now());
    }, 30000);
    return () => {
      clearInterval(tick);
      window.speechSynthesis?.cancel();
      speakingWords.clear();
    };
  }, []);
  const rate = useCallback(
    (quality: "again" | "hard" | "good" | "easy") => {
      if (!card) return;
      update((s) => ({
        ...s,
        reviews: {
          ...s.reviews,
          [card.id]: scheduleReview(s.reviews[card.id], quality),
        },
      }));
      setFlipped(false);
      // The next card is chosen from the clock as it is now.
      setNow(clockNow());
    },
    [card, update],
  );
  const speak = useCallback(
    (word: string) => {
      if (!window.speechSynthesis) {
        toast("Trình duyệt chưa hỗ trợ giọng đọc.");
        return;
      }
      window.speechSynthesis.cancel();
      speakingWords.clear();
      const utterance = new SpeechSynthesisUtterance(word);
      const englishVoice = window.speechSynthesis
        .getVoices()
        .find((v) => v.lang.toLowerCase().startsWith("en"));
      utterance.lang = "en-GB";
      try {
        if (englishVoice) utterance.voice = englishVoice;
      } catch {
        // Synthetic or extension-shimmed voice objects may not be native SpeechSynthesisVoice instances.
      }
      utterance.rate = 0.85;
      utterance.onend = () => {
        speakingWords.delete(utterance);
      };
      utterance.onerror = (event) => {
        speakingWords.delete(utterance);
        if (event.error !== "interrupted" && event.error !== "canceled")
          toast(
            "Không phát được âm thanh. Kiểm tra giọng đọc của trình duyệt.",
          );
      };
      speakingWords.add(utterance);
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        speakingWords.delete(utterance);
        toast("Không phát được âm thanh. Kiểm tra giọng đọc của trình duyệt.");
      }
    },
    [toast],
  );
  useEffect(() => {
    if (mode !== "review" || !card) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.querySelector(".tour-layer, .dict-popover, .sidebar.open"))
        return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']"))
        return;
      if (event.code === "Space") {
        // A focused button activates itself on Space; let the browser do it once.
        if (target?.closest("button, a")) return;
        event.preventDefault();
        setFlipped((current) => !current);
        return;
      }
      if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        speak(card.word);
        return;
      }
      if (!flipped) return;
      if (event.key === "1") rate("again");
      else if (event.key === "2") rate("hard");
      else if (event.key === "3") rate("good");
      else if (event.key === "4") rate("easy");
    };
    const onKeyPress = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.querySelector(".tour-layer, .dict-popover, .sidebar.open"))
        return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "button, a, input, textarea, select, [contenteditable='true']",
        )
      )
        return;
      if (event.code === "Space" || event.key === " ") {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keypress", onKeyPress);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keypress", onKeyPress);
    };
  }, [mode, card, flipped, rate, speak]);
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow" lang="en">
            <Leaf size={15} />A LITTLE GARDEN OF WORDS
          </div>
          <h1>Gieo một từ. Nuôi một thói quen.</h1>
          <p>
            Thử nhớ nghĩa và đặt một câu trước khi lật thẻ. Không nhớ cũng không
            sao.
          </p>
        </div>
        <span className="pill">
          {learned}/{deck.length} từ đã khám phá
          {mine.length ? ` · ${mine.length} tự thêm` : ""}
        </span>
      </div>
      <div className="filters">
        <button
          type="button"
          className={`filter ${mode === "review" ? "active" : ""}`}
          onClick={() => setMode("review")}
          aria-pressed={mode === "review"}
        >
          Ôn hôm nay · {due.length}
        </button>
        <button
          type="button"
          className={`filter ${mode === "all" ? "active" : ""}`}
          onClick={() => setMode("all")}
          aria-pressed={mode === "all"}
        >
          Tất cả từ vựng
        </button>
        {mode === "all" && (
          <input
            className="search-input"
            aria-label="Tìm từ vựng"
            placeholder="Tìm từ, nghĩa hoặc chủ đề…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        )}
      </div>
      {mode === "review" ? (
        <div className="content-grid">
          <div>
            {card ? (
              <>
                <div className="vocab-toolbar">
                  <span className="pill">{card.topic}</span>
                  <div className="vocab-toolbar-actions">
                    {(() => {
                      const syms = card.ipa ? parseIpaSymbols(card.ipa) : [];
                      const focus =
                        syms.find((p) => p.trickyForVi) ?? syms[0] ?? null;
                      return focus ? (
                        <Link
                          href={`/ipa?sound=${focus.id}`}
                          className="vocab-ipa-link"
                          prefetch={false}
                        >
                          Khẩu hình /{focus.symbol}/
                        </Link>
                      ) : null;
                    })()}
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Nghe phát âm ${card.word}`}
                      onClick={() => speak(card.word)}
                    >
                      <Volume2 size={20} />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className={`flashcard ${flipped ? "is-flipped" : ""}`}
                  onClick={() => setFlipped((f) => !f)}
                  aria-label={
                    flipped ? "Lật về mặt từ" : "Lật thẻ để xem nghĩa"
                  }
                >
                  <div
                    className="flashcard-face"
                    key={`${card.id}-${flipped ? "back" : "front"}`}
                  >
                    <span className="panel-label" lang="en">
                      {flipped ? "A WORD TO KEEP" : "CAN YOU REMEMBER?"}
                    </span>
                    <h2>{card.word}</h2>
                    {flipped ? (
                      <>
                        <span className="meaning">{card.meaning}</span>
                        <p className="example" lang="en">
                          “{card.example}”
                        </p>
                      </>
                    ) : (
                      <>
                        {card.ipa ? (
                          <span className="ipa">{card.ipa}</span>
                        ) : null}
                        <small>Chạm để lật thẻ · Hãy thử nhớ trước nhé</small>
                      </>
                    )}
                  </div>
                </button>
                {flipped ? (
                  <div className="review-buttons">
                    {(
                      [
                        { key: "again", label: "Chưa nhớ" },
                        { key: "hard", label: "Hơi khó" },
                        { key: "good", label: "Nhớ rồi" },
                        { key: "easy", label: "Rất dễ" },
                      ] as const
                    ).map((r) => {
                      const next = scheduleReview(
                        state.reviews[card.id],
                        r.key,
                        new Date(now),
                      );
                      return (
                        <button
                          type="button"
                          key={r.key}
                          onClick={() => rate(r.key)}
                        >
                          {r.label}
                          <small>
                            {next.interval < 1
                              ? "10 phút nữa"
                              : `${next.interval} ngày nữa`}
                          </small>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="help-copy" style={{ textAlign: "center" }}>
                    Lật thẻ (hoặc nhấn phím Cách), rồi chọn 1–4 theo mức nhớ
                    thật của mình; nhấn R để nghe phát âm.
                  </p>
                )}
              </>
            ) : (
              <div className="empty-state">
                <CheckCircle2 size={38} />
                <h2>Vườn từ đã được chăm rồi!</h2>
                <p>
                  Hôm nay {state.profile.name} đã ôn hết những từ đến hạn.{" "}
                  {returning
                    ? `${returning} từ vừa chọn “Chưa nhớ” sẽ quay lại sau ít phút, ngay trên trang này.`
                    : "Lịch ôn sẽ tự mở lại khi tới lượt."}
                </p>
                <Link href="/practice" className="button primary">
                  Khám phá một bài mới
                  <ArrowRight size={16} />
                </Link>
              </div>
            )}
          </div>
          <aside className="stack" aria-label="Cách ôn lại">
            <section className="panel">
              <h2>Nhớ lâu, không nhồi nhét</h2>
              <ul className="tips-list">
                <li>Chưa nhớ: gặp lại sau 10 phút.</li>
                <li>Hơi khó: ôn lại sau một ngày.</li>
                <li>Nhớ rồi, Rất dễ: khoảng cách tăng dần theo các lần ôn.</li>
                <li>
                  Đặt một câu liên quan đến chính mình giúp từ có ý nghĩa hơn.
                </li>
                <li>
                  Bôi đen hoặc nhấp đúp từ tiếng Anh trong bài học để xem nghĩa
                  và gieo thẳng vào vườn.
                </li>
              </ul>
              <p className="help-copy">
                Lịch ôn là thuật toán đơn giản điều chỉnh theo mức nhớ tự đánh
                giá; không phải phép đo trí nhớ.
              </p>
            </section>
            <section className="vocab-teaser">
              <h2>Học ít mà sâu.</h2>
              <p>
                Một từ dùng được trong bài nói đáng giá hơn một danh sách dài
                chỉ vừa đọc qua.
              </p>
              <Link
                href="/ipa"
                className="text-link"
                prefetch={false}
                style={{ marginTop: 10 }}
              >
                Xem khẩu hình 44 âm IPA
                <ArrowRight size={14} />
              </Link>
            </section>
          </aside>
        </div>
      ) : (
        <>
          {waiting > 0 ? (
            <p className="help-copy" style={{ marginTop: 0 }}>
              Còn {waiting} thẻ nữa đang chờ: mỗi thẻ đó lấy đúng một câu trong
              một bài Đọc hoặc Nghe, nên nó chỉ vào vườn khi{" "}
              {state.profile.name} đã học bài ấy.
            </p>
          ) : null}
          <div className="vocab-list">
            {listed.map((v) => (
              <div className="vocab-list-item" key={v.id}>
                <div>
                  <div className="vocab-item-head">
                    <strong>{v.word}</strong>
                    {v.ipa ? (
                      <span className="vocab-item-ipa">{v.ipa}</span>
                    ) : null}
                    {added.has(v.id) && (
                      <span className="confidence-pill">Tự thêm</span>
                    )}
                  </div>
                  <small>
                    {v.meaning} · {v.topic}
                  </small>
                  <small>
                    {state.reviews[v.id]
                      ? `Lần ôn tiếp: ${dueLabel(state.reviews[v.id].due)}`
                      : "Chưa ôn"}
                  </small>
                  <p className="help-copy" lang="en">
                    {v.example}
                  </p>
                  {editingId === v.id && (
                    <div className="vocab-edit-row">
                      <input
                        type="text"
                        className="search-input"
                        aria-label={`Nghĩa mới cho ${v.word}`}
                        value={editingText}
                        maxLength={240}
                        onChange={(event) => setEditingText(event.target.value)}
                        onKeyDown={(event) => {
                          if (
                            event.nativeEvent.isComposing ||
                            event.keyCode === 229
                          )
                            return;
                          if (event.key === "Escape") {
                            event.preventDefault();
                            setEditingId(null);
                            return;
                          }
                          if (event.key === "Enter") {
                            event.preventDefault();
                            if (!editingText.trim()) return;
                            update((current) =>
                              updateCustomWordMeaning(
                                current,
                                v.id,
                                editingText,
                              ),
                            );
                            setEditingId(null);
                            toast(`Đã cập nhật nghĩa của “${v.word}”.`);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="button primary small"
                        onClick={() => {
                          if (!editingText.trim()) return;
                          update((current) =>
                            updateCustomWordMeaning(current, v.id, editingText),
                          );
                          setEditingId(null);
                          toast(`Đã cập nhật nghĩa của “${v.word}”.`);
                        }}
                      >
                        Lưu
                      </button>
                      <button
                        type="button"
                        className="button secondary small"
                        onClick={() => setEditingId(null)}
                      >
                        Huỷ
                      </button>
                    </div>
                  )}
                </div>
                <div className="vocab-list-actions">
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Nghe phát âm ${v.word}`}
                    onClick={() => speak(v.word)}
                  >
                    <Volume2 size={18} />
                  </button>
                  {v.id.startsWith(CUSTOM_WORD_PREFIX) &&
                    editingId !== v.id && (
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => {
                          setEditingId(v.id);
                          setEditingText(v.meaning);
                        }}
                      >
                        Sửa nghĩa
                      </button>
                    )}
                  {added.has(v.id) && (
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => {
                        if (
                          !window.confirm(
                            `Bỏ “${v.word}” khỏi vườn từ vựng? Lịch ôn của thẻ này cũng mất.`,
                          )
                        )
                          return;
                        update((current) =>
                          v.id.startsWith(CUSTOM_WORD_PREFIX)
                            ? removeCustomWord(current, v.id)
                            : removeSavedWord(current, v.id.replace("w:", "")),
                        );
                        toast(`Đã bỏ “${v.word}” khỏi vườn từ vựng.`);
                      }}
                    >
                      Bỏ khỏi vườn
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {listed.length === 0 && (
            <p className="help-copy">
              Chưa tìm thấy từ phù hợp. Thử tìm bằng tiếng Anh nhé.
            </p>
          )}
        </>
      )}
    </div>
  );
}
/**
 * The shape of the learner's mistakes, not the list of them. A notebook of
 * individual cards says what went wrong; this says what keeps going wrong, and
 * sends her straight at it.
 */
function WeakSpots() {
  const { state } = useStudy();
  const types = questionTypeStats(state);
  if (!types.length) return null;
  const ranked = [...types].sort(
    (a, b) => b.wrong / b.asked - a.wrong / a.asked || b.asked - a.asked,
  );
  // While no kind of question has enough behind it to say anything, the rows
  // are all "too few to tell": the card is folded to its heading, so the
  // mistakes themselves, which are what the page is for, are not pushed down
  // the screen by a table of nothing. It opens as soon as there is something
  // to read.
  const anyEnough = types.some((type) => type.asked >= TYPE_EVIDENCE_MINIMUM);
  return (
    <details className="panel weak-spots" open={anyEnough}>
      <summary>
        <div className="section-heading">
          <div>
            <h2>Chỗ mình hay vấp</h2>
            <p>
              Tính trên lần đầu gặp mỗi bài, vì làm lại bài đã biết đáp án thì
              không nói lên điều gì.
            </p>
          </div>
        </div>
        <span className="weak-toggle">
          {anyEnough ? "" : "Chưa đủ bài để kết luận"}
          <ChevronDown size={18} aria-hidden />
        </span>
      </summary>
      <ul>
        {ranked.map((type) => {
          const enough = type.asked >= TYPE_EVIDENCE_MINIMUM;
          const lesson = lessonForType(state, type.tag);
          return (
            <li key={type.tag}>
              <div className="weak-head">
                <strong>{type.tag}</strong>
                <span>
                  {enough
                    ? `Sai ${type.wrong}/${type.asked} câu`
                    : `Mới làm ${type.asked} câu — chưa đủ để kết luận`}
                </span>
              </div>
              {enough && (
                <div
                  className="skill-progress-track"
                  role="img"
                  aria-label={`Sai ${type.wrong} trên ${type.asked} câu dạng ${type.tag}`}
                >
                  <span
                    style={{
                      width: `${Math.round((type.wrong / type.asked) * 100)}%`,
                    }}
                  />
                </div>
              )}
              <div className="weak-foot">
                {type.confidentWrong > 0 && (
                  <span className="confidence-pill priority">
                    {type.confidentWrong} câu sai dù đã chọn “Rất chắc”
                  </span>
                )}
                {lesson && (
                  <Link className="text-link" href={`/practice/${lesson.id}`}>
                    Luyện dạng này
                    <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="help-copy">
        Kế hoạch mỗi ngày cũng ưu tiên hai dạng đang sai nhiều nhất, nên{" "}
        {state.profile.name} không phải tự nhớ danh sách này.
      </p>
    </details>
  );
}
/**
 * How many cards the notebook shows before asking whether to show more.
 *
 * One full paper answered badly files seventy-five cards at once — measured,
 * not guessed — and the page rendered every one of them, each carrying its own
 * passage or transcript. On a phone that is a wall rather than a notebook. The
 * order is unchanged (confident mistakes first, then the ones repeated most),
 * so the ones worth doing first are the ones on screen.
 */
const MISTAKE_PAGE = 10;
export function MistakesPage() {
  const { state, update, toast } = useStudy();
  const [filter, setFilter] = useState<"due" | "all">("due");
  const [shown, setShown] = useState(MISTAKE_PAGE);
  const [now, setNow] = useState(() => Date.now());
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<string[]>([]);
  const all = mistakes(state, new Date(now));
  // `due` already accounts for a question the learner has since answered
  // correctly, so a corrected mistake stops being asked for.
  const filtered = all.filter(
    (m) => filter === "all" || revealed.includes(m.key) || m.due,
  );
  const fixed = all.filter((m) => m.fixed).length;
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  function review(id: string, answer: number) {
    if (chosen[id] === undefined) {
      toast("Chọn một đáp án trước khi kiểm tra nhé.");
      return;
    }
    setRevealed((r) => [...r, id]);
    const correct = chosen[id] === answer;
    update((s) => ({
      ...s,
      mistakeReviews: {
        ...s.mistakeReviews,
        [id]: scheduleReview(s.mistakeReviews[id], correct ? "good" : "again"),
      },
    }));
    toast(
      correct
        ? `${state.profile.name} đã hiểu lại câu này. Hẹn lần ôn tiếp theo!`
        : "Đọc giải thích rồi thử lại sau 10 phút nhé.",
    );
  }
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <div className="eyebrow" lang="en">
            <NotebookPen size={15} />
            MISTAKES ARE PART OF LEARNING
          </div>
          <h1>Không phải lỗi. Là điều vừa học.</h1>
          <p>Những câu từng làm mình phân vân, gom lại để lần sau vững hơn.</p>
        </div>
        <div className="mistake-signals">
          <span className="pill">{all.length - fixed} câu đang cần sửa</span>
          {fixed > 0 && (
            <span className="confidence-pill">{fixed} câu đã sửa được</span>
          )}
        </div>
      </div>
      <WeakSpots />
      <div className="filters">
        <button
          type="button"
          className={`filter ${filter === "due" ? "active" : ""}`}
          onClick={() => setFilter("due")}
          aria-pressed={filter === "due"}
        >
          Đến lúc ôn
        </button>
        <button
          type="button"
          className={`filter ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
          aria-pressed={filter === "all"}
        >
          Tất cả câu từng sai
        </button>
      </div>
      {filtered.length ? (
        <div className="stack">
          {filtered.slice(0, shown).map((item, i) => {
            const seen = revealed.includes(item.key);
            return (
              <section className="panel" key={item.key}>
                <div className="section-heading">
                  <div>
                    <div className="mistake-signals">
                      <span className="pill">{item.question.tag}</span>
                      {item.confidence && (
                        <span
                          className={`confidence-pill ${item.confidence === "sure" ? "priority" : ""}`}
                        >
                          {item.confidence === "sure"
                            ? "Ưu tiên · Đã rất chắc"
                            : item.confidence === "unsure"
                              ? "Đã chưa chắc"
                              : "Đã đoán"}
                        </span>
                      )}
                      {item.wrongCount > 1 && (
                        <span className="confidence-pill">
                          Sai {item.wrongCount} lần
                        </span>
                      )}
                      {item.fixed && (
                        <span className="confidence-pill">
                          Lần gần nhất đã làm đúng
                        </span>
                      )}
                    </div>
                    <p>
                      <span lang="en">{item.lesson.title}</span> ·{" "}
                      {dayLabel(item.date)}
                    </p>
                  </div>
                  <Link
                    href={`/practice/${item.lesson.id}`}
                    className="text-link"
                  >
                    Mở bài gốc
                    <ArrowRight size={14} />
                  </Link>
                </div>
                <details>
                  <summary>
                    {item.lesson.skill === "listening"
                      ? "Nghe lại ngữ liệu"
                      : "Đọc lại ngữ liệu"}
                  </summary>
                  {item.lesson.skill === "listening" ? (
                    <AudioPlayer text={item.lesson.text} />
                  ) : (
                    <div className="passage" lang="en">
                      {item.lesson.text}
                    </div>
                  )}
                </details>
                <div style={{ marginTop: 18 }}>
                  <QuestionCard
                    question={item.question}
                    index={i}
                    chosen={chosen[item.key]}
                    submitted={seen}
                    skill={item.lesson.skill}
                    notes={
                      <QuestionNotes
                        place={lessonQuestionPlace(item.lesson, item.question)}
                      />
                    }
                    onChoose={(v) =>
                      setChosen((c) => ({ ...c, [item.key]: v }))
                    }
                  />
                </div>
                {wordCardFor(item.question.id) && (
                  <p className="saved-word-add">
                    {state.savedWords?.[item.question.id] ? (
                      <span className="confidence-pill">
                        <Leaf size={12} />
                        Đã thêm “{wordCardFor(item.question.id).word}” vào vườn
                        từ
                      </span>
                    ) : wordHasAuthoredCard(item.question.id) ? (
                      <span className="confidence-pill">
                        <Leaf size={12} />“{wordCardFor(item.question.id).word}”
                        đã có sẵn trong vườn từ
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="button secondary small"
                        onClick={() => {
                          update((s) => addSavedWord(s, item.question.id));
                          toast(
                            `Đã thêm “${wordCardFor(item.question.id).word}” vào vườn từ vựng.`,
                          );
                        }}
                      >
                        <Leaf size={14} />
                        Thêm “{wordCardFor(item.question.id).word}” vào vườn từ
                      </button>
                    )}
                  </p>
                )}
                {!seen ? (
                  <button
                    type="button"
                    className={`button ${chosen[item.key] !== undefined ? "primary" : "ghost"} small`}
                    onClick={() => review(item.key, item.question.answer)}
                  >
                    <RotateCcw size={14} />
                    Kiểm tra lại
                  </button>
                ) : (
                  <p className="help-copy">
                    Đã xếp lịch ôn tiếp:{" "}
                    {dueLabel(state.mistakeReviews[item.key].due)}.
                  </p>
                )}
              </section>
            );
          })}
          {filtered.length > shown ? (
            <div className="panel" style={{ textAlign: "center" }}>
              <p className="help-copy">
                Đang hiện {shown} trong {filtered.length} câu. Sổ xếp câu sai dù
                đã chọn “Rất chắc” lên trước, rồi tới câu sai nhiều lần nhất.
              </p>
              <button
                type="button"
                className="button secondary"
                onClick={() => setShown((count) => count + MISTAKE_PAGE)}
              >
                Xem thêm {Math.min(MISTAKE_PAGE, filtered.length - shown)} câu
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="empty-state">
          <NotebookPen size={36} />
          <h2>
            {all.length
              ? "Hôm nay không còn câu đến hạn."
              : "Một cuốn sổ đang chờ những bài học."}
          </h2>
          <p>
            {all.length
              ? "Bạn có thể xem lại tất cả câu từng sai hoặc bắt đầu một bài khác."
              : "Sau mỗi bài Nghe hoặc Đọc, câu sai sẽ tự xuất hiện ở đây cùng giải thích. Mình không cần nhớ mọi lỗi một mình."}
          </p>
          <Link href="/practice" className="button primary">
            Luyện một bài nhỏ
            <ArrowRight size={16} />
          </Link>
        </div>
      )}
    </div>
  );
}
