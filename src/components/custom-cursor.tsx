"use client";

import { useEffect, useRef, useState } from "react";

const interactiveSelector =
  'a, button, summary, label, select, [role="button"], [role="link"], input[type="checkbox"], input[type="radio"], [data-cursor="interactive"]';
const nativeCursorSelector =
  'input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"], [data-cursor="native"]';

export function CustomCursor() {
  const dotRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(!reducedMotion.matches);

    update();
    reducedMotion.addEventListener("change", update);
    return () => {
      reducedMotion.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const root = document.documentElement;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let frame = 0;
    let running = false;
    let lastTime = 0;
    let visible = false;
    let pressed = false;
    let interactiveState: "default" | "interactive" | "disabled" = "default";
    let targetX = -48;
    let targetY = -48;
    let ringX = targetX;
    let ringY = targetY;
    let ringScale = 0.75;

    const desiredScale = () => {
      const base =
        interactiveState === "interactive"
          ? 1
          : interactiveState === "disabled"
            ? 0.67
            : 0.75;
      return pressed ? base * 0.86 : base;
    };

    const paintDot = () => {
      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${pressed ? 0.74 : 1})`;
    };

    const paintRing = () => {
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale})`;
    };

    const wake = () => {
      if (running || !visible) return;
      running = true;
      lastTime = performance.now();
      frame = window.requestAnimationFrame(animateRing);
    };

    const animateRing = (now: number) => {
      // The room is entered without the pointer moving, and the ring would
      // stay where it was left.
      if (visible && document.body.classList.contains("exam-immersive")) {
        hide();
        running = false;
        return;
      }
      if (!visible) {
        running = false;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const posAlpha = 1 - Math.exp(-20 * dt);
      const scaleAlpha = 1 - Math.exp(-18 * dt);
      const goalScale = desiredScale();

      ringX += (targetX - ringX) * posAlpha;
      ringY += (targetY - ringY) * posAlpha;
      ringScale += (goalScale - ringScale) * scaleAlpha;
      paintRing();

      if (
        Math.hypot(targetX - ringX, targetY - ringY) < 0.06 &&
        Math.abs(goalScale - ringScale) < 0.003
      ) {
        ringX = targetX;
        ringY = targetY;
        ringScale = goalScale;
        paintRing();
        running = false;
        return;
      }

      frame = window.requestAnimationFrame(animateRing);
    };

    const hide = () => {
      if (!visible) return;
      visible = false;
      running = false;
      window.cancelAnimationFrame(frame);
      interactiveState = "default";
      root.classList.remove("custom-cursor-active");
      dot.classList.remove("is-visible", "is-pressed");
      ring.classList.remove("is-visible", "is-interactive", "is-disabled");
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse") {
        hide();
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      // The exam room is a plain screen with the system pointer: an exam's
      // software does not trail a ring behind it.
      if (
        document.body.classList.contains("exam-immersive") ||
        target?.closest(nativeCursorSelector)
      ) {
        hide();
        return;
      }

      targetX = event.clientX;
      targetY = event.clientY;
      paintDot();

      const interactive = target?.closest(interactiveSelector);
      const isDisabled = Boolean(
        interactive?.matches(":disabled, [aria-disabled='true']") ||
        interactive?.closest("[aria-disabled='true']"),
      );
      interactiveState = isDisabled
        ? "disabled"
        : interactive
          ? "interactive"
          : "default";

      ring.classList.toggle("is-interactive", Boolean(interactive));
      ring.classList.toggle("is-disabled", isDisabled);

      if (!visible) {
        ringX = targetX;
        ringY = targetY;
        ringScale = desiredScale();
        paintRing();
        visible = true;
        root.classList.add("custom-cursor-active");
        dot.classList.add("is-visible");
        ring.classList.add("is-visible");
      }
      wake();
    };

    const down = (event: PointerEvent) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      pressed = true;
      dot.classList.add("is-pressed");
      paintDot();
      wake();
    };

    const up = () => {
      pressed = false;
      dot.classList.remove("is-pressed");
      paintDot();
      wake();
    };
    const leaveWindow = (event: PointerEvent) => {
      if (event.relatedTarget === null) hide();
    };
    const visibility = () => {
      if (document.hidden) hide();
    };
    const bodyObserver = new MutationObserver(() => {
      if (document.body.classList.contains("exam-immersive")) hide();
    });
    bodyObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    window.addEventListener("pointerout", leaveWindow, { passive: true });
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", visibility);

    return () => {
      bodyObserver.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("pointerout", leaveWindow);
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", visibility);
      root.classList.remove("custom-cursor-active");
    };
  }, [enabled]);

  return (
    <div className="custom-cursor no-print" aria-hidden="true">
      <span ref={ringRef} className="custom-cursor-ring" />
      <span ref={dotRef} className="custom-cursor-dot" />
    </div>
  );
}
