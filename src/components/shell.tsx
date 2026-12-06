"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Cloud,
  LayoutDashboard,
  Route,
  BookOpen,
  Timer,
  Layers,
  Library,
  NotebookPen,
  StickyNote,
  ChartNoAxesCombined,
  Settings,
  Heart,
  Flame,
  ChevronRight,
  Menu,
  X,
  Sparkles,
  CircleHelp,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useStudy } from "./study-provider";
import { watchErrors } from "@/lib/error-log";
import { studyStreak, daysUntil, todayPlan } from "@/lib/learning";
import { downloadJson } from "@/lib/download";
import { TOUR_OPEN_EVENT, requestGuidedTour } from "@/lib/tour";
const nav = [
  { href: "/", label: "Góc học hôm nay", icon: LayoutDashboard },
  { href: "/journey", label: "Lộ trình của mình", icon: Route },
  { href: "/practice", label: "Luyện 4 kỹ năng", icon: BookOpen },
  { href: "/exam", label: "Phòng thi thử", icon: Timer },
  { href: "/papers", label: "Kho đề luyện", icon: Library },
  { href: "/vocabulary", label: "Vườn từ vựng", icon: Layers },
  { href: "/mistakes", label: "Sổ tay lỗi sai", icon: NotebookPen },
  { href: "/notes", label: "Sổ ghi chú", icon: StickyNote },
  { href: "/progress", label: "Nhìn lại tiến bộ", icon: ChartNoAxesCombined },
];
// Pages outside the main navigation; anything else is an error page and must
// not borrow another page's name.
function otherLabel(pathname: string) {
  if (pathname.startsWith("/guide")) return "Cẩm nang VSTEP";
  if (pathname.startsWith("/settings")) return "Cài đặt của mình";
  if (pathname.startsWith("/offline")) return "Đang ngoại tuyến";
  return "Không tìm thấy trang";
}
export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state, ready, storageError, recoveryBackups } = useStudy();
  const [mobile, setMobile] = useState(false);
  const [drawerAnimating, setDrawerAnimating] = useState(false);
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const prevPath = useRef(pathname);
  const openDrawer = () => {
    setDrawerAnimating(true);
    setMobile(true);
  };
  const closeDrawer = () => {
    if (mobile) setDrawerAnimating(true);
    setMobile(false);
  };
  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;
    if (!window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
    if (
      document.activeElement instanceof HTMLElement &&
      sidebar.current?.contains(document.activeElement)
    ) {
      document.activeElement.blur();
    }
  }, [pathname]);
  // Keep the last few runtime errors on the device so the bug report button
  // in Settings has something factual to carry.
  useEffect(() => watchErrors(), []);
  // Offline support, production only: a service worker in development would
  // serve yesterday's build back to the person editing it.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    // The release is part of the worker's address, so each deployment installs
    // a worker of its own and the caches of the one before last are dropped.
    const release =
      document
        .querySelector('meta[name="may-release"]')
        ?.getAttribute("content") || "local";
    const register = () =>
      navigator.serviceWorker
        .register(`/sw.js?v=${encodeURIComponent(release)}`)
        .catch(() => {
          // Offline is a bonus; a browser that refuses the worker still works.
        });
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  // Today's lessons are the pages she would actually lose on a train, and the
  // worker cannot know which ones they are: the plan comes from her data. Sent
  // once the worker is in charge, so the day's work opens with no network.
  //
  // The plan reads the whole history: about 30 ms at three months of study,
  // measured. Computed on every change of the profile, it made every keystroke
  // of an essay or a scratch page wait for it (45 ms a key, 230 ms at the
  // slowest). It now waits until the profile has been still for two seconds.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!ready || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const paths = todayPlan(state).lessons.map(
        (lesson) => `/practice/${lesson.id}`,
      );
      if (!paths.length) return;
      navigator.serviceWorker.ready
        .then((registration) => {
          if (!cancelled)
            registration.active?.postMessage({ type: "may-warm", paths });
        })
        .catch(() => {
          // No worker, no warming: every page still loads over the network.
        });
    }, 2000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [ready, state]);
  useEffect(() => {
    if (!mobile) return;
    const desktopMedia = window.matchMedia("(min-width: 801px)");
    if (desktopMedia.matches) {
      const reset = window.requestAnimationFrame(() => {
        setDrawerAnimating(false);
        setMobile(false);
      });
      return () => window.cancelAnimationFrame(reset);
    }
    const previousOverflow = document.body.style.overflow;
    const trigger = menuButton.current;
    document.body.style.overflow = "hidden";
    const links = () =>
      Array.from(
        sidebar.current?.querySelectorAll<HTMLElement>("a[href],button") ?? [],
      ).filter((element) => element.offsetParent !== null);
    links()[0]?.focus();
    const onDesktopChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setDrawerAnimating(false);
        setMobile(false);
      }
    };
    const onTourOpen = () => {
      setDrawerAnimating(true);
      setMobile(false);
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerAnimating(true);
        setMobile(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = links();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!sidebar.current?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    desktopMedia.addEventListener("change", onDesktopChange);
    window.addEventListener(TOUR_OPEN_EVENT, onTourOpen);
    window.addEventListener("keydown", keydown);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktopMedia.removeEventListener("change", onDesktopChange);
      window.removeEventListener(TOUR_OPEN_EVENT, onTourOpen);
      window.removeEventListener("keydown", keydown);
      if (!window.matchMedia("(min-width: 801px)").matches) {
        trigger?.focus();
      }
    };
  }, [mobile]);
  const current = nav.find((n) =>
    n.href === "/" ? pathname === "/" : pathname.startsWith(n.href),
  );
  const days = daysUntil(state.profile.examDate);
  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">
        Đến nội dung chính
      </a>
      {mobile && (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="Đóng menu"
          onClick={closeDrawer}
        />
      )}
      <aside
        ref={sidebar}
        className={`sidebar ${mobile ? "open" : ""} ${drawerAnimating ? "animating" : ""}`.trim()}
        aria-label="Menu của Mây"
      >
        <Link className="brand" href="/" prefetch={false} onClick={closeDrawer}>
          <span className="brand-mark">
            <Cloud size={30} fill="currentColor" />
          </span>
          <span>
            mây<span className="brand-dot">.</span>
            <small lang="en">A LITTLE SPACE FOR GÙA</small>
          </span>
        </Link>
        <button
          type="button"
          className="mobile-close icon-button"
          aria-label="Đóng menu"
          onClick={closeDrawer}
        >
          <X />
        </button>
        <div className="workspace-label">
          GÓC HỌC CỦA GÙA <Sparkles size={13} />
        </div>
        <nav aria-label="Điều hướng chính">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              onClick={closeDrawer}
              className={`nav-item ${current?.href === item.href ? "active" : ""}`}
              aria-current={current?.href === item.href ? "page" : undefined}
            >
              <item.icon size={19} />
              <span>{item.label}</span>
              {item.href === "/vocabulary" && <span className="nav-dot" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="love-note">
            <Heart size={19} />
            <p>
              Gùa cứ đi theo nhịp của mình,
              <br />
              chậm mà chắc là được.
            </p>
            <span>Rùa nhỏ vẫn đang tiến về phía trước.</span>
          </div>
          <Link
            className={`nav-item ${pathname === "/guide" ? "active" : ""}`}
            href="/guide"
            prefetch={false}
            onClick={closeDrawer}
          >
            <CircleHelp size={19} />
            Cẩm nang VSTEP
          </Link>
          <Link
            className={`nav-item ${pathname === "/settings" ? "active" : ""}`}
            href="/settings"
            prefetch={false}
            onClick={closeDrawer}
          >
            <Settings size={19} />
            Cài đặt của mình
          </Link>
          <Link
            href="/settings"
            className="profile-link"
            prefetch={false}
            onClick={closeDrawer}
          >
            <span className="avatar">
              {/* By code point: an emoji first letter is two UTF-16 units. */}
              {(Array.from(state.profile.name)[0] ?? "").toUpperCase()}
            </span>
            <span>
              <strong>{state.profile.name}</strong>
              <small>
                {state.profile.name === "Gùa" ? "Rùa nhỏ · " : ""}Hành trình đến{" "}
                {state.profile.target}
              </small>
            </span>
            <ChevronRight size={16} />
          </Link>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              type="button"
              className="mobile-menu icon-button"
              ref={menuButton}
              aria-expanded={mobile}
              aria-label="Mở menu"
              onClick={openDrawer}
            >
              <Menu />
            </button>
            <span>Không gian học tập</span>
            <ChevronRight size={14} />
            <strong>{current?.label ?? otherLabel(pathname)}</strong>
          </div>
          <div className="topbar-right">
            {!(
              pathname.startsWith("/exam") &&
              Boolean(state.exam && !state.exam.finished)
            ) && (
              <button
                type="button"
                className="tour-trigger"
                aria-label="Xem hướng dẫn trang này"
                onClick={() => requestGuidedTour()}
              >
                <CircleHelp size={15} />
                <span className="tour-trigger-label">Hướng dẫn</span>
              </button>
            )}
            <span className="streak-pill">
              <Flame size={16} />
              {studyStreak(state)} ngày
            </span>
            <Link className="target-pill" href="/settings" prefetch={false}>
              <span className="status-dot" />
              Mục tiêu {state.profile.target}
              {days !== null && (
                <span className="countdown">
                  {" "}
                  · {days >= 0 ? `${days} ngày nữa` : "Đã qua ngày dự kiến"}
                </span>
              )}
            </Link>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          {storageError && (
            <div className="notice error" role="alert">
              {storageError}
            </div>
          )}
          {recoveryBackups.length > 0 && (
            <div className="notice" role="status">
              Bộ lưu trữ đã hoạt động lại. Bạn có thể tải bản sao chứa các thay
              đổi chưa lưu trong tab này trước khi đóng trang.
              {recoveryBackups.map((backup, index) => (
                <button
                  key={index}
                  type="button"
                  className="button secondary"
                  onClick={() =>
                    downloadJson(
                      backup,
                      "may-recovery-" +
                        backup.updatedAt.replaceAll(":", "-") +
                        ".json",
                    )
                  }
                >
                  Tải bản sao chưa lưu{" "}
                  {recoveryBackups.length > 1 ? index + 1 : ""}
                </button>
              ))}
            </div>
          )}
          {ready ? (
            children
          ) : (
            <div className="loading-state">
              <Cloud size={36} />
              <p>Đang mở góc học của {state.profile.name}…</p>
            </div>
          )}
        </main>
        <footer className="app-footer">
          <span>
            Made with a little love for Gùa <Heart size={12} />
          </span>
          <span>Đi một chút. Tiến một chút.</span>
        </footer>
      </div>
    </div>
  );
}
