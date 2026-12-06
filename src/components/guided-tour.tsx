"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useStudy } from "./study-provider";
import {
  chooseMascotDock,
  computeTourLayout,
  markTourSeen,
  resolveTourForPath,
  TOUR_OPEN_EVENT,
  TOURS,
  type ComputedTourLayout,
  type MascotPose,
  type TourId,
  type TourStep,
} from "@/lib/tour";

/**
 * Hand-crafted pastel SVG of "Rùa nhỏ" (Gùa) — Mây's little turtle companion,
 * with gentle pose variations matching each tour step.
 */
export function TurtleMascot({
  pose = "wave",
  className = "",
}: {
  pose?: MascotPose;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      className={`turtle-mascot pose-${pose} ${className}`.trim()}
    >
      {/* Soft ground shadow */}
      <ellipse
        cx="44"
        cy="80"
        rx="24"
        ry="5"
        fill="#7d3b5c"
        fillOpacity="0.12"
      />

      {/* Cozy pastel-rose shell behind/around body */}
      <ellipse
        cx="44"
        cy="51"
        rx="24"
        ry="21"
        fill="#ea95b7"
        stroke="#9f3f69"
        strokeWidth="2"
      />
      {/* Shell scute pattern */}
      <path
        d="M32 42C36 38 52 38 56 42M28 52H60M35 34L39 42M53 34L49 42"
        stroke="#c85c8a"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Cream belly plate */}
      <ellipse
        cx="44"
        cy="56"
        rx="16"
        ry="14"
        fill="#fff6ee"
        stroke="#d8b9aa"
        strokeWidth="1.5"
      />
      <path
        d="M34 53H54M35 60H53"
        stroke="#ead2c4"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Feet */}
      <ellipse
        cx="31"
        cy="72"
        rx="7.5"
        ry="5.5"
        fill="#cfe5d0"
        stroke="#628669"
        strokeWidth="1.8"
      />
      <ellipse
        cx="57"
        cy="72"
        rx="7.5"
        ry="5.5"
        fill="#cfe5d0"
        stroke="#628669"
        strokeWidth="1.8"
      />

      {/* Left arm */}
      <ellipse
        cx="22"
        cy="54"
        rx="6.5"
        ry="5"
        transform="rotate(-20 22 54)"
        fill="#d7ebd8"
        stroke="#628669"
        strokeWidth="1.8"
      />

      {/* Right arm (waves higher on 'wave' pose!) */}
      {pose === "wave" ? (
        <ellipse
          cx="67"
          cy="45"
          rx="7"
          ry="5"
          transform="rotate(-38 67 45)"
          fill="#d7ebd8"
          stroke="#628669"
          strokeWidth="1.8"
          className="turtle-wave-paw"
        />
      ) : (
        <ellipse
          cx="66"
          cy="54"
          rx="6.5"
          ry="5"
          transform="rotate(20 66 54)"
          fill="#d7ebd8"
          stroke="#628669"
          strokeWidth="1.8"
        />
      )}

      {/* Round gentle head */}
      <ellipse
        cx="44"
        cy="29"
        rx="19"
        ry="16.5"
        fill="#ddf0de"
        stroke="#628669"
        strokeWidth="2"
      />

      {/* Rosy cheeks */}
      <ellipse
        cx="30.5"
        cy="33"
        rx="4"
        ry="2.4"
        fill="#f59fc1"
        fillOpacity="0.7"
      />
      <ellipse
        cx="57.5"
        cy="33"
        rx="4"
        ry="2.4"
        fill="#f59fc1"
        fillOpacity="0.7"
      />

      {/* Friendly eyes */}
      <circle cx="36.5" cy="28" r="2.7" fill="#372630" />
      <circle cx="35.6" cy="27" r="0.95" fill="#ffffff" />
      {pose === "wave" ? (
        <path
          d="M49 28.2C50.3 26.2 53.2 26.2 54.5 28.2"
          stroke="#372630"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ) : (
        <>
          <circle cx="51.5" cy="28" r="2.7" fill="#372630" />
          <circle cx="50.6" cy="27" r="0.95" fill="#ffffff" />
        </>
      )}

      {/* Warm little smile */}
      <path
        d="M40.5 34.2C42.2 36.4 45.8 36.4 47.5 34.2"
        stroke="#372630"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Pose accessories */}
      {pose === "listen" && (
        <g>
          <path
            d="M24 28C24 15.5 33 9.5 44 9.5C55 9.5 64 15.5 64 28"
            stroke="#6483b8"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect
            x="20"
            y="23"
            width="6.5"
            height="12"
            rx="3.2"
            fill="#7b99cc"
            stroke="#4c699c"
            strokeWidth="1.6"
          />
          <rect
            x="61.5"
            y="23"
            width="6.5"
            height="12"
            rx="3.2"
            fill="#7b99cc"
            stroke="#4c699c"
            strokeWidth="1.6"
          />
        </g>
      )}

      {pose === "sprout" && (
        <g>
          <path
            d="M44 12.5V6.5"
            stroke="#4e8559"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M44 8C39.5 4 34.5 5.5 35.5 9.8C36.5 13 41.5 12 44 8Z"
            fill="#87c990"
            stroke="#4e8559"
            strokeWidth="1.5"
          />
          <path
            d="M44 8C48.5 4 53.5 5.5 52.5 9.8C51.5 13 46.5 12 44 8Z"
            fill="#9fd8a7"
            stroke="#4e8559"
            strokeWidth="1.5"
          />
        </g>
      )}

      {(pose === "sparkle" || pose === "wave") && (
        <path
          d="M72 18L73.6 22.4L78 24L73.6 25.6L72 30L70.4 25.6L66 24L70.4 22.4L72 18Z"
          fill="#e3955c"
        />
      )}
    </svg>
  );
}

function findVisibleTarget(step: TourStep): HTMLElement | null {
  if (typeof document === "undefined") return null;
  for (const selector of step.selectors) {
    const candidates = document.querySelectorAll<HTMLElement>(selector);
    for (const element of candidates) {
      const style = window.getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        Number(style.opacity) === 0
      )
        continue;
      const rect = element.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4) return element;
    }
  }
  return null;
}

function measureStepLayout(
  step: TourStep,
  cardHeight: number,
): ComputedTourLayout {
  const liveTarget = findVisibleTarget(step);
  const rawRect = liveTarget?.getBoundingClientRect();
  const box = rawRect
    ? {
        top: rawRect.top,
        left: rawRect.left,
        width: rawRect.width,
        height: rawRect.height,
      }
    : null;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = document.documentElement.clientHeight || window.innerHeight;
  return computeTourLayout(
    box,
    { width: vw, height: vh },
    cardHeight,
    step.preferred ?? "bottom",
  );
}

type Session = {
  tourId: TourId;
  stepIndex: number;
  openedOnPath: string;
};

export function GuidedTour() {
  const pathname = usePathname();
  const { state } = useStudy();
  const [session, setSession] = useState<Session | null>(null);
  const [isExamImmersive, setIsExamImmersive] = useState(false);
  const [layout, setLayout] = useState<ComputedTourLayout | null>(null);
  const [measuredCardHeight, setMeasuredCardHeight] = useState(224);
  const cardRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const syncBodyClass = () =>
      setIsExamImmersive(document.body.classList.contains("exam-immersive"));
    syncBodyClass();
    const observer = new MutationObserver(syncBodyClass);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  const timedExamActive =
    isExamImmersive ||
    (pathname.startsWith("/exam") &&
      Boolean(state.exam && !state.exam.finished));

  useEffect(() => {
    const onOpen = (event: Event) => {
      if (timedExamActive) return;
      const detail = (event as CustomEvent<{ tourId?: TourId }>).detail;
      const resolved =
        detail?.tourId && TOURS[detail.tourId]
          ? TOURS[detail.tourId]
          : resolveTourForPath(pathname);
      openerRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      const initialHeight = window.innerWidth < 640 ? 280 : 224;
      setMeasuredCardHeight(initialHeight);
      setLayout(measureStepLayout(resolved.steps[0], initialHeight));
      setSession({
        tourId: resolved.id,
        stepIndex: 0,
        openedOnPath: pathname,
      });
    };
    window.addEventListener(TOUR_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(TOUR_OPEN_EVENT, onOpen);
  }, [pathname, timedExamActive]);

  const active =
    session && session.openedOnPath === pathname && !timedExamActive
      ? session
      : null;

  useEffect(() => {
    if (session && (session.openedOnPath !== pathname || timedExamActive)) {
      const frame = window.requestAnimationFrame(() => {
        setSession(null);
        setLayout(null);
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [session, pathname, timedExamActive]);

  const tour = active ? TOURS[active.tourId] : null;
  const step =
    tour && active
      ? tour.steps[Math.min(active.stepIndex, tour.steps.length - 1)]
      : null;

  const closeTour = useCallback(
    (markSeen = true) => {
      if (active && markSeen) markTourSeen(active.tourId);
      setSession(null);
      setLayout(null);
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener && opener.isConnected) {
        window.requestAnimationFrame(() => opener.focus());
      }
    },
    [active],
  );

  // Synchronously clamp card geometry against its real rendered height before
  // paint so taller mobile/Linux font wrapping never overflows the bottom edge.
  useLayoutEffect(() => {
    if (!active || !step || !cardRef.current) return;
    const measuredHeight = cardRef.current.offsetHeight;
    if (measuredHeight > 0) {
      setMeasuredCardHeight(measuredHeight);
      setLayout(measureStepLayout(step, measuredHeight));
    }
  }, [active, step]);

  // Scroll target into view gently when changing steps, then track its live rect.
  useEffect(() => {
    if (!active || !step) return;
    const target = findVisibleTarget(step);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (target) {
      const rect = target.getBoundingClientRect();
      const outOfSight =
        rect.top < 72 ||
        rect.bottom > window.innerHeight - 40 ||
        rect.height > window.innerHeight * 0.85;
      if (outOfSight) {
        target.scrollIntoView({
          block: rect.height > window.innerHeight * 0.7 ? "start" : "center",
          inline: "nearest",
          behavior: reduced ? "auto" : "smooth",
        });
      }
    }

    let raf = 0;
    const updatePosition = () => {
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(() => {
        const measuredHeight = cardRef.current?.offsetHeight ?? 224;
        setMeasuredCardHeight(measuredHeight);
        setLayout(measureStepLayout(step, measuredHeight));
      });
    };

    updatePosition();
    // Re-measure after smooth scroll settles and whenever card height wraps.
    const settleTimer = window.setTimeout(updatePosition, 280);
    const lateSettleTimer = window.setTimeout(updatePosition, 540);
    const cardObserver =
      typeof ResizeObserver !== "undefined" && cardRef.current
        ? new ResizeObserver(updatePosition)
        : null;
    if (cardObserver && cardRef.current) cardObserver.observe(cardRef.current);
    window.addEventListener("resize", updatePosition, { passive: true });
    window.addEventListener("scroll", updatePosition, {
      capture: true,
      passive: true,
    });
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
      window.clearTimeout(lateSettleTimer);
      cardObserver?.disconnect();
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [active, step]);

  // Focus dialog on open (or when activeElement leaves the card or becomes disabled on Step 1)
  // while keeping focus on Prev when stepping backward between middle steps.
  useEffect(() => {
    if (!active || !tour) return;
    const focusTimer = window.requestAnimationFrame(() => {
      const current = document.activeElement;
      if (
        current instanceof HTMLElement &&
        cardRef.current?.contains(current) &&
        !current.hasAttribute("disabled") &&
        current !== cardRef.current
      ) {
        return;
      }
      const primary =
        cardRef.current?.querySelector<HTMLElement>(".tour-next-btn");
      primary?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeTour(true);
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        if (active.stepIndex < tour.steps.length - 1) {
          setSession((prev) =>
            prev ? { ...prev, stepIndex: prev.stepIndex + 1 } : null,
          );
        } else {
          closeTour(true);
        }
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (active.stepIndex > 0) {
          setSession((prev) =>
            prev ? { ...prev, stepIndex: prev.stepIndex - 1 } : null,
          );
        }
        return;
      }
      if (event.key === "Tab" && cardRef.current) {
        const focusable = Array.from(
          cardRef.current.querySelectorAll<HTMLElement>(
            "button:not(:disabled), [href], [tabindex]:not([tabindex='-1'])",
          ),
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!cardRef.current.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
          return;
        }
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [active, tour, closeTour]);

  if (!active || !tour || !step) return null;

  const isFirst = active.stepIndex === 0;
  const isLast = active.stepIndex === tour.steps.length - 1;
  const resolvedLayout =
    layout ??
    computeTourLayout(
      null,
      {
        width: typeof window === "undefined" ? 1280 : window.innerWidth,
        height: typeof window === "undefined" ? 720 : window.innerHeight,
      },
      224,
      step.preferred ?? "bottom",
    );

  const viewportWidth =
    typeof window === "undefined"
      ? 1280
      : document.documentElement.clientWidth || window.innerWidth;
  const dockSide = chooseMascotDock(
    resolvedLayout,
    viewportWidth,
    measuredCardHeight,
  );

  return (
    <div className="tour-layer no-print">
      {/* Click outside the card to dismiss gently */}
      <div
        className={`tour-scrim-catcher ${resolvedLayout.spotlight ? "has-spotlight" : "no-spotlight"}`}
        aria-hidden="true"
        onClick={() => closeTour(true)}
      />

      {resolvedLayout.spotlight && (
        <div
          className="tour-spotlight"
          aria-hidden="true"
          style={{
            top: `${resolvedLayout.spotlight.top}px`,
            left: `${resolvedLayout.spotlight.left}px`,
            width: `${resolvedLayout.spotlight.width}px`,
            height: `${resolvedLayout.spotlight.height}px`,
          }}
        />
      )}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-step-title"
        aria-describedby="tour-step-body"
        className={`tour-card caret-${resolvedLayout.caretSide} ${dockSide}`}
        style={
          {
            top: `${resolvedLayout.cardTop}px`,
            left: `${resolvedLayout.cardLeft}px`,
            width: `${resolvedLayout.cardWidth}px`,
            "--caret-offset": `${resolvedLayout.caretOffset}px`,
          } as React.CSSProperties
        }
      >
        <div className="tour-mascot-dock" aria-hidden="true">
          <TurtleMascot pose={step.pose} />
        </div>

        <div className="tour-progress-row">
          <span className="tour-mobile-mascot" aria-hidden="true">
            <TurtleMascot pose={step.pose} />
          </span>
          <span className="tour-step-count">
            {active.stepIndex + 1}/{tour.steps.length}
          </span>
          <div className="tour-step-dots" aria-hidden="true">
            {tour.steps.map((entry, idx) => (
              <span
                key={entry.id}
                className={
                  idx === active.stepIndex
                    ? "current"
                    : idx < active.stepIndex
                      ? "done"
                      : ""
                }
              />
            ))}
          </div>
        </div>

        <div className="tour-step-content" key={step.id}>
          <h2 id="tour-step-title">{step.title}</h2>
          <p id="tour-step-body">
            {active.tourId === "home" &&
            step.id === "home-welcome" &&
            !state.profile.onboarded
              ? "Lần đầu ghé Mây, Gùa bấm “Thiết kế hành trình của mình” ngay trên thẻ này để chọn mục tiêu và quỹ giờ; từ những buổi sau nút này sẽ chuyển thành “Bắt đầu buổi học” để vào bài ngay!"
              : step.body}
          </p>
        </div>

        <div className="tour-actions">
          <button
            type="button"
            className="tour-skip-btn"
            onClick={() => closeTour(true)}
          >
            Bỏ qua
          </button>
          <div className="tour-nav-btns">
            <button
              type="button"
              className="tour-prev-btn"
              aria-label="Bước trước"
              disabled={isFirst}
              onClick={() =>
                setSession((prev) =>
                  prev && prev.stepIndex > 0
                    ? { ...prev, stepIndex: prev.stepIndex - 1 }
                    : prev,
                )
              }
            >
              <ArrowLeft size={15} />
            </button>
            <button
              type="button"
              className="button primary small tour-next-btn"
              onClick={() => {
                if (isLast) {
                  closeTour(true);
                  return;
                }
                setSession((prev) =>
                  prev ? { ...prev, stepIndex: prev.stepIndex + 1 } : null,
                );
              }}
            >
              {isLast ? (
                <>
                  Hiểu rồi nè
                  <Check size={15} />
                </>
              ) : (
                <>
                  Tiếp
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
