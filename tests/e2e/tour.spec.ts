import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { freshState } from "../../src/lib/learning";

test("home spotlight tour walks through all 6 steps with Rùa nhỏ, passes WCAG AA, and remembers completion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const seeded = freshState();
  seeded.profile.onboarded = true;
  await page.addInitScript((initial) => {
    localStorage.setItem("may-study-v1", JSON.stringify(initial));
  }, seeded);

  await page.goto("/");
  const inviteBtn = page.getByRole("button", { name: "Hướng dẫn nhanh" });
  await expect(inviteBtn).toBeVisible();
  await expect(inviteBtn.locator(".welcome-tour-dot")).toBeVisible();

  await inviteBtn.click();
  const dialog = page.getByRole("dialog", {
    name: "Góc học dành riêng cho Gùa",
  });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".tour-step-count")).toHaveText("1/6");
  await expect(page.locator(".tour-spotlight")).toBeVisible();

  // WCAG 2.0–2.2 AA scan while the Spotlight cutout + Rùa nhỏ dialog are live
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(axe.violations).toEqual([]);

  // Advance with button and keyboard ArrowRight / ArrowLeft
  await dialog.getByRole("button", { name: "Tiếp" }).click();
  await expect(
    page.getByRole("dialog", { name: "Hôm nay Gùa thấy thế nào?" }),
  ).toBeVisible();
  await expect(page.locator(".tour-step-count")).toHaveText("2/6");

  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(".tour-step-count")).toHaveText("1/6");

  for (let step = 1; step < 6; step++) {
    await page.keyboard.press("ArrowRight");
  }
  await expect(page.locator(".tour-step-count")).toHaveText("6/6");
  await page.getByRole("button", { name: "Hiểu rồi nè" }).click();
  await expect(page.locator(".tour-card")).toHaveCount(0);

  // Unread indicator disappears once seen, without touching study rev
  await expect(inviteBtn.locator(".welcome-tour-dot")).toHaveCount(0);
  const seen = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("may-tour-v1") ?? "[]"),
  );
  expect(seen).toContain("home");
});

test("contextual topbar guide adapts to lessons, papers, and vocabulary and fits short laptops (1280×570) and phones (390×844)", async ({
  page,
}) => {
  const seeded = freshState();
  seeded.profile.onboarded = true;
  await page.addInitScript((initial) => {
    if (!localStorage.getItem("may-study-v1"))
      localStorage.setItem("may-study-v1", JSON.stringify(initial));
  }, seeded);

  // Short laptop 1280×570 on a Reading lesson
  await page.setViewportSize({ width: 1280, height: 570 });
  await page.goto("/practice/reading-cafe");
  await page.getByRole("button", { name: "Xem hướng dẫn trang này" }).click();
  const lessonDialog = page.locator(".tour-card");
  await expect(lessonDialog).toBeVisible();
  await expect(lessonDialog.locator(".tour-step-count")).toHaveText("1/4");
  await expect(
    lessonDialog.getByRole("button", { name: "Tiếp" }),
  ).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(lessonDialog).toHaveCount(0);

  // Imported paper landing
  await page.goto("/papers/132");
  await page.getByRole("button", { name: "Xem hướng dẫn trang này" }).click();
  await expect(page.locator(".tour-step-count")).toHaveText("1/4");
  await expect(
    page.getByRole("dialog", { name: /5 đề đủ 4 kỹ năng/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Bỏ qua" }).click();
  await expect(page.locator(".tour-card")).toHaveCount(0);

  // Mobile 390×844 on Vocabulary with zero horizontal overflow
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/vocabulary");
  await page.getByRole("button", { name: "Xem hướng dẫn trang này" }).click();
  await expect(page.locator(".tour-step-count")).toHaveText("1/3");
  await expect(
    page.locator(".tour-card").getByRole("button", { name: "Tiếp" }),
  ).toBeInViewport({ ratio: 1 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});

test("timed exam sessions lock out the guided tour trigger and overlay", async ({
  page,
}) => {
  await page.goto("/exam");
  await expect(
    page.getByRole("button", { name: "Xem hướng dẫn trang này" }),
  ).toBeVisible();

  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Bắt đầu .* phút của mình/ }).click();
  await expect(page.locator(".timer")).toBeVisible();

  // Trigger is hidden during an active timed sitting and programmatic dispatch is ignored
  await expect(
    page.getByRole("button", { name: "Xem hướng dẫn trang này" }),
  ).toHaveCount(0);
  await page.evaluate(() => {
    window.dispatchEvent(new CustomEvent("may:open-tour"));
  });
  await expect(page.locator(".tour-card")).toHaveCount(0);
});

test("every step of the home tour fits inside 1280×570 and 390×844 viewports, dismisses active dictionary popovers, and spotlights empty vocabulary decks", async ({
  page,
}) => {
  const seeded = freshState();
  seeded.profile.onboarded = true;
  await page.addInitScript((initial) => {
    if (!localStorage.getItem("may-study-v1"))
      localStorage.setItem("may-study-v1", JSON.stringify(initial));
  }, seeded);

  for (const [vw, vh] of [
    [1280, 570],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width: vw, height: vh });
    await page.goto("/");
    await page.getByRole("button", { name: "Xem hướng dẫn trang này" }).click();
    for (let step = 1; step <= 6; step++) {
      await expect(page.locator(".tour-step-count")).toHaveText(`${step}/6`);
      const box = (await page.locator(".tour-card").boundingBox())!;
      expect(box.x, `x at ${vw}×${vh} step ${step}`).toBeGreaterThanOrEqual(0);
      expect(box.y, `y at ${vw}×${vh} step ${step}`).toBeGreaterThanOrEqual(0);
      expect(
        box.x + box.width,
        `right at ${vw}×${vh} step ${step}`,
      ).toBeLessThanOrEqual(vw + 1);
      expect(
        box.y + box.height,
        `bottom at ${vw}×${vh} step ${step}`,
      ).toBeLessThanOrEqual(vh + 1);
      if (step < 6) {
        await page.locator(".tour-next-btn").click();
      } else {
        await page.getByRole("button", { name: "Hiểu rồi nè" }).click();
      }
    }
    await expect(page.locator(".tour-card")).toHaveCount(0);
  }

  // Mutual exclusion: opening the tour closes any open contextual dictionary popover
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/practice/reading-cafe");
  await page.evaluate(() => {
    const passage = document.querySelector(".passage")!;
    const walker = document.createTreeWalker(passage, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const idx = (node.textContent ?? "").indexOf("quiet");
      if (idx >= 0) {
        const range = document.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + "quiet".length);
        const sel = window.getSelection()!;
        sel.removeAllRanges();
        sel.addRange(range);
        passage.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
        break;
      }
    }
  });
  await expect(page.locator(".dict-popover")).toBeVisible();
  await page.getByRole("button", { name: "Xem hướng dẫn trang này" }).click();
  await expect(page.locator(".dict-popover")).toHaveCount(0);
  await expect(page.locator(".tour-card")).toBeVisible();
  await page.keyboard.press("Escape");

  // Empty due deck on /vocabulary still spotlights every step cleanly
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("may-study-v1")!);
    const future = new Date(Date.now() + 7 * 86_400_000).toISOString();
    for (let i = 1; i <= 30; i++) {
      raw.reviews[`v${i}`] = {
        due: future,
        interval: 7,
        ease: 2.5,
        repetitions: 2,
        lastDate: new Date().toISOString(),
      };
    }
    localStorage.setItem("may-study-v1", JSON.stringify(raw));
  });
  await page.goto("/vocabulary");
  await expect(page.getByText("Vườn từ đã được chăm rồi!")).toBeVisible();
  await page.getByRole("button", { name: "Xem hướng dẫn trang này" }).click();
  for (let step = 1; step <= 3; step++) {
    await expect(page.locator(".tour-step-count")).toHaveText(`${step}/3`);
    await expect(page.locator(".tour-spotlight")).toBeVisible();
    await page.locator(".tour-next-btn").click();
  }
  await expect(page.locator(".tour-card")).toHaveCount(0);
});

test("finished mock exam unlocks the tour trigger and redesigned paper landing & Reading split pass WCAG AA and mobile bounds", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/exam");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Bắt đầu .* phút của mình/ }).click();
  await expect(
    page.getByRole("button", { name: "Xem hướng dẫn trang này" }),
  ).toHaveCount(0);

  // Finish the exam in storage and reload: review screen must unlock the tour trigger!
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("may-study-v1")!);
    raw.exam.finished = true;
    localStorage.setItem("may-study-v1", JSON.stringify(raw));
  });
  await page.reload();
  const trigger = page.getByRole("button", { name: "Xem hướng dẫn trang này" });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(page.locator(".tour-card")).toBeVisible();
  await page.keyboard.press("Escape");

  // Redesigned 2-column /papers/133 landing + 2-column Practice Reading split
  await page.goto("/papers/133");
  await expect(page.locator(".paper-landing")).toBeVisible();
  const landingCols = await page.evaluate(() => {
    const left = document
      .querySelector(".paper-landing > .panel")!
      .getBoundingClientRect();
    const right = document
      .querySelector(".paper-landing-side")!
      .getBoundingClientRect();
    return right.left > left.left + 200;
  });
  expect(landingCols).toBe(true);

  await page.getByRole("radio", { name: /Chỉ Đọc/ }).check();
  await page.getByRole("radio", { name: /Luyện thoải mái/ }).check();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Bắt đầu đề 133/ }).click();
  await expect(page.locator(".paper-practice-split")).toBeVisible();
  const splitSideBySide = await page.evaluate(() => {
    const p = document
      .querySelector(".paper-practice-passage")!
      .getBoundingClientRect();
    const q = document
      .querySelector(".paper-practice-questions")!
      .getBoundingClientRect();
    return q.left >= p.right - 2;
  });
  expect(splitSideBySide).toBe(true);

  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(axe.violations).toEqual([]);

  // Collapses cleanly on 390×844 phone with zero horizontal overflow
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(mobileOverflow).toBe(false);
});

test("adversarial edge cases: modal shortcut isolation, strict Tab focus trap, resize cleanup, and clean print layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const seeded = freshState();
  seeded.profile.onboarded = true;
  const nowIso = new Date().toISOString();
  seeded.notes = [
    {
      id: "n-print-1",
      body: "Bẫy từ đồng nghĩa trong đoạn 2 cần đọc kỹ câu chốt.",
      star: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
  await page.addInitScript((initial) => {
    if (!localStorage.getItem("may-study-v1"))
      localStorage.setItem("may-study-v1", JSON.stringify(initial));
  }, seeded);

  // 1. Vocabulary shortcuts (1–4, Space, R) must NOT leak through an open GuidedTour modal
  //    AND Tab must stay trapped inside .tour-card even after clicking non-button body copy!
  await page.goto("/vocabulary");
  const initialWord = await page.locator(".flashcard h2").textContent();
  await page.keyboard.press("Space");
  await expect(page.locator(".review-buttons")).toBeVisible();

  await page.getByRole("button", { name: "Xem hướng dẫn trang này" }).click();
  const tourCard = page.locator(".tour-card");
  await expect(tourCard).toBeVisible();

  // Click paragraph body text so activeElement leaves buttons, then test Tab trap + shortcut isolation
  await page.locator("#tour-step-body").click();
  await page.keyboard.press("Tab");
  const trappedInside = await page.evaluate(() =>
    Boolean(
      document.querySelector(".tour-card")?.contains(document.activeElement),
    ),
  );
  expect(trappedInside).toBe(true);

  await page.keyboard.press("3");
  await page.keyboard.press("1");
  await page.keyboard.press("r");
  await page.keyboard.press("Escape");
  await expect(tourCard).toHaveCount(0);

  // Underlying card was neither rated/advanced nor flipped back while the modal was open
  await expect(page.locator(".flashcard h2")).toHaveText(initialWord!);
  await expect(page.locator(".review-buttons")).toBeVisible();

  // 2. Opening mobile drawer at 390px and resizing to desktop 1280px unlocks body scroll & scrim
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Mở menu" }).click();
  await expect(page.locator(".sidebar-scrim")).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe(
    "hidden",
  );

  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.locator(".sidebar-scrim")).toHaveCount(0);
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );

  // 3. Resizing the window dismisses an open contextual dictionary popover instead of leaving stale coords
  await page.goto("/practice/reading-cafe");
  await page.evaluate(() => {
    const passage = document.querySelector(".passage")!;
    const walker = document.createTreeWalker(passage, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const idx = (node.textContent ?? "").indexOf("quiet");
      if (idx >= 0) {
        const range = document.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + "quiet".length);
        const sel = window.getSelection()!;
        sel.removeAllRanges();
        sel.addRange(range);
        passage.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
        break;
      }
    }
  });
  await expect(page.locator(".dict-popover")).toBeVisible();
  await page.setViewportSize({ width: 1180, height: 700 });
  await expect(page.locator(".dict-popover")).toHaveCount(0);

  // 4. Print media on /notes hides custom cursor & chrome and expands .main-shell to left === 0
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/notes");
  await page.mouse.move(400, 300);
  await page.emulateMedia({ media: "print" });
  const printMetrics = await page.evaluate(() => {
    const styleOf = (sel: string) => {
      const el = document.querySelector(sel);
      return el ? getComputedStyle(el).display : "none";
    };
    const mainRect = document
      .querySelector(".main-shell")!
      .getBoundingClientRect();
    return {
      sidebar: styleOf(".sidebar"),
      topbar: styleOf(".topbar"),
      cursor: styleOf(".custom-cursor"),
      mainLeft: Math.round(mainRect.left),
    };
  });
  expect(printMetrics).toEqual({
    sidebar: "none",
    topbar: "none",
    cursor: "none",
    mainLeft: 0,
  });
  await page.emulateMedia({ media: "screen" });

  // 5. Custom SVG chevron on /notes <select> is not wiped out by background shorthand
  const selectBg = await page
    .locator(".note-select select")
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(selectBg).toContain("data:image/svg+xml");

  // 6. Resizing from desktop (1280px) down to mobile (390px) snaps .sidebar off-screen
  //    immediately with zero visible sliver (right <= 0, visibility === "hidden")
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileSidebarSnap = await page.evaluate(() => {
    const el = document.querySelector(".sidebar")!;
    const rect = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      right: Math.round(rect.right),
      visibility: cs.visibility,
    };
  });
  expect(mobileSidebarSnap.right).toBeLessThanOrEqual(0);
  expect(mobileSidebarSnap.visibility).toBe("hidden");

  // 7. Navigating from a scrolled lesson via sidebar resets scroll & blurs sidebar link
  //    so Space flips the flashcard on /vocabulary on the very first keypress
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/practice/reading-cafe");
  await page.evaluate(() => window.scrollTo(0, 320));
  await page
    .getByRole("navigation", { name: "Điều hướng chính" })
    .getByRole("link", { name: "Vườn từ vựng" })
    .click();
  await expect(page).toHaveURL(/\/vocabulary$/);
  await expect(page.locator(".flashcard")).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.keyboard.press("Space");
  await expect(page.locator(".review-buttons")).toBeVisible();

  // 8. Practice Reading Q1 and Q2 "Xem lại" pills align consistently with their question stems
  await page.goto("/papers/132");
  await page.getByRole("radio", { name: /Chỉ Đọc/ }).check();
  await page.getByRole("radio", { name: /Luyện thoải mái/ }).check();
  await page.getByRole("checkbox", { name: /đủ 60 phút/ }).check();
  await page.getByRole("button", { name: /Bắt đầu đề 132/ }).click();
  const flagAlignDiff = await page.evaluate(() => {
    const questions = Array.from(
      document.querySelectorAll(".paper-practice-questions > .paper-question"),
    ).slice(0, 2);
    const offsets = questions.map((q) => {
      const legendTop = q.querySelector("legend")!.getBoundingClientRect().top;
      const flagTop = q
        .querySelector(".flag-toggle")!
        .getBoundingClientRect().top;
      return flagTop - legendTop;
    });
    return Math.abs(offsets[0] - offsets[1]);
  });
  expect(flagAlignDiff).toBeLessThanOrEqual(3);

  // 9. At 150% DPI-scaled desktop (838×720 with scrollbar-gutter), Lesson Step 1/4 sits
  //    cleanly in the right column without overlapping .practice-side, and the 3 confidence
  //    buttons ("Đoán", "Chưa chắc", "Rất chắc") fit on a single horizontal row!
  await page.setViewportSize({ width: 838, height: 720 });
  await page.goto("/practice/reading-cafe");
  await page.getByRole("button", { name: "Xem hướng dẫn trang này" }).click();
  await expect(page.locator(".tour-step-count")).toHaveText("1/4");
  const dpiTourClear = await page.evaluate(() => {
    const spot = document
      .querySelector(".tour-spotlight")!
      .getBoundingClientRect();
    const card = document.querySelector(".tour-card")!.getBoundingClientRect();
    return card.left >= spot.right;
  });
  expect(dpiTourClear).toBe(true);
  await page.keyboard.press("Escape");

  await page.locator(".question input[type='radio']").first().check();
  const confidenceSingleRow = await page.evaluate(() => {
    const btns = Array.from(
      document.querySelectorAll(".confidence-check button"),
    );
    const tops = btns.map((b) => Math.round(b.getBoundingClientRect().top));
    return btns.length === 3 && Math.max(...tops) - Math.min(...tops) <= 2;
  });
  expect(confidenceSingleRow).toBe(true);
});

test("round-2 adversarial edge cases: IME composition Enter, backward tour focus retention, and overdue/single-skill paper status on /progress", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const seeded = freshState();
  seeded.profile.onboarded = true;
  const nowMs = Date.now();
  seeded.paperRuns = [
    {
      id: "run-overdue",
      paperId: "132",
      version: 1,
      sourceHash: "h1",
      startedAt: nowMs - 7_200_000,
      stage: 0,
      deadline: nowMs - 1_800_000,
      material: 0,
      answers: {},
      essays: {},
      spoken: [],
      mode: "practice",
    },
    {
      id: "run-single-reading",
      paperId: "133",
      version: 1,
      sourceHash: "h2",
      startedAt: nowMs - 300_000,
      stage: 1,
      only: 1,
      deadline: nowMs + 3_300_000,
      material: 0,
      answers: {},
      essays: {},
      spoken: [],
      mode: "practice",
    },
  ];
  await page.addInitScript((initial) => {
    if (!localStorage.getItem("may-study-v1"))
      localStorage.setItem("may-study-v1", JSON.stringify(initial));
  }, seeded);

  // 1. /progress shows honest status for overdue runs and single-skill runs (matching /papers)
  await page.goto("/progress");
  const row132 = page.locator(".history-row", {
    hasText: "Đề thi thử VSTEP 132",
  });
  await expect(row132).toContainText(
    "Đã quá giờ · mở để chốt bài và xem kết quả",
  );
  const row133 = page.locator(".history-row", {
    hasText: "Đề thi thử VSTEP 133",
  });
  await expect(row133).toContainText("Đang luyện riêng Đọc");
  await expect(row133).not.toContainText("phần 2/4");

  // 2. Stepping backward via Enter on .tour-prev-btn keeps focus on .tour-prev-btn until step 1
  await page.goto("/");
  await page.getByRole("button", { name: "Xem hướng dẫn trang này" }).click();
  await page.locator(".tour-next-btn").click();
  await page.locator(".tour-next-btn").click();
  await expect(page.locator(".tour-step-count")).toHaveText("3/6");

  const prevBtn = page.getByRole("button", { name: "Bước trước" });
  await prevBtn.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".tour-step-count")).toHaveText("2/6");
  await expect(prevBtn).toBeFocused();

  // Pressing Enter again steps to 1/6 where Prev disables, cleanly moving focus to Next
  await page.keyboard.press("Enter");
  await expect(page.locator(".tour-step-count")).toHaveText("1/6");
  await expect(page.locator(".tour-next-btn")).toBeFocused();
  await page.keyboard.press("Escape");

  // 3. IME composition Enter inside .dict-input does NOT prematurely save half-composed Vietnamese
  await page.goto("/practice/reading-cafe");
  await page.evaluate(() => {
    const passage = document.querySelector(".passage")!;
    const walker = document.createTreeWalker(passage, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const idx = (node.textContent ?? "").indexOf("quiet");
      if (idx >= 0) {
        const range = document.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + "quiet".length);
        const sel = window.getSelection()!;
        sel.removeAllRanges();
        sel.addRange(range);
        passage.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
        break;
      }
    }
  });
  await expect(page.locator(".dict-popover")).toBeVisible();
  await page.getByRole("button", { name: "Sửa nghĩa" }).click();
  const dictInput = page.getByRole("textbox", {
    name: "Nghĩa tiếng Việt muốn lưu",
  });
  await dictInput.fill("yên bình");

  // Synthetic composing Enter (isComposing: true) must NOT trigger save
  await dictInput.evaluate((el) => {
    el.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
        isComposing: true,
      }),
    );
  });
  await expect(dictInput).toBeVisible();

  // Real committed Enter (isComposing: false) saves cleanly!
  await dictInput.press("Enter");
  await expect(page.getByText("Đã lưu vào Vườn từ")).toBeVisible();

  // 4. Un-onboarded first-visit Home tour Step 1/6 references "Thiết kế hành trình của mình"
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem("may-study-v1")!);
    raw.profile.onboarded = false;
    localStorage.setItem("may-study-v1", JSON.stringify(raw));
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Hướng dẫn nhanh" }).click();
  await expect(page.locator("#tour-step-body")).toContainText(
    "Thiết kế hành trình của mình",
  );
  await page.keyboard.press("Escape");

  // 5. Bilingual Vietnamese topic search ("ca phe") on /practice finds "A little café, a bigger change"
  await page.goto("/practice");
  await page.getByLabel("Tìm bài học").fill("ca phe");
  await expect(page.locator(".lesson-card")).toHaveCount(1);

  // 6. At 838×720 (150% DPI), topbar badges stay single-line and Listening .audio-seek-row stays on 1 row
  await page.setViewportSize({ width: 838, height: 720 });
  await page.goto("/practice/listening-weekend");
  const dpiMetrics = await page.evaluate(() => {
    const triggerH = document
      .querySelector(".tour-trigger")!
      .getBoundingClientRect().height;
    const seekBtns = Array.from(
      document.querySelectorAll(".audio-seek-row .button"),
    );
    const seekTops = seekBtns.map((b) =>
      Math.round(b.getBoundingClientRect().top),
    );
    return {
      triggerSingleLine: triggerH <= 36,
      seekSingleRow:
        seekBtns.length === 3 &&
        Math.max(...seekTops) - Math.min(...seekTops) <= 2,
    };
  });
  expect(dpiMetrics).toEqual({
    triggerSingleLine: true,
    seekSingleRow: true,
  });

  // 7. Simulated .exam-room at 390×844 wraps .exam-palette buttons cleanly with zero horizontal overflow,
  //    and stale page-local toasts clear on route navigation instead of covering buttons on the next page
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/papers/134");
  await page.getByRole("radio", { name: /Chỉ Đọc/ }).check();
  await page.getByRole("radio", { name: /Phòng thi mô phỏng/ }).check();
  await page.getByRole("checkbox").check();
  await page.locator(".exam-start").click();
  await expect(page.locator(".exam-room")).toBeVisible();
  const paletteFits = await page.evaluate(() => {
    const btns = Array.from(
      document.querySelectorAll(".exam-palette .exam-group button"),
    );
    return btns.every((b) => b.getBoundingClientRect().right <= innerWidth + 1);
  });
  expect(paletteFits).toBe(true);

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/settings");
  await page.getByRole("button", { name: "Xoá danh sách lỗi" }).click();
  await expect(page.locator(".toast")).toBeVisible();
  await page.waitForTimeout(220);
  await page
    .getByRole("navigation", { name: "Điều hướng chính" })
    .getByRole("link", { name: "Vườn từ vựng" })
    .click();
  await expect(page).toHaveURL(/\/vocabulary$/);
  await expect(page.locator(".toast")).toHaveCount(0);
});
