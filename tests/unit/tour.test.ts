import { describe, expect, it } from "vitest";
import {
  chooseMascotDock,
  computeTourLayout,
  resolveTourForPath,
  TOURS,
} from "../../src/lib/tour";

describe("contextual spotlight guided tour", () => {
  it("resolves the right contextual tour for every route in Mây", () => {
    expect(resolveTourForPath("/").id).toBe("home");
    expect(resolveTourForPath("/").steps).toHaveLength(6);
    expect(resolveTourForPath("/practice").id).toBe("practice-lib");
    expect(resolveTourForPath("/practice/reading-cafe").id).toBe("lesson");
    expect(resolveTourForPath("/practice/reading-cafe").steps).toHaveLength(4);
    expect(resolveTourForPath("/papers").id).toBe("papers");
    expect(resolveTourForPath("/papers/132").id).toBe("papers");
    expect(resolveTourForPath("/vocabulary").id).toBe("vocabulary");
    expect(resolveTourForPath("/ipa").id).toBe("ipa");
    expect(resolveTourForPath("/ipa").steps).toHaveLength(3);
    expect(resolveTourForPath("/notes").id).toBe("workspace");
    expect(resolveTourForPath("/progress").id).toBe("workspace");
  });

  it("positions the callout below or beside a spotlighted target with an aligned caret", () => {
    const below = computeTourLayout(
      { top: 110, left: 320, width: 640, height: 180 },
      { width: 1440, height: 900 },
      220,
      "bottom",
    );
    expect(below.placement).toBe("bottom");
    expect(below.caretSide).toBe("top");
    expect(below.spotlight).not.toBeNull();
    expect(below.cardTop).toBeGreaterThan(
      below.spotlight!.top + below.spotlight!.height,
    );
    expect(below.caretOffset).toBeGreaterThanOrEqual(26);
    expect(below.caretOffset).toBeLessThanOrEqual(below.cardWidth - 26);

    const sidebarRight = computeTourLayout(
      { top: 120, left: 16, width: 220, height: 420 },
      { width: 1440, height: 900 },
      220,
      "right",
    );
    expect(sidebarRight.placement).toBe("right");
    expect(sidebarRight.caretSide).toBe("left");
    expect(sidebarRight.cardLeft).toBeGreaterThan(
      sidebarRight.spotlight!.left + sidebarRight.spotlight!.width,
    );
    expect(chooseMascotDock(sidebarRight, 1440, 220)).toBe("mascot-right");

    // 150% DPI-scaled desktop (838×720) with a sticky Reading `.practice-side` column:
    // card narrows gracefully into the right column with zero overlap and inline mascot!
    const dpiScaledLesson = computeTourLayout(
      { top: 24, left: 243, width: 277, height: 672 },
      { width: 838, height: 720 },
      224,
      "right",
    );
    expect(dpiScaledLesson.placement).toBe("right");
    expect(dpiScaledLesson.caretSide).toBe("left");
    expect(dpiScaledLesson.cardLeft).toBeGreaterThan(
      dpiScaledLesson.spotlight!.left + dpiScaledLesson.spotlight!.width,
    );
    expect(
      dpiScaledLesson.cardLeft + dpiScaledLesson.cardWidth,
    ).toBeLessThanOrEqual(838 - 12);
    expect(chooseMascotDock(dpiScaledLesson, 838, 224)).toBe("mascot-inline");
  });

  it("keeps the entire tour card inside short laptops (1280×570) and mobile phones (390×844)", () => {
    for (const viewport of [
      { width: 1280, height: 570 },
      { width: 1366, height: 625 },
      { width: 390, height: 844 },
    ]) {
      for (const target of [
        { top: 80, left: 260, width: 720, height: 460 },
        {
          top: 12,
          left: 12,
          width: viewport.width - 24,
          height: viewport.height - 24,
        },
        { top: 420, left: 20, width: 340, height: 120 },
      ]) {
        const cardHeight = 224;
        const result = computeTourLayout(
          target,
          viewport,
          cardHeight,
          "bottom",
        );
        expect(result.cardLeft).toBeGreaterThanOrEqual(12);
        expect(result.cardLeft + result.cardWidth).toBeLessThanOrEqual(
          viewport.width - 12,
        );
        expect(result.cardTop).toBeGreaterThanOrEqual(12);
        expect(result.cardTop + cardHeight).toBeLessThanOrEqual(
          viewport.height - 12,
        );
      }
    }
  });

  it("falls back to a centered dialog without a stray caret when no target is visible", () => {
    const centered = computeTourLayout(
      null,
      { width: 1280, height: 720 },
      220,
      "bottom",
    );
    expect(centered.spotlight).toBeNull();
    expect(centered.placement).toBe("center");
    expect(centered.caretSide).toBe("none");
  });

  it("ensures every tour step has non-empty Vietnamese copy and valid selectors", () => {
    for (const tour of Object.values(TOURS)) {
      expect(tour.steps.length).toBeGreaterThanOrEqual(3);
      for (const step of tour.steps) {
        expect(step.selectors.length).toBeGreaterThan(0);
        expect(step.title.trim().length).toBeGreaterThan(4);
        expect(step.body.trim().length).toBeGreaterThan(20);
      }
    }
  });
});
