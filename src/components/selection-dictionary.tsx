"use client";
import { BookmarkPlus, Check, Volume2, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  extractContextSentence,
  lookupSelection,
  normalizeLookupQuery,
  type DictionaryEntry,
} from "@/lib/dictionary";
import { allLessons } from "@/lib/full-exam-content";
import {
  CUSTOM_WORD_PREFIX,
  addCustomWord,
  findDeckWord,
  updateCustomWordMeaning,
} from "@/lib/learning";
import { useStudy } from "./study-provider";
import { TOUR_OPEN_EVENT } from "@/lib/tour";

type ActiveLookup = {
  pathname: string;
  query: string;
  rect: { top: number; bottom: number; left: number; width: number };
  viewport: { width: number; height: number };
  example: string;
  topic: string;
  loading: boolean;
  entry: DictionaryEntry | null;
};

/** Held until `end` so Chrome does not garbage-collect a spoken word mid-play. */
const activeUtterances = new Set<SpeechSynthesisUtterance>();

function resolveTopic(pathname: string): string {
  if (pathname.startsWith("/practice/")) {
    const lessonId = pathname.slice("/practice/".length).split("/")[0];
    const lesson = allLessons.find((item) => item.id === lessonId);
    if (lesson) return lesson.topic;
  }
  if (pathname.startsWith("/papers/")) {
    const id = pathname.slice("/papers/".length).split("/")[0];
    return id === "review-1309" ? "Review 13/09" : `Đề ${id}`;
  }
  if (pathname.startsWith("/exam")) return "Phòng thi thử";
  if (pathname.startsWith("/vocabulary")) return "Vườn từ vựng";
  if (pathname.startsWith("/mistakes")) return "Sổ tay lỗi sai";
  if (pathname.startsWith("/notes")) return "Sổ ghi chú";
  if (pathname.startsWith("/guide")) return "Cẩm nang VSTEP";
  return "Từ tra trong bài";
}

function isAllowedSelectionTarget(node: Node | null): HTMLElement | null {
  if (!node) return null;
  const element =
    node.nodeType === Node.ELEMENT_NODE
      ? (node as HTMLElement)
      : node.parentElement;
  if (!element) return null;

  // Never intercept inputs, links, navigation chrome, decorative English badges,
  // active flashcards on /vocabulary, or active radio option labels.
  if (
    element.closest(
      "input, textarea, select, button, a[href], [contenteditable='true'], .dict-popover, .tour-layer, .sidebar, .topbar, .app-footer, .eyebrow, .panel-label, .goal-orbit, .capsule, .flashcard, .hl-pick",
    )
  ) {
    return null;
  }
  const optionLabel = element.closest("label");
  if (optionLabel?.querySelector("input:not(:disabled)")) {
    return null;
  }
  const markable = element.closest(".markable");
  if (markable?.querySelector(".mark-toggle.on")) {
    return null;
  }
  return element.closest<HTMLElement>('[lang="en"]');
}

function computePopoverCoords(
  rect: ActiveLookup["rect"],
  viewport: ActiveLookup["viewport"],
  withInput: boolean,
) {
  const width = Math.min(340, viewport.width - 24);
  const estimatedHeight = withInput ? 250 : 200;
  const centeredLeft = rect.left + rect.width / 2 - width / 2;
  const left = Math.max(
    12,
    Math.min(viewport.width - width - 12, centeredLeft),
  );
  const maxTop = Math.max(10, viewport.height - estimatedHeight - 12);

  const roomBelow = viewport.height - rect.bottom;
  const rawTop =
    roomBelow >= estimatedHeight + 14 || rect.top < estimatedHeight + 14
      ? rect.bottom + 8
      : rect.top - estimatedHeight - 8;
  const top = Math.max(10, Math.min(maxTop, rawTop));

  return { top, left };
}

export function SelectionDictionary() {
  const pathname = usePathname();
  const { state, update, toast } = useStudy();
  const [lookup, setLookup] = useState<ActiveLookup | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftMeaning, setDraftMeaning] = useState("");
  const scrollOrigin = useRef<{
    windowY: number;
    panel: HTMLElement | null;
    panelTop: number;
  }>({
    windowY: 0,
    panel: null,
    panelTop: 0,
  });
  const requestSeq = useRef(0);

  // Strict exam-room lock: no dictionary while any timed exam is running.
  const timedExamActive = Boolean(
    pathname.startsWith("/exam") && state.exam && !state.exam.finished,
  );

  const inputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => {
    requestSeq.current += 1;
    if (activeUtterances.size > 0 && typeof window !== "undefined") {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore synthesis cancel errors on unsupported browsers.
      }
      activeUtterances.clear();
    }
    setLookup(null);
    setEditing(false);
    setDraftMeaning("");
  }, []);

  useEffect(
    () => () => {
      if (activeUtterances.size > 0 && typeof window !== "undefined") {
        try {
          window.speechSynthesis?.cancel();
        } catch {
          // Ignore synthesis cancel errors on unmount.
        }
        activeUtterances.clear();
      }
    },
    [],
  );

  useEffect(() => {
    if (!editing) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [editing]);

  const speakWord = useCallback(
    (word: string) => {
      if (typeof window === "undefined" || !window.speechSynthesis) {
        toast("Trình duyệt chưa hỗ trợ giọng đọc.");
        return;
      }
      window.speechSynthesis.cancel();
      activeUtterances.clear();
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
      utterance.rate = 0.88;
      utterance.onend = () => {
        activeUtterances.delete(utterance);
      };
      utterance.onerror = (event) => {
        activeUtterances.delete(utterance);
        if (event.error !== "interrupted" && event.error !== "canceled") {
          toast(
            "Không phát được âm thanh. Kiểm tra giọng đọc của trình duyệt.",
          );
        }
      };
      activeUtterances.add(utterance);
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        activeUtterances.delete(utterance);
        toast("Không phát được âm thanh. Kiểm tra giọng đọc của trình duyệt.");
      }
    },
    [toast],
  );

  useEffect(() => {
    if (timedExamActive) return;

    const inspectSelection = () => {
      if (
        document.body.classList.contains("exam-immersive") ||
        document.querySelector(".tour-layer, .sidebar.open")
      ) {
        close();
        return;
      }
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        return;
      }
      const raw = selection.toString();
      const query = normalizeLookupQuery(raw);
      if (!query) return;

      const anchorLang = isAllowedSelectionTarget(selection.anchorNode);
      const focusLang = isAllowedSelectionTarget(selection.focusNode);
      if (!anchorLang || anchorLang !== focusLang) return;

      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;

      const contextContainer =
        anchorLang.closest(
          ".passage, .paper-text, q, p, li, legend, blockquote",
        ) ?? anchorLang;
      const example = extractContextSentence(
        contextContainer.textContent ?? query,
        query,
      );
      let scrollPanel: HTMLElement | null = anchorLang;
      while (scrollPanel && scrollPanel !== document.body) {
        if (scrollPanel.scrollHeight > scrollPanel.clientHeight + 4) break;
        scrollPanel = scrollPanel.parentElement;
      }
      if (scrollPanel === document.body) scrollPanel = null;

      const topic = resolveTopic(pathname);
      const seq = ++requestSeq.current;
      scrollOrigin.current = {
        windowY: window.scrollY,
        panel: scrollPanel,
        panelTop: scrollPanel?.scrollTop ?? 0,
      };

      setEditing(false);
      setDraftMeaning("");
      setLookup({
        pathname,
        query,
        rect: {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          width: rect.width,
        },
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        example,
        topic,
        loading: true,
        entry: null,
      });

      void lookupSelection(query)
        .then((entry) => {
          if (requestSeq.current !== seq) return;
          setLookup((current) =>
            current
              ? {
                  ...current,
                  loading: false,
                  entry,
                }
              : null,
          );
          if (entry) setDraftMeaning(entry.meaning);
        })
        .catch(() => {
          if (requestSeq.current !== seq) return;
          setLookup((current) =>
            current
              ? {
                  ...current,
                  loading: false,
                  entry: null,
                }
              : null,
          );
        });
    };

    let timer = 0;
    const onPointerUp = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest(".dict-popover")) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed) {
          close();
          return;
        }
        inspectSelection();
      }, 25);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" ||
        document.querySelector(".markable .mark-toggle.on")
      ) {
        close();
        return;
      }
      if (event.shiftKey && event.key.startsWith("Arrow")) {
        window.clearTimeout(timer);
        timer = window.setTimeout(inspectSelection, 40);
      }
    };

    const onScroll = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLElement) {
        if (target.closest(".dict-popover")) return;
        const base =
          target === scrollOrigin.current.panel
            ? scrollOrigin.current.panelTop
            : 0;
        if (Math.abs(target.scrollTop - base) > 36) {
          close();
        }
        return;
      }
      if (Math.abs(window.scrollY - scrollOrigin.current.windowY) > 36) {
        close();
      }
    };

    const onDismiss = () => close();

    document.addEventListener("mouseup", onPointerUp);
    document.addEventListener("keyup", onKeyUp);
    window.addEventListener(TOUR_OPEN_EVENT, onDismiss);
    window.addEventListener("resize", onDismiss, { passive: true });
    document.addEventListener("scroll", onScroll, {
      capture: true,
      passive: true,
    });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mouseup", onPointerUp);
      document.removeEventListener("keyup", onKeyUp);
      window.removeEventListener(TOUR_OPEN_EVENT, onDismiss);
      window.removeEventListener("resize", onDismiss);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [pathname, timedExamActive, close]);

  const active =
    lookup && lookup.pathname === pathname && !timedExamActive ? lookup : null;

  if (!active || typeof document === "undefined") return null;

  const targetWord = active.entry?.word ?? active.query.toLowerCase();
  const existing = findDeckWord(state, targetWord);
  const isCustomExisting = Boolean(existing?.id.startsWith(CUSTOM_WORD_PREFIX));
  const isAuthoredExisting = Boolean(existing && !isCustomExisting);
  const showInput =
    editing || (!active.loading && !active.entry && !isAuthoredExisting);
  const coords = computePopoverCoords(active.rect, active.viewport, showInput);

  function handleSave() {
    if (!active) return;
    const meaningToSave = (
      editing ? draftMeaning : (active.entry?.meaning ?? draftMeaning)
    ).trim();
    if (!meaningToSave) {
      toast("Nhập nghĩa tiếng Việt trước khi lưu vào Vườn từ nhé.");
      return;
    }
    if (existing && isCustomExisting) {
      update((current) =>
        updateCustomWordMeaning(current, existing.id, meaningToSave),
      );
      setEditing(false);
      toast(`Đã cập nhật nghĩa của “${existing.word}”.`);
      return;
    }
    if ((state.customWords ?? []).length >= 1000) {
      toast("Vườn từ tự thêm đã đạt giới hạn 1.000 từ.");
      return;
    }
    update(
      (current) =>
        addCustomWord(current, {
          word: targetWord,
          ipa: active.entry?.ipa ?? "",
          pos: active.entry?.pos ?? "",
          meaning: meaningToSave,
          example: active.example,
          topic: active.topic,
        }).state,
    );
    setEditing(false);
    toast(`Đã gieo “${targetWord}” vào Vườn từ vựng.`);
  }

  const showVariant =
    active.entry &&
    active.entry.matchedForm.toLowerCase() !== active.entry.word.toLowerCase();

  return createPortal(
    <div
      role="dialog"
      aria-modal="false"
      aria-label={`Tra từ ${targetWord}`}
      className="dict-popover no-print"
      style={{
        top: `${Math.round(coords.top)}px`,
        left: `${Math.round(coords.left)}px`,
      }}
    >
      <div className="dict-head">
        <div className="dict-title-group">
          <strong className="dict-word" lang="en">
            {targetWord}
          </strong>
          {active.entry?.pos && (
            <span className="dict-pos">{active.entry.pos}</span>
          )}
          {active.entry?.ipa && (
            <span className="dict-ipa">{active.entry.ipa}</span>
          )}
        </div>
        <div className="dict-head-actions">
          <button
            type="button"
            className="icon-button dict-icon"
            aria-label={`Nghe phát âm ${targetWord}`}
            onClick={() => speakWord(targetWord)}
          >
            <Volume2 size={16} aria-hidden />
          </button>
          <button
            type="button"
            className="icon-button dict-icon"
            aria-label="Đóng khung tra từ"
            onClick={close}
          >
            <X size={15} aria-hidden />
          </button>
        </div>
      </div>

      {showVariant && (
        <p className="dict-variant">
          Dạng gốc của <span lang="en">“{active.entry!.matchedForm}”</span>
        </p>
      )}

      {active.loading ? (
        <p className="dict-meaning muted">Đang tra từ điển…</p>
      ) : active.entry ? (
        <p className="dict-meaning">
          {isCustomExisting && existing
            ? existing.meaning
            : active.entry.meaning}
        </p>
      ) : (
        <p className="dict-meaning muted">
          Từ này chưa có sẵn nghĩa trong từ điển — bạn có thể tự ghi nghĩa bên
          dưới để lưu kèm câu ví dụ.
        </p>
      )}

      {showInput && (
        <input
          ref={inputRef}
          type="text"
          className="dict-input"
          aria-label="Nghĩa tiếng Việt muốn lưu"
          placeholder="Nhập nghĩa tiếng Việt theo ngữ cảnh này…"
          value={draftMeaning}
          maxLength={240}
          onChange={(event) => setDraftMeaning(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (event.key === "Enter") {
              event.preventDefault();
              handleSave();
            }
          }}
        />
      )}

      {!active.loading && (
        <div className="dict-actions">
          {isAuthoredExisting ? (
            <span className="dict-saved">
              <Check size={14} aria-hidden />
              Đã có sẵn trong Vườn từ
            </span>
          ) : isCustomExisting && !editing ? (
            <>
              <span className="dict-saved">
                <Check size={14} aria-hidden />
                Đã lưu vào Vườn từ
              </span>
              <button
                type="button"
                className="text-link dict-link"
                onClick={() => {
                  setDraftMeaning(existing?.meaning ?? "");
                  setEditing(true);
                }}
              >
                Sửa nghĩa
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="button primary small dict-save-btn"
                onClick={handleSave}
              >
                <BookmarkPlus size={14} aria-hidden />
                {isCustomExisting ? "Lưu nghĩa mới" : "Lưu vào Vườn từ"}
              </button>
              {active.entry && (
                <button
                  type="button"
                  className="text-link dict-link"
                  onClick={() => {
                    if (!editing && !draftMeaning) {
                      setDraftMeaning(
                        isCustomExisting && existing
                          ? existing.meaning
                          : active.entry!.meaning,
                      );
                    }
                    setEditing((value) => !value);
                  }}
                >
                  {editing ? "Ẩn sửa" : "Sửa nghĩa"}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
