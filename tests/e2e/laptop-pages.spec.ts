import { test, expect, type Page } from "@playwright/test";
import { freshState } from "../../src/lib/learning";
import { lessons } from "../../src/lib/content";
import { addNote } from "../../src/lib/notes";

/**
 * A laptop screen (1280 × 720) is the smallest the pages are made for. These
 * keep the things a learner reaches for on it within sight, without a scroll.
 */
test.use({ viewport: { width: 1280, height: 720 } });

async function open(page: Page, path: string) {
  const state = freshState();
  state.profile.onboarded = true;
  await page.addInitScript((initial) => {
    if (!localStorage.getItem("may-study-v1"))
      localStorage.setItem("may-study-v1", JSON.stringify(initial));
  }, state);
  await page.goto(path);
}
const cafe = lessons.find((lesson) => lesson.id === "reading-cafe")!;

test("turning a word card over shows the four ways to rate it, without scrolling", async ({
  page,
}) => {
  await open(page, "/vocabulary");
  await page.locator(".flashcard").click();
  const rates = page.locator(".review-buttons button");
  await expect(rates).toHaveCount(4);
  for (const rate of await rates.all())
    await expect(rate).toBeInViewport({ ratio: 1 });
});

test("on the page a 768-line laptop leaves, the card's four ratings and the whole side column still fit", async ({
  page,
}) => {
  // 1366×768 less the browser's toolbar and the taskbar is about 625 px of
  // page; a 1080p screen drawn at 150% leaves about 570. Both are well under
  // the 720 above, and the daily word card is where it shows.
  for (const [width, height] of [
    [1366, 625],
    [1280, 570],
  ]) {
    await page.setViewportSize({ width, height });
    await open(page, "/vocabulary");
    await page.locator(".flashcard").click();
    const rates = page.locator(".review-buttons button");
    await expect(rates).toHaveCount(4);
    for (const rate of await rates.all())
      await expect(rate).toBeInViewport({ ratio: 1 });
    // The side column ends with the profile and does not need a scrollbar of
    // its own to get there.
    await expect(
      page.locator(".sidebar").getByRole("link", { name: /Cài đặt/ }),
    ).toBeInViewport({ ratio: 1 });
    const hidden = await page
      .locator(".sidebar")
      .evaluate((side) => side.scrollHeight - side.clientHeight);
    expect(hidden, `${width}×${height}`).toBeLessThanOrEqual(0);
  }
});

test("the notebook of mistakes shows the first mistake on the first screen", async ({
  page,
}) => {
  await open(page, "/practice/reading-cafe");
  for (const [index, entry] of cafe.questions.entries()) {
    const pick = index < 2 ? (entry.answer + 1) % 4 : entry.answer;
    await page.locator(`input[name="${entry.id}"][value="${pick}"]`).check();
    await page
      .locator(".question")
      .filter({ has: page.locator(`input[name="${entry.id}"]`) })
      .getByRole("button", { name: "Chưa chắc" })
      .click();
  }
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(page.locator(".result-score")).toHaveText("3/5");
  await page.goto("/mistakes");
  const card = page
    .locator("section.panel")
    .filter({ hasText: "Kiểm tra lại" })
    .first();
  await expect(card).toBeVisible();
  const box = (await card.boundingBox())!;
  // The first mistake starts in the upper part of the screen, with room to read.
  expect(box.y).toBeLessThan(480);
  // And the filter buttons do not touch the card above them.
  const gap = await page.evaluate(() => {
    const above = document
      .querySelector(".weak-spots")!
      .getBoundingClientRect();
    const filters = document.querySelector(".filters")!.getBoundingClientRect();
    return filters.top - above.bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(16);
});

test("the listening player puts its three ways round the passage on one row", async ({
  page,
}) => {
  await open(page, "/practice/listening-weekend");
  const row = page.locator(".audio-seek-row");
  await expect(row).toBeVisible();
  const tops = await row
    .getByRole("button")
    .evaluateAll((buttons) =>
      buttons.map((button) => Math.round(button.getBoundingClientRect().top)),
    );
  expect(tops).toHaveLength(3);
  expect(new Set(tops).size).toBe(1);
  // Shortened on the face, whole in the name a screen reader gives.
  await expect(
    row.getByRole("button", { name: "Nghe lại câu này" }),
  ).toHaveText("Nghe lại");
});

test("a list of tips has its bullets, so its lines hang from something", async ({
  page,
}) => {
  await open(page, "/practice/listening-weekend");
  const style = await page
    .locator(".tips-list")
    .first()
    .evaluate((list) => getComputedStyle(list).listStyleType);
  expect(style).toBe("disc");
});

test("the paper bank puts five papers three and two across, not four and one", async ({
  page,
}) => {
  await open(page, "/papers");
  await expect(page.locator(".paper-card")).toHaveCount(5);
  const columns = await page
    .locator(".paper-card")
    .evaluateAll((cards) =>
      cards.map((card) => Math.round(card.getBoundingClientRect().left)),
    );
  expect(columns).toHaveLength(5);
  expect(new Set(columns).size).toBe(3);
  // A wide monitor has room for a fourth card and must not use it.
  await page.setViewportSize({ width: 1920, height: 1080 });
  const wide = await page
    .locator(".paper-card")
    .evaluateAll((cards) =>
      cards.map((card) => Math.round(card.getBoundingClientRect().left)),
    );
  expect(new Set(wide).size).toBe(3);
});

test("the listening check on the mock exam page keeps its three buttons apart", async ({
  page,
}) => {
  await open(page, "/exam");
  const row = page.locator(".audio-seek-row");
  await expect(row).toBeVisible();
  const area = (await row.boundingBox())!;
  const boxes = [];
  for (const button of await row.getByRole("button").all()) {
    await expect(button).toBeVisible();
    boxes.push((await button.boundingBox())!);
  }
  expect(boxes).toHaveLength(3);
  for (const box of boxes) {
    // Inside the card, not spilling out of it…
    expect(box.x).toBeGreaterThanOrEqual(area.x - 1);
    expect(box.x + box.width).toBeLessThanOrEqual(area.x + area.width + 1);
    // …and its words fit in the button.
  }
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const apart =
        boxes[i].x + boxes[i].width <= boxes[j].x + 1 ||
        boxes[j].x + boxes[j].width <= boxes[i].x + 1 ||
        boxes[i].y + boxes[i].height <= boxes[j].y + 1 ||
        boxes[j].y + boxes[j].height <= boxes[i].y + 1;
      expect(apart, `buttons ${i} and ${j} overlap`).toBe(true);
    }
  const clipped = await row
    .getByRole("button")
    .evaluateAll(
      (nodes) =>
        nodes.filter((node) => node.scrollWidth > node.clientWidth + 1).length,
    );
  expect(clipped).toBe(0);
});

test("a Writing or Speaking lesson shows its whole task without an inner scrollbar", async ({
  page,
}) => {
  for (const [width, height] of [
    [1280, 570],
    [1366, 625],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height });
    for (const route of [
      "/practice/writing-essay",
      "/practice/speaking-technology",
    ]) {
      await open(page, route);
      const panel = page.locator(".practice-side > .reading-panel");
      await expect(panel).toBeVisible();
      const overflow = await panel.evaluate(
        (el) => el.scrollHeight - el.clientHeight,
      );
      expect(overflow, `${route} at ${width}×${height}`).toBeLessThanOrEqual(1);
    }
  }
});

test("on a short laptop page, the paper bank's first row and the notebook's first note stay in sight", async ({
  page,
}) => {
  let withNotes = freshState();
  withNotes.profile.onboarded = true;
  for (let i = 0; i < 12; i++) {
    withNotes = addNote(
      withNotes,
      {
        body: `Ghi chú số ${i + 1}: kiểm tra mệnh đề nhượng bộ trước khi chọn.`,
        anchor: {
          source: "paper",
          sourceId: "132",
          version: 1,
          skill: "reading",
          group: "Đề 132",
          label: `Đề 132 · Đọc · Câu ${i + 1}`,
          itemId: `132-item-${i + 1}`,
        },
      },
      new Date(Date.now() - (12 - i) * 60_000),
      `seed-short-${i + 1}`,
    ).state;
  }

  for (const [width, height] of [
    [1366, 625],
    [1280, 570],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/offline");
    await page.evaluate(
      (initial) =>
        localStorage.setItem("may-study-v1", JSON.stringify(initial)),
      withNotes,
    );

    await page.goto("/papers");
    await expect(page.locator(".paper-card")).toHaveCount(5);
    for (let index = 0; index < 3; index++) {
      await expect(
        page.locator(".paper-card").nth(index).locator(".button"),
        `paper card ${index} at ${width}×${height}`,
      ).toBeInViewport({ ratio: 1 });
    }

    await page.goto("/notes");
    const nudge = page.locator(".backup-nudge");
    await expect(nudge).toBeVisible();
    const sameRow = await nudge.evaluate((el) => {
      const text = el.querySelector("p")!.getBoundingClientRect();
      const button = el.querySelector("button")!.getBoundingClientRect();
      return Math.abs(text.top - button.top) < 30;
    });
    expect(sameRow, `backup nudge row at ${width}×${height}`).toBe(true);
    await expect(
      page.locator(".note-card .note-body").first(),
      `first note body at ${width}×${height}`,
    ).toBeInViewport({ ratio: 1 });
  }
});

test("desktop vocabulary shortcuts, accent-free practice search, and unified paper metrics work together", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  const now = Date.now();
  const seeded = freshState();
  seeded.profile = { ...seeded.profile, onboarded: true };
  seeded.paperRuns = [
    {
      id: "worked-paper-today",
      paperId: "132",
      version: 1,
      startedAt: now - 35 * 60_000,
      stage: 3,
      deadline: now,
      material: 0,
      answers: { "132-listening-1-1": 0, "132-reading-1-1": 1 },
      essays: { "132-writing-1": "Dear Sam, thank you for your kind letter." },
      spoken: [],
      stageEnds: [now - 25 * 60_000, now - 10 * 60_000, now - 2 * 60_000, now],
      finishedAt: new Date(now).toISOString(),
    },
  ];
  await page.goto("/offline");
  await page.evaluate(
    (initial) => localStorage.setItem("may-study-v1", JSON.stringify(initial)),
    seeded,
  );

  await page.goto("/");
  await expect(page.locator(".topbar")).toContainText("1 ngày");

  await page.goto("/journey");
  await expect(
    page.locator(".timeline-card").nth(3).locator(".panel-label"),
  ).toContainText("ĐÃ KHÁM PHÁ");

  await page.goto("/practice");
  await page.getByLabel("Tìm bài học").fill("cafe");
  await expect(page.locator(".lesson-card")).toHaveCount(1);
  await expect(page.locator(".lesson-card").first()).toContainText(
    "A little café, a bigger change",
  );
  await page.getByRole("button", { name: "Đã học" }).click();
  await expect(page.locator(".lesson-card")).toHaveCount(0);
  await page.getByRole("button", { name: "Xoá bộ lọc" }).click();
  await expect(
    page.getByRole("button", { name: "Tất cả bài" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".lesson-card")).toHaveCount(42);

  await page.goto("/vocabulary");
  const firstWord = (await page.locator(".flashcard h2").textContent())?.trim();
  expect(firstWord).toBeTruthy();
  await expect(page.locator(".review-buttons button")).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(page.locator(".review-buttons button")).toHaveCount(4);
  await page.keyboard.press("3");
  await expect(page.locator(".flashcard h2")).not.toHaveText(firstWord!);
});
