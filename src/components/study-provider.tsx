"use client";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { recordAttempt, type StudyState, type Attempt } from "@/lib/learning";
import {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  updateStudy,
  replaceStudy,
} from "@/lib/study-store";
type Context = {
  state: StudyState;
  ready: boolean;
  storageError: string;
  storageCorrupt: boolean;
  recoveryBackups: readonly StudyState[];
  update: (fn: (s: StudyState) => StudyState) => void;
  addAttempt: (a: Attempt) => void;
  replace: (s: unknown) => void;
  toast: (message: string) => void;
};
const StudyContext = createContext<Context | null>(null);
export function StudyProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const prevPath = useRef(pathname);
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const [toastItem, setToastItem] = useState<{
    text: string;
    leaving: boolean;
    shownAt: number;
  } | null>(null);
  const showToast = useCallback((next: string) => {
    if (!next) {
      setToastItem(null);
      return;
    }
    setToastItem({ text: next, leaving: false, shownAt: Date.now() });
  }, []);
  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;
    const now = Date.now();
    const timer = window.requestAnimationFrame(() => {
      setToastItem((current) => {
        if (!current) return null;
        return now - current.shownAt < 160 ? current : null;
      });
    });
    return () => window.cancelAnimationFrame(timer);
  }, [pathname]);
  useEffect(() => {
    if (!toastItem || toastItem.leaving) return;
    const fadeTimer = setTimeout(() => {
      setToastItem((current) =>
        current ? { ...current, leaving: true } : null,
      );
    }, 4200);
    return () => clearTimeout(fadeTimer);
  }, [toastItem]);
  useEffect(() => {
    if (!toastItem?.leaving) return;
    const clearTimer = setTimeout(() => setToastItem(null), 260);
    return () => clearTimeout(clearTimer);
  }, [toastItem?.leaving]);
  const addAttempt = useCallback(
    (attempt: Attempt) => updateStudy((s) => recordAttempt(s, attempt)),
    [],
  );
  return (
    <StudyContext.Provider
      value={{
        ...snapshot,
        update: updateStudy,
        addAttempt,
        replace: replaceStudy,
        toast: showToast,
      }}
    >
      {children}
      {toastItem && (
        <div
          className={`toast no-print ${toastItem.leaving ? "is-leaving" : ""}`}
          role="status"
          onClick={() =>
            setToastItem((current) =>
              current ? { ...current, leaving: true } : null,
            )
          }
        >
          {toastItem.text}
        </div>
      )}
    </StudyContext.Provider>
  );
}
export function useStudy() {
  const value = useContext(StudyContext);
  if (!value) throw Error("Missing StudyProvider");
  return value;
}
