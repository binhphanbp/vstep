import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { freshState } from "../../src/lib/learning";
import { lessons } from "../../src/lib/content";
import { allLessons } from "../../src/lib/full-exam-content";
import {
  UTTERANCE_LIMIT,
  speechChunks,
  speechPieces,
} from "../../src/lib/speech";
/** Read the keys from the content so a change of option order cannot lie. */
const question = (id: string) => {
  const found = lessons
    .flatMap((lesson) => lesson.questions)
    .find((item) => item.id === id);
  if (!found) throw Error(`Không tìm thấy câu ${id}`);
  return found;
};
const key = (id: string) => question(id).answer;
const missed = (id: string) => (key(id) + 1) % question(id).options.length;
const letter = (index: number) => "ABCD"[index];

/** Writing and Speaking cannot be filed until every self-check row is rated. */
async function rateSelfCheck(page: Page, level = "Tạm ổn") {
  const rows = page.locator(".self-check .criteria-list li");
  const total = await rows.count();
  expect(total).toBeGreaterThan(0);
  for (let index = 0; index < total; index++)
    await rows.nth(index).getByRole("button", { name: level }).click();
}
test("dashboard is honest, responsive, and energy changes the plan", async ({
  page,
}) => {
  // The note in the side column is shown in full only where there is room for
  // it (see shell-layout.spec.ts for the shorter screens, where it gives way
  // to the links under it).
  await page.setViewportSize({ width: 1280, height: 1100 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Một ngày mới, một bước tiến." }),
  ).toBeVisible();
  await expect(page.getByText("Chào Gùa,", { exact: false })).toBeVisible();
  await expect(
    page.getByText("Rùa nhỏ vẫn đang tiến về phía trước."),
  ).toBeVisible();
  await expect(page.locator(".streak-pill")).toHaveText("0 ngày");
  await page.getByRole("button", { name: "Hơi mệt" }).click();
  await expect(page.getByRole("button", { name: "Hơi mệt" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByText("Hôm nay học nhẹ thôi.", { exact: false }),
  ).toBeVisible();
  // A tired day gets a session shorter than one lesson, not the same lessons
  // in a smaller budget.
  const quick = page.locator(".quick-session");
  await expect(quick).toContainText("Buổi 10 phút");
  await expect(quick.locator("li")).toHaveCount(3);
  await expect(quick.locator("li").first().locator("a")).toHaveAttribute(
    "href",
    /\/practice\//,
  );
  await page.screenshot({
    path: ".qa/dashboard-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("body")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: ".qa/dashboard-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Mở menu", exact: true }).click();
  await page.getByRole("link", { name: "Vườn từ vựng", exact: true }).click();
  await expect(page).toHaveURL(/vocabulary/);
});
test("personalisation persists through reload", async ({ page }) => {
  await page.goto("/settings");
  await page.getByPlaceholder("Tên hoặc biệt danh").fill("Linh");
  await page.getByLabel("Mục tiêu VSTEP").selectOption("B1");
  await page.getByLabel("Số phút học mỗi ngày").fill("20");
  await page.getByRole("button", { name: "Lưu nhịp học của mình" }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu");
  await page.reload();
  await expect(page.getByPlaceholder("Tên hoặc biệt danh")).toHaveValue("Linh");
  await page.goto("/");
  await expect(page.getByText("Chào Linh,", { exact: false })).toBeVisible();
  await expect(page.locator(".target-pill")).toContainText("B1");
});
test("reading draft survives reload, scoring is correct, mistakes get reviewed", async ({
  page,
}) => {
  await page.goto("/practice/reading-cafe");
  await page.locator(`input[name="rc1"][value="${missed("rc1")}"]`).check();
  await page
    .locator(".question")
    .filter({ has: page.locator('input[name="rc1"]') })
    .getByRole("button", { name: "Rất chắc" })
    .click();
  await expect
    .poll(async () => page.evaluate(() => localStorage.getItem("may-study-v1")))
    .toContain("rc1");
  await page.reload();
  await expect(
    page.locator(`input[name="rc1"][value="${missed("rc1")}"]`),
  ).toBeChecked();
  await expect(
    page
      .locator(".question")
      .filter({ has: page.locator('input[name="rc1"]') })
      .getByRole("button", { name: "Rất chắc" }),
  ).toHaveAttribute("aria-pressed", "true");
  for (const id of ["rc2", "rc3", "rc4", "rc5"]) {
    await page.locator(`input[name="${id}"][value="${key(id)}"]`).check();
    await page
      .locator(".question")
      .filter({ has: page.locator(`input[name="${id}"]`) })
      .getByRole("button", { name: "Chưa chắc" })
      .click();
  }
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(page.locator(".result-score")).toHaveText("4/5");
  await expect(
    page.getByRole("heading", { name: "Mình vừa học được gì?" }),
  ).toBeVisible();
  await expect(
    page.getByText("Sai dù đã rất chắc", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Ưu tiên xem lại câu sai", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByText("Cả bài kể quá trình Linh", { exact: false }),
  ).toBeVisible();
  await expect(page.locator(".evidence-block q").first()).toContainText(
    "she was providing a place to learn",
  );
  await expect(page.locator(".option-notes").first()).toContainText(
    `Vì sao ${letter(missed("rc1"))} chưa đúng:`,
  );
  await expect(page.locator(".option-notes").first()).toContainText(
    `Vì sao ${letter(key("rc1"))} đúng:`,
  );
  // A wrong answer now ends with one concrete thing to do about it. With no
  // earlier history the honest step is the notebook, not a diagnosis.
  const step = page
    .locator(".question")
    .filter({ has: page.locator('input[name="rc1"]') })
    .locator(".next-step");
  await expect(step).toContainText("Bước tiếp theo:");
  await expect(step).toContainText("Rất chắc");
  await expect(step.getByRole("link", { name: "Mở Sổ lỗi" })).toBeVisible();
  // The questions she answered right carry no suggestion at all.
  await expect(
    page
      .locator(".question")
      .filter({ has: page.locator('input[name="rc2"]') })
      .locator(".next-step"),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Mở sổ tay lỗi sai" }).click();
  await expect(page.getByText("1 câu đang cần sửa")).toBeVisible();
  await expect(page.getByText("Ưu tiên · Đã rất chắc")).toBeVisible();
  await page.locator(`input[name="rc1"][value="${key("rc1")}"]`).check();
  await page.getByRole("button", { name: "Kiểm tra lại", exact: true }).click();
  await expect(
    page.getByText("Cả bài kể quá trình Linh", { exact: false }),
  ).toBeVisible();
  await expect(page.locator(".evidence-block q")).toContainText(
    "she was providing a place to learn",
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Hôm nay không còn câu đến hạn." }),
  ).toBeVisible();
});
test("a mistake answered right later leaves the queue, and repeats are counted apart", async ({
  page,
}) => {
  const answer = async (wrong: string[]) => {
    for (const id of ["rc1", "rc2", "rc3", "rc4", "rc5"]) {
      const value = wrong.includes(id) ? missed(id) : key(id);
      await page.locator(`input[name="${id}"][value="${value}"]`).check();
      await page
        .locator(".question")
        .filter({ has: page.locator(`input[name="${id}"]`) })
        .getByRole("button", { name: "Chưa chắc" })
        .click();
    }
    await page
      .getByRole("button", { name: "Xem kết quả", exact: true })
      .click();
  };

  await page.goto("/practice/reading-cafe");
  await answer(["rc1"]);
  await page.goto("/mistakes");
  await expect(page.getByText("1 câu đang cần sửa")).toBeVisible();

  // Meet the same question again in a normal session and get it right. Before
  // this, the card stayed in the book and stayed due for ever: only the
  // notebook's own review button moved the schedule.
  await page.goto("/practice/reading-cafe");
  await answer([]);
  await page.goto("/mistakes");
  await expect(page.getByText("0 câu đang cần sửa")).toBeVisible();
  await expect(page.getByText("1 câu đã sửa được")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Hôm nay không còn câu đến hạn." }),
  ).toBeVisible();

  // The repeat must not flatter the ability figure that picks tomorrow's
  // lessons: first meeting was 4/5, so Reading stays at 80%.
  await page.goto("/progress");
  const reading = page
    .locator(".history-row")
    .filter({ hasText: "Reading" })
    .first();
  await expect(reading).toContainText("80%");
  await expect(reading).toContainText("Luyện lại 100%");
  await expect(reading).toContainText("1 bài lần đầu");
  await expect(reading).toContainText("1 lượt luyện lại");
});

test("the notebook shows the shape of the mistakes, not just the list", async ({
  page,
}) => {
  // reading-garden carries four detail questions: enough of one type for its
  // error rate to mean something. Get three of them wrong, two while sure.
  await page.goto("/practice/reading-garden");
  const wrong = ["rg1", "rg2", "rg3"];
  for (const id of ["rg1", "rg2", "rg3", "rg4", "rg5"]) {
    const miss = wrong.includes(id);
    await page
      .locator(`input[name="${id}"][value="${miss ? missed(id) : key(id)}"]`)
      .check();
    await page
      .locator(".question")
      .filter({ has: page.locator(`input[name="${id}"]`) })
      .getByRole("button", { name: miss ? "Rất chắc" : "Chưa chắc" })
      .click();
  }
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();

  await page.goto("/mistakes");
  const panel = page.locator(".weak-spots");
  await expect(
    panel.getByRole("heading", { name: "Chỗ mình hay vấp" }),
  ).toBeVisible();
  const detailRow = panel
    .locator("li")
    .filter({ hasText: "Thông tin chi tiết" });
  await expect(detailRow).toContainText("Sai 3/4 câu");
  await expect(detailRow).toContainText("3 câu sai dù đã chọn “Rất chắc”");
  // A type with a single question must not be reported as a rate.
  await expect(
    panel.locator("li").filter({ hasText: "Từ tham chiếu" }),
  ).toContainText("chưa đủ để kết luận");
  await detailRow.getByRole("link", { name: "Luyện dạng này" }).click();
  // Wait for the navigation itself: /mistakes has an h1 too, so asserting the
  // heading first can pass before the click has taken effect.
  await page.waitForURL(/\/practice\//);
  await expect(page.locator("main h1")).toBeVisible();
});

test("the exam date becomes a plan for the week, and nothing without one", async ({
  page,
}) => {
  await page.goto("/journey");
  const panel = page.locator(".week-plan");
  await expect(panel).toContainText("Chưa có ngày thi");
  await page.goto("/settings");
  const soon = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
  await page.getByLabel("Ngày thi dự kiến").fill(soon);
  await page.getByRole("button", { name: "Lưu nhịp học của mình" }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu");
  await page.goto("/journey");
  await expect(panel).toContainText("Hai tuần cuối");
  await expect(panel).toContainText("đề đủ cấu trúc");
  const far = new Date(Date.now() + 120 * 86400000).toISOString().slice(0, 10);
  await page.goto("/settings");
  await page.getByLabel("Ngày thi dự kiến").fill(far);
  await page.getByRole("button", { name: "Lưu nhịp học của mình" }).click();
  await page.goto("/journey");
  await expect(panel).toContainText("xây nền");
});

test("a word she got wrong can join the vocabulary garden", async ({
  page,
}) => {
  // rk4 is the vocabulary-in-context question of reading-market: get it wrong
  // and the notebook can turn it into a card.
  await page.goto("/practice/reading-market");
  for (const id of ["rk1", "rk2", "rk3", "rk4", "rk5"]) {
    await page
      .locator(
        `input[name="${id}"][value="${id === "rk4" ? missed(id) : key(id)}"]`,
      )
      .check();
    // Every question needs a confidence before the lesson can be submitted.
    await page
      .locator(".question")
      .filter({ has: page.locator(`input[name="${id}"]`) })
      .getByRole("button", { name: "Chưa chắc" })
      .click();
  }
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await page.goto("/mistakes");
  const add = page.getByRole("button", { name: /Thêm .*doubtful/ });
  await expect(add).toBeVisible();
  await add.click();
  await expect(page.locator(".saved-word-add")).toContainText(
    /Đã thêm .*doubtful/,
  );
  await page.goto("/vocabulary");
  await page.getByRole("button", { name: "Tất cả từ vựng" }).click();
  await page.getByLabel("Tìm từ vựng").fill("doubtful");
  const row = page.locator(".vocab-list-item");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Tự thêm");
  await expect(row).toContainText("thuyết phục");
  // Taking a card out also takes its review history, so it asks first.
  const asked: string[] = [];
  page.once("dialog", (dialog) => {
    asked.push(dialog.message());
    void dialog.dismiss();
  });
  await row.getByRole("button", { name: "Bỏ khỏi vườn" }).click();
  expect(asked.join(" ")).toContain("Lịch ôn của thẻ này cũng mất");
  await expect(page.locator(".vocab-list-item")).toHaveCount(1);
  page.once("dialog", (dialog) => void dialog.accept());
  await row.getByRole("button", { name: "Bỏ khỏi vườn" }).click();
  await expect(page.locator(".vocab-list-item")).toHaveCount(0);
});

test("the listening player can pause, seek by sentence and repeat one", async ({
  page,
}) => {
  await page.goto("/practice/listening-clinic");
  const panel = page.locator(".audio-panel");
  await expect(panel).toContainText("Câu 1/");
  // Pausing is only meaningful while something is playing.
  await expect(panel.getByRole("button", { name: "Tạm dừng" })).toBeDisabled();
  await panel.getByRole("button", { name: "Câu sau" }).click();
  await expect(panel.locator(".audio-position")).toContainText("Câu 2/");
  await panel.getByRole("button", { name: "Nghe lại câu này" }).click();
  await expect(panel.locator(".audio-position")).toContainText("Câu 2/");
  await panel.getByRole("button", { name: "Câu trước" }).click();
  await expect(panel.locator(".audio-position")).toContainText("Câu 1/");
  // The position is written out, not carried by the bar alone.
  await expect(panel.getByRole("img")).toHaveAttribute(
    "aria-label",
    /Đang ở câu 1 trên \d+/,
  );
});

test("cannot submit unanswered practice; writing is saved and reviewable", async ({
  page,
}) => {
  await page.goto("/practice/reading-cafe");
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(page.locator("main [role=alert]")).toContainText("chưa trả lời");
  await page.goto("/practice/writing-email");
  const draft =
    "Hi Alex, I am really happy to hear that you are visiting my city next month. We could visit the book street together.";
  await page.getByRole("textbox", { name: "Bài viết của bạn" }).fill(draft);
  await page.reload();
  await expect(
    page.getByRole("textbox", { name: "Bài viết của bạn" }),
  ).toHaveValue(draft);
  await rateSelfCheck(page);
  await page.getByRole("button", { name: "Hoàn thành buổi luyện" }).click();
  await expect(
    page.getByText("Chưa có điểm chấm cho bài này.", {
      exact: false,
    }),
  ).toBeVisible();
  await page.goto("/progress");
  await page.getByText("Xem lại bài viết đã nộp").click();
  await expect(page.getByText(draft, { exact: true })).toBeVisible();
});
test("writing is self-checked against criteria and the ratings are kept", async ({
  page,
}) => {
  await page.goto("/practice/writing-email");
  await page
    .getByRole("textbox", { name: "Bài viết của bạn" })
    .fill(
      "Dear Ms Hoa, I am writing about the training session next Friday. I would like to ask for a later start because my bus arrives at nine. I can bring the printed handouts for everyone if that helps. Please let me know whether ten o'clock is possible. Thank you very much for your help. Best regards, Gua.",
    );
  // The session cannot be filed until every criterion has been rated.
  await page.getByRole("button", { name: "Hoàn thành buổi luyện" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("tự kiểm tra");
  const panel = page.locator(".self-check");
  await expect(panel).toContainText("không phải thang chấm");
  await rateSelfCheck(page);
  await page.getByRole("button", { name: "Hoàn thành buổi luyện" }).click();
  await page.goto("/progress");
  await page.getByText("Mình đã tự chấm theo tiêu chí").click();
  await expect(page.getByText("Đủ yêu cầu của đề: Tạm ổn")).toBeVisible();
});

test("vocabulary recall schedules and persists", async ({ page }) => {
  await page.goto("/vocabulary");
  await expect(
    page.getByRole("heading", { name: "reliable", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Lật thẻ để xem nghĩa" }).click();
  await expect(page.getByText("đáng tin cậy", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Nhớ rồi" }).click();
  await expect(
    page.getByRole("heading", { name: "affordable", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "affordable", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Tất cả từ vựng", exact: true })
    .click();
  await page.getByRole("textbox", { name: "Tìm từ vựng" }).fill("reliable");
  await expect(page.locator(".vocab-list-item")).toHaveCount(1);
});
test("library search, skill filter, and unknown route", async ({ page }) => {
  await page.goto("/practice?skill=reading");
  // Counted from the bank so that adding a lesson never fails this filter test.
  await expect(page.locator(".lesson-card")).toHaveCount(
    lessons.filter((lesson) => lesson.skill === "reading").length,
  );
  await page.getByRole("textbox", { name: "Tìm bài học" }).fill("commute");
  await expect(page.locator(".lesson-card")).toHaveCount(1);
  await page.getByRole("textbox", { name: "Tìm bài học" }).fill("zzzz");
  await expect(
    page.getByRole("heading", { name: "Chưa có bài phù hợp" }),
  ).toBeVisible();
  await page.goto("/practice/not-a-lesson");
  await expect(
    page.getByRole("heading", { name: "Hình như mình đi lạc một chút." }),
  ).toBeVisible();
});
test("the library can show what has not been studied yet", async ({ page }) => {
  const state = freshState();
  const lesson = lessons.find((item) => item.id === "reading-cafe")!;
  state.attempts = [
    {
      id: "done-cafe",
      lessonId: lesson.id,
      skill: lesson.skill,
      date: "2026-09-10T02:00:00.000Z",
      answers: {},
      correct: 0,
      total: lesson.questions.length,
      seconds: 600,
      lessonRef: `${lesson.id}@v${lesson.version}`,
    },
  ];
  state.library = { [`${lesson.id}@v${lesson.version}`]: lesson };
  await page.addInitScript(
    (value) => localStorage.setItem("may-study-v1", JSON.stringify(value)),
    state,
  );
  await page.goto("/practice");
  await expect(
    page.getByText(`còn ${lessons.length - 1} bài chưa học`),
  ).toBeVisible();
  await page.getByRole("button", { name: "Chưa học", exact: true }).click();
  await expect(page.locator(".lesson-card")).toHaveCount(lessons.length - 1);
  await page.getByRole("button", { name: "Đã học", exact: true }).click();
  await expect(page.locator(".lesson-card")).toHaveCount(1);
  await expect(page.locator(".lesson-card")).toContainText(lesson.title);
});
test("timed exam continues through reload and finishes expired stages", async ({
  page,
}) => {
  await page.goto("/exam");
  await expect(
    page.getByRole("button", { name: "Bắt đầu 51 phút của mình" }),
  ).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Bắt đầu 51 phút của mình" }).click();
  await page.locator('input[name="lw1"][value="2"]').check();
  const before = await page.evaluate(
    () => JSON.parse(localStorage.getItem("may-study-v1")!).exam.deadline,
  );
  await page.reload();
  await expect(page.locator('input[name="lw1"][value="2"]')).toBeChecked();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("may-study-v1")!).exam.deadline,
    ),
  ).toBe(before);
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Nộp phần này & tiếp tục" }).click();
  await expect(
    page.getByRole("heading", { name: "Đọc: cứ tập trung từng bước." }),
  ).toBeVisible();
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("may-study-v1")!);
    s.exam.deadline = Date.now() - 7200000;
    localStorage.setItem("may-study-v1", JSON.stringify(s));
  });
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Buổi luyện đã khép lại." }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("may-study-v1")!).attempts.filter(
          (a: { skill: string }) =>
            a.skill === "writing" || a.skill === "speaking",
        ).length,
    ),
  ).toBe(0);
});
test("the second paper is a different exam, not the first one again", async ({
  page,
}) => {
  await page.goto("/exam");
  await page.getByRole("button", { name: "Đề 02 · 172 phút" }).click();
  await expect(page.locator(".panel").first()).toContainText("số 02");
  await expect(page.locator(".panel").first()).toContainText(
    "không dùng chung ngữ liệu",
  );
  await page
    .getByText("Mình có thời gian, đã kiểm tra âm thanh", { exact: false })
    .click();
  await page.getByRole("button", { name: "Bắt đầu 172 phút của mình" }).click();
  // Its own Listening material, not paper 01's.
  await expect(page.locator("main")).toContainText("Library opening hours");
  const stored = await page.evaluate(
    () => JSON.parse(localStorage.getItem("may-study-v1")!).exam,
  );
  expect(stored.mode).toBe("full2");
  expect(stored.stagePlan[3].lessonIds).toEqual([
    "exam2-speaking-1",
    "exam2-speaking-2",
    "exam2-speaking-3",
  ]);
});

test("backup export/import and invalid data protection", async ({ page }) => {
  await page.goto("/settings");
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất bản sao", exact: true }).click();
  expect((await event).suggestedFilename()).toMatch(/may-backup.*json/);
  const s = freshState();
  s.profile.name = "Mai";
  s.profile.onboarded = true;
  page.on("dialog", (d) => d.accept());
  await page.locator('input[type="file"]').setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(s)),
  });
  await expect(page.getByPlaceholder("Tên hoặc biệt danh")).toHaveValue("Mai");
  await page.locator('input[type="file"]').setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":99}'),
  });
  await expect(page.locator("main [role=alert]")).toContainText(
    "Không nhập được",
  );
  await expect(page.getByPlaceholder("Tên hoặc biệt danh")).toHaveValue("Mai");
});
test("corrupt local state is preserved instead of overwritten", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("may-study-v1", "corrupt-json"),
  );
  await page.goto("/");
  await expect(page.locator("main [role=alert]")).toContainText(
    "Bản gốc chưa bị ghi đè",
  );
  expect(await page.evaluate(() => localStorage.getItem("may-study-v1"))).toBe(
    "corrupt-json",
  );
  // The banner sends the learner to Cài đặt to export, so that export must
  // carry the damaged original: it is the only copy of her history left.
  await page.goto("/settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất bản sao", exact: true }).click();
  const saved = await (await download).createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of saved) chunks.push(chunk as Buffer);
  expect(Buffer.concat(chunks).toString()).toContain("corrupt-json");
});
test("another tab repairs storage without losing this tab's unsaved changes", async ({
  page,
}) => {
  const other = await page.context().newPage();
  await other.goto("/");
  const restored = freshState();
  restored.profile.name = "Bản đã phục hồi";
  restored.profile.onboarded = true;
  await other.evaluate((state) => {
    localStorage.setItem("may-study-v1", JSON.stringify(state));
  }, restored);
  await page.goto("/settings");
  const name = page.getByPlaceholder("Tên hoặc biệt danh");
  await expect(name).toHaveValue(restored.profile.name);

  await other.evaluate(() => localStorage.setItem("may-study-v1", "corrupt"));
  const warning = page.locator("main [role=alert]");
  await expect(warning).toContainText("Bản gốc chưa bị ghi đè");
  await name.fill("Chỉ lưu trong tab này");
  await page.getByRole("button", { name: "Lưu nhịp học của mình" }).click();

  await other.evaluate((state) => {
    localStorage.setItem("may-study-v1", JSON.stringify(state));
  }, restored);

  await expect(warning).toHaveCount(0);
  await expect(name).toHaveValue(restored.profile.name);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tải bản sao chưa lưu" }).click();
  const file = await (await download).path();
  expect(JSON.parse(readFileSync(file, "utf8")).profile.name).toBe(
    "Chỉ lưu trong tab này",
  );
});
test("recording uses a real MediaRecorder and survives reload", async ({
  browser,
}) => {
  const context = await browser.newContext({ permissions: ["microphone"] });
  const page = await context.newPage();
  await page.goto("/practice/speaking-social");
  await page
    .getByRole("button", { name: "Bắt đầu ghi âm", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Dừng ghi âm", exact: true }),
  ).toBeVisible();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Dừng ghi âm", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Tải bản ghi", exact: true }),
  ).toBeVisible();
  expect(
    await page
      .locator("audio")
      .evaluate((audio: HTMLAudioElement) => audio.src.startsWith("blob:")),
  ).toBe(true);
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Tải bản ghi", exact: true }),
  ).toBeVisible();
  // A speaking prompt now carries an answer to compare against, labelled for
  // what it is: something written to sound spoken, not a certified answer.
  await page
    .getByText("Xem một câu trả lời mẫu và đối chiếu từng tiêu chí")
    .click();
  await expect(page.getByText("viết theo lối nói")).toBeVisible();
  await rateSelfCheck(page);
  await page.getByRole("button", { name: "Hoàn thành buổi luyện" }).click();
  await expect(
    page.getByRole("heading", { name: "Gùa đã dành thời gian để luyện tập." }),
  ).toBeVisible();
  // Settings can now say what the take costs, measured rather than guessed.
  await page.goto("/settings");
  const storage = page
    .locator(".panel")
    .filter({ hasText: "Chỗ ở của dữ liệu" });
  // Exactly one copy: filing moves the take to the session and clears the
  // draft, which used to leave two copies of the same audio behind.
  await expect(storage.getByText("1 bản ghi")).toBeVisible();
  await expect(
    storage.getByText(/^\d+(\.\d+)? (B|KB|MB)$/).first(),
  ).toBeVisible();
  // A take captured a minute ago is not old, so the bulk delete stays off.
  await expect(
    storage.getByRole("button", { name: /Xoá bản ghi cũ hơn/ }),
  ).toBeDisabled();
  // Coming back later, the take already filed must not pass as a new answer:
  // the draft copy is gone (it lives in the history now) and the session
  // cannot be filed again without recording something new.
  await page.goto("/practice/speaking-social");
  await expect(
    page.getByRole("button", { name: "Bắt đầu ghi âm", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Tải bản ghi", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Hoàn thành buổi luyện" }).click();
  await expect(page.locator("main [role=alert]")).toContainText("Ghi âm");
  const speaking = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("may-study-v1")!).attempts.filter(
        (a: { skill: string }) => a.skill === "speaking",
      ).length,
  );
  expect(speaking).toBe(1);
  // Every filed session keeps its own copy on the device, so the history has to
  // offer a way to remove one.
  await page.goto("/progress");
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByText("Nghe lại bản ghi của buổi này").click();
  await expect(page.locator("audio")).toBeVisible();
  await page.getByRole("button", { name: "Xóa bản ghi này" }).click();
  await expect(page.getByText("Đã xóa bản ghi của buổi này")).toBeVisible();
  await page.reload();
  await page.getByText("Nghe lại bản ghi của buổi này").click();
  await expect(page.getByText("Không có bản ghi cho buổi này")).toBeVisible();
  await context.close();
});
test("every main route loads without runtime errors and fits mobile", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const route of [
    "/",
    "/journey",
    "/practice",
    "/exam",
    "/papers",
    "/papers/132",
    "/papers/review-1309",
    "/vocabulary",
    "/mistakes",
    "/progress",
    "/guide",
    "/settings",
  ]) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      route,
    ).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("two sittings of the timed room are compared, and honestly", async ({
  page,
}) => {
  const state = freshState();
  const sitting = (
    id: string,
    prefix: string,
    date: string,
    listening: number,
    reading: number,
  ) => [
    {
      id: `exam:${id}:${prefix}-listen-1`,
      lessonId: `${prefix}-listen-1`,
      skill: "listening" as const,
      date,
      answers: {},
      correct: listening,
      total: 35,
      seconds: 2400,
    },
    {
      id: `exam:${id}:${prefix}-read-1`,
      lessonId: `${prefix}-read-1`,
      skill: "reading" as const,
      date,
      answers: {},
      correct: reading,
      total: 40,
      seconds: 3600,
    },
  ];
  state.attempts = [
    ...sitting("s1", "full", "2026-08-01T02:00:00.000Z", 20, 24),
    ...sitting("s2", "full", "2026-09-01T02:00:00.000Z", 31, 36),
  ];
  // Seed once only: the second half of this test replaces the state and
  // reloads, and an init script that ran again would put the first one back.
  await page.addInitScript((value) => {
    if (!localStorage.getItem("may-study-v1"))
      localStorage.setItem("may-study-v1", JSON.stringify(value));
  }, state);
  await page.goto("/progress");
  await expect(
    page.getByRole("heading", { name: "Những lần thi thử" }),
  ).toBeVisible();
  await expect(page.getByText("31/35 Nghe")).toBeVisible();
  // The same paper twice: the app must say what that number really measures.
  await expect(page.getByText("đo trí nhớ về đề")).toBeVisible();
  // A different paper the second time is a fair comparison, and says so.
  state.attempts = [
    ...sitting("s1", "full", "2026-08-01T02:00:00.000Z", 20, 24),
    ...sitting("s2", "exam2", "2026-09-01T02:00:00.000Z", 27, 28),
  ];
  await page.evaluate(
    (value) => localStorage.setItem("may-study-v1", JSON.stringify(value)),
    state,
  );
  await page.reload();
  await expect(page.getByText("Nghe +20 điểm phần trăm")).toBeVisible();
  await expect(page.getByText("Đọc +10 điểm phần trăm")).toBeVisible();
});

test("a word card waits for the lesson it was taken from", async ({ page }) => {
  const state = freshState();
  await page.addInitScript((value) => {
    if (!localStorage.getItem("may-study-v1"))
      localStorage.setItem("may-study-v1", JSON.stringify(value));
  }, state);
  await page.goto("/vocabulary");
  await page.getByRole("button", { name: "Tất cả từ vựng" }).click();
  // "realised" is quoted from reading-cafe, which she has not read yet.
  await expect(page.getByText("Còn 48 thẻ nữa đang chờ")).toBeVisible();
  await expect(
    page.locator(".vocab-list-item", { hasText: "realised" }),
  ).toHaveCount(0);
  state.attempts = [
    {
      id: "met-cafe",
      lessonId: "reading-cafe",
      skill: "reading" as const,
      date: "2026-09-10T02:00:00.000Z",
      answers: {},
      correct: 5,
      total: 5,
      seconds: 600,
    },
  ];
  await page.evaluate(
    (value) => localStorage.setItem("may-study-v1", JSON.stringify(value)),
    state,
  );
  await page.reload();
  await page.getByRole("button", { name: "Tất cả từ vựng" }).click();
  await expect(
    page.locator(".vocab-list-item", { hasText: "realised" }),
  ).toHaveCount(1);
  await expect(page.getByText("Còn 46 thẻ nữa đang chờ")).toBeVisible();
});

test("a lost phone: export, wipe everything, import, history intact", async ({
  page,
}) => {
  // The drill the owner would otherwise have to do by hand. Everything the
  // learner cannot recreate — her results, her mistakes, her saved words and
  // an unfinished draft — has to survive a device that is gone.
  await page.goto("/practice/reading-market");
  for (const id of ["rk1", "rk2", "rk3", "rk4", "rk5"]) {
    await page
      .locator(
        `input[name="${id}"][value="${id === "rk4" ? missed(id) : key(id)}"]`,
      )
      .check();
    await page
      .locator(".question")
      .filter({ has: page.locator(`input[name="${id}"]`) })
      .getByRole("button", { name: "Chưa chắc" })
      .click();
  }
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(page.locator(".result-score")).toHaveText("4/5");
  await page.goto("/mistakes");
  await page.getByRole("button", { name: /Thêm .*doubtful/ }).click();
  // An unfinished piece of writing counts as work too.
  await page.goto("/practice/writing-email");
  await page
    .getByRole("textbox", { name: "Bài viết của bạn" })
    .fill("Hi Alex, I am still writing this.");
  await expect
    .poll(async () =>
      page.evaluate(() => localStorage.getItem("may-study-v1") ?? ""),
    )
    .toContain("still writing this");

  await page.goto("/settings");
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất bản sao", exact: true }).click();
  const file = await (await event).path();
  const backup = readFileSync(file, "utf8");
  expect(JSON.parse(backup).attempts).toHaveLength(1);

  // The phone is gone: every trace of her work on this device disappears.
  await page.evaluate(async () => {
    localStorage.clear();
    sessionStorage.clear();
    await new Promise((resolve) => {
      const request = indexedDB.deleteDatabase("may-recordings");
      request.onsuccess = resolve;
      request.onerror = resolve;
      request.onblocked = resolve;
    });
  });
  await page.reload();
  await expect(page.getByPlaceholder("Tên hoặc biệt danh")).toHaveValue("Gùa");
  page.on("dialog", (d) => d.accept());
  await page.locator('input[type="file"]').setInputFiles({
    name: "may-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(backup),
  });

  // Back, in the places she would look.
  await page.goto("/progress");
  await expect(
    page
      .locator(".history-row")
      .filter({ hasText: "The market that opens at four" })
      .first(),
  ).toBeVisible();
  await page.goto("/mistakes");
  await expect(page.getByText("1 câu đang cần sửa")).toBeVisible();
  await page.goto("/vocabulary");
  await page.getByRole("button", { name: "Tất cả từ vựng" }).click();
  await page.getByLabel("Tìm từ vựng").fill("doubtful");
  await expect(page.locator(".vocab-list-item")).toHaveCount(1);
  await page.goto("/practice/writing-email");
  await expect(
    page.getByRole("textbox", { name: "Bài viết của bạn" }),
  ).toHaveValue("Hi Alex, I am still writing this.");
});

test("a bad paper does not turn the notebook into a wall", async ({ page }) => {
  // One full paper answered badly files 75 cards at once. The notebook shows
  // the ones worth doing first and asks before unrolling the rest.
  const state = freshState();
  const paper = allLessons.filter(
    (lesson) => lesson.id.startsWith("full-") && lesson.questions.length,
  );
  state.attempts = paper.map((lesson) => ({
    id: `exam:s1:${lesson.id}`,
    lessonId: lesson.id,
    skill: lesson.skill,
    date: "2026-09-10T02:00:00.000Z",
    answers: Object.fromEntries(
      lesson.questions.map((q) => [q.id, (q.answer + 1) % q.options.length]),
    ),
    correct: 0,
    total: lesson.questions.length,
    seconds: 600,
    lessonRef: `${lesson.id}@v${lesson.version}`,
  }));
  state.library = Object.fromEntries(
    paper.map((lesson) => [`${lesson.id}@v${lesson.version}`, lesson]),
  );
  await page.addInitScript(
    (value) => localStorage.setItem("may-study-v1", JSON.stringify(value)),
    state,
  );
  await page.goto("/mistakes");
  await expect(page.getByText("75 câu đang cần sửa")).toBeVisible();
  const cards = page
    .locator(".stack > .panel")
    .filter({ hasText: "Mở bài gốc" });
  await expect(cards).toHaveCount(10);
  await page.getByRole("button", { name: /Xem thêm 10 câu/ }).click();
  await expect(cards).toHaveCount(20);
});

test("a bug report can leave the phone in one tap, carrying no writing", async ({
  page,
}) => {
  // A phone has a share sheet; this stub records what the page would hand it.
  await page.addInitScript(() => {
    const shared: string[] = [];
    (window as unknown as { __shared: string[] }).__shared = shared;
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data: { text: string }) => {
        shared.push(data.text);
        return Promise.resolve();
      },
    });
  });
  await page.goto("/practice/writing-email");
  await page
    .getByRole("textbox", { name: "Bài viết của bạn" })
    .fill("Dear Alex, I am writing about the delayed order.");
  await page.goto("/settings");
  await page.getByRole("button", { name: "Gửi báo lỗi" }).click();
  await expect(page.getByRole("status")).toContainText("Đã mở chỗ gửi báo lỗi");
  const text = await page.evaluate(
    () => (window as unknown as { __shared: string[] }).__shared[0],
  );
  expect(text).toContain("Mây — báo lỗi");
  expect(text).toContain("Trang: /settings");
  expect(text).toContain("1 bài nháp");
  expect(text).not.toContain("Dear Alex");
});
test("the dot for today shows a tick she can actually see once she has studied", async ({
  page,
}) => {
  // Today's dot is both "today" and, after a lesson, "complete". The two rules
  // fought and the near-white one won, leaving a white tick on a near-white
  // ground: present in the page, invisible on the screen.
  await page.goto("/practice/reading-market");
  for (const id of ["rk1", "rk2", "rk3", "rk4", "rk5"]) {
    await page.locator(`input[name="${id}"][value="${key(id)}"]`).check();
    await page
      .locator(".question")
      .filter({ has: page.locator(`input[name="${id}"]`) })
      .getByRole("button", { name: "Chưa chắc" })
      .click();
  }
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await page.goto("/");
  const dot = page.locator(".day-dot.today.complete");
  await expect(dot).toBeVisible();
  const [tick, ground] = await dot.evaluate((element) => {
    const style = getComputedStyle(element);
    return [style.color, style.backgroundColor];
  });
  const luminance = (rgb: string) => {
    const [r, g, b] = (rgb.match(/\d+/g) ?? ["0", "0", "0"])
      .slice(0, 3)
      .map((value) => {
        const channel = Number(value) / 255;
        return channel <= 0.03928
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(tick), luminance(ground)].sort(
    (a, b) => b - a,
  );
  // The broken state measured 1.09:1; the same pink the earlier days use is 2.2.
  expect((light + 0.05) / (dark + 0.05)).toBeGreaterThan(2);
});

test("her name never runs into the word beside it on any page", async ({
  page,
}) => {
  // JSX drops the space when a line ends on `{name}` and the next line starts
  // with text. It showed on the journey page as "thời gian Gùacó", which no
  // type check, lint rule or contrast test can see: only the rendered text can.
  const routes = [
    "/",
    "/journey",
    "/practice",
    "/exam",
    "/vocabulary",
    "/mistakes",
    "/progress",
    "/settings",
    "/guide",
    "/practice/reading-cafe",
    "/practice/listening-weekend",
    "/practice/writing-email",
    "/practice/speaking-social",
  ];
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    const text = await page.locator("body").innerText();
    // "Gùa" glued to a letter on either side. Straight and curly quotes, and
    // punctuation, are legitimate neighbours; letters are not.
    expect(text.match(/\p{L}Gùa|Gùa\p{L}/gu), route).toBeNull();
  }
  // Names people really type. An emoji first letter is two UTF-16 units and
  // used to print half a character in the avatar; "Gùa" typed with a combining
  // accent is another string and missed the nickname the app keys on.
  const rename = async (name: string) => {
    await page.goto("/settings");
    await page.getByPlaceholder("Tên hoặc biệt danh").fill(name);
    await page.getByRole("button", { name: "Lưu nhịp học của mình" }).click();
    await page.goto("/");
    await expect(page.locator(".profile-link")).toContainText(
      name.trim().normalize("NFC"),
    );
  };
  await rename("🐢 Linh");
  await expect(page.locator(".avatar").first()).toHaveText("🐢");
  await rename("Gùa".normalize("NFD"));
  await expect(page.locator(".avatar").first()).toHaveText("G");
  await expect(page.locator(".profile-link")).toContainText("Rùa nhỏ");
});

test("finishing a lesson points at the next one of today's plan", async ({
  page,
}) => {
  // Every lesson used to end with "practise again" and "open the notebook", so
  // each one meant a trip back to the front page to find the next card.
  await page.goto("/");
  const plan = page.locator(".plan-list a[href^='/practice/']");
  await expect(plan.first()).toBeVisible();
  const hrefs = await plan.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")),
  );
  expect(hrefs.length).toBeGreaterThan(1);
  // The first lesson of a fresh plan is a Listening one: answer by the first
  // option, which is enough to file it.
  await page.goto(hrefs[0]!);
  const count = await page.locator(".question").count();
  expect(count, "the first planned lesson should be an objective one").toBe(4);
  for (let index = 0; index < count; index++) {
    const card = page.locator(".question").nth(index);
    await card.locator('input[type="radio"]').first().check();
    await card.getByRole("button", { name: "Chưa chắc" }).click();
  }
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  const next = page.getByRole("link", { name: "Bài tiếp theo hôm nay" });
  await expect(next).toBeVisible();
  await expect(next).toHaveAttribute("href", hrefs[1]!);
  await expect(page.locator(".result-banner")).toContainText(
    `Hôm nay còn ${hrefs.length - 1} bài trong kế hoạch`,
  );
  await next.click();
  await page.waitForURL(`**${hrefs[1]}`);
});

test("a corrected question says when it comes back in words, not a timestamp", async ({
  page,
}) => {
  await page.goto("/practice/reading-cafe");
  // Everything right except rc1, so the notebook holds exactly one card.
  for (const id of ["rc1", "rc2", "rc3", "rc4", "rc5"]) {
    await page
      .locator(
        `input[name="${id}"][value="${id === "rc1" ? missed(id) : key(id)}"]`,
      )
      .check();
    await page
      .locator(".question")
      .filter({ has: page.locator(`input[name="${id}"]`) })
      .getByRole("button", { name: "Chưa chắc" })
      .click();
  }
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await page.goto("/mistakes");
  await page.locator(`input[name="rc1"][value="${key("rc1")}"]`).check();
  await page.getByRole("button", { name: "Kiểm tra lại" }).first().click();
  const note = page.getByText(/Đã xếp lịch ôn tiếp:/);
  await expect(note).toBeVisible();
  await expect(note).toContainText("ngày mai");
  // No seconds and no raw time-of-day.
  await expect(note).not.toContainText(/\d{1,2}:\d{2}/);
});

test("a listening passage plays again from its first sentence once it has finished", async ({
  page,
}) => {
  // After a full listen the pointer sat on the last sentence, and the play
  // button resumes from the pointer: "play again" spoke that one sentence and
  // stopped. A fake voice that finishes each sentence lets the test run a
  // whole passage, which headless Chromium's real synthesis never does.
  await page.addInitScript(() => {
    const spoken: string[] = [];
    (window as unknown as { __spoken: string[] }).__spoken = spoken;
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speak(utterance: SpeechSynthesisUtterance) {
          spoken.push(utterance.text);
          // A held voice never finishes, so the test can stop mid-passage.
          if ((window as unknown as { __hold?: boolean }).__hold) return;
          setTimeout(() => utterance.onend?.(new Event("end") as never), 10);
        },
        cancel() {},
        pause() {},
        resume() {},
        getVoices: () => [],
      },
    });
  });
  await page.goto("/practice/listening-weekend");
  await expect(page.locator(".audio-panel")).toBeVisible();
  const total = Number(
    (await page.locator(".audio-position").innerText()).split("/")[1],
  );
  expect(total).toBeGreaterThan(5);
  const play = page.locator(".audio-controls button").first();
  const spoken = () =>
    page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);
  async function listenThrough() {
    await play.click();
    // Back to a play button, not "Dừng": the passage reached its end.
    await expect(play).not.toContainText("Dừng");
  }
  await listenThrough();
  const first = await spoken();
  expect(first).toHaveLength(total);
  await page.evaluate(() => {
    (window as unknown as { __spoken: string[] }).__spoken.length = 0;
  });
  await listenThrough();
  const second = await spoken();
  // The whole passage again, beginning with the sentence it began with.
  expect(second).toHaveLength(total);
  expect(second[0]).toBe(first[0]);
  // "Nghe lại câu này" repeats one sentence. It used to carry on from there to
  // the end of the passage, which is not what anyone pressing it wants.
  await page.evaluate(() => {
    (window as unknown as { __hold: boolean }).__hold = true;
  });
  await page.getByRole("button", { name: "Câu trước" }).click();
  await expect(play).toContainText("Dừng");
  await play.click();
  await expect(page.locator(".audio-position")).toHaveText(
    `Câu ${total - 1}/${total}`,
  );
  await page.evaluate(() => {
    const probe = window as unknown as { __hold: boolean; __spoken: string[] };
    probe.__hold = false;
    probe.__spoken.length = 0;
  });
  await page.getByRole("button", { name: "Nghe lại câu này" }).click();
  await expect(play).not.toContainText("Dừng");
  const once = await spoken();
  expect(once).toEqual([first[total - 2]]);
  await expect(page.locator(".audio-position")).toHaveText(
    `Câu ${total - 1}/${total}`,
  );
});

test("the player copes with Chrome's speech quirks: voices that arrive late, and a sentence too long for one utterance", async ({
  page,
}) => {
  // Chrome fills its voice list a moment after the speech object is first
  // touched, and tells the page with `voiceschanged`. Its network voices also
  // stop an utterance after about fifteen seconds without ever saying it has
  // ended, which would leave the player "playing" in silence. This stands in
  // for both: the voices come 150 ms after the first ask, and an utterance
  // longer than the limit never ends.
  await page.addInitScript((limit) => {
    const spoken: { text: string; voice: string | null }[] = [];
    (window as unknown as { __spoken: typeof spoken }).__spoken = spoken;
    // A real utterance refuses a voice that is not one of the browser's own,
    // and headless Chromium has none to offer, so the utterance is faked too.
    class FakeUtterance {
      text: string;
      lang = "";
      rate = 1;
      voice: { name: string; lang: string } | null = null;
      onend: ((event: Event) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: FakeUtterance,
    });
    const voices = [
      { name: "Test GB", lang: "en-GB" },
      { name: "Test US", lang: "en-US" },
    ];
    let asked = false;
    const synth = Object.assign(new EventTarget(), {
      getVoices() {
        if (!asked) {
          asked = true;
          setTimeout(
            () => synth.dispatchEvent(new Event("voiceschanged")),
            150,
          );
          return [];
        }
        return voices;
      },
      speak(utterance: FakeUtterance) {
        spoken.push({
          text: utterance.text,
          voice: utterance.voice ? utterance.voice.name : null,
        });
        // A cut-off utterance is never reported as ended.
        if (utterance.text.length > limit) return;
        setTimeout(() => utterance.onend?.(new Event("end")), 5);
      },
      cancel() {},
      pause() {},
      resume() {},
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: synth,
    });
  }, UTTERANCE_LIMIT);
  const lesson = lessons.find((item) => item.id === "listening-course")!;
  const sentences = speechChunks(lesson.text);
  const expected = sentences.flatMap((part) => speechPieces(part.text));
  // The lesson has sentences over the limit, or this proves nothing.
  expect(expected.length).toBeGreaterThan(sentences.length);
  await page.goto("/practice/listening-course");
  await expect(page.locator(".audio-panel")).toBeVisible();
  // She takes longer than that to reach the button.
  await page.waitForTimeout(400);
  const play = page.locator(".audio-controls button").first();
  await play.click();
  await expect(play).not.toContainText("Dừng");
  const spoken = await page.evaluate(
    () =>
      (
        window as unknown as {
          __spoken: { text: string; voice: string | null }[];
        }
      ).__spoken,
  );
  // Every sentence said, long ones in pieces, in order, to the end.
  expect(spoken.map((item) => item.text)).toEqual(expected);
  expect(
    Math.max(...spoken.map((item) => item.text.length)),
  ).toBeLessThanOrEqual(UTTERANCE_LIMIT);
  // Even the first play had its voices: the English one it likes best.
  expect(new Set(spoken.map((item) => item.voice))).toEqual(
    new Set(["Test GB"]),
  );
  await expect(page.locator(".audio-position")).toHaveText(
    `Câu ${sentences.length}/${sentences.length}`,
  );
});

test("the history writes a date she can read, and the chart panel is not stretched", async ({
  page,
}) => {
  await page.goto("/practice/reading-market");
  for (const id of ["rk1", "rk2", "rk3", "rk4", "rk5"]) {
    await page.locator(`input[name="${id}"][value="${key(id)}"]`).check();
    await page
      .locator(".question")
      .filter({ has: page.locator(`input[name="${id}"]`) })
      .getByRole("button", { name: "Chưa chắc" })
      .click();
  }
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await page.goto("/progress");
  // The skills column reuses `.history-row`; a session row is the one with minutes.
  const row = page.locator(".history-row small", { hasText: " phút" }).first();
  await expect(row).toBeVisible();
  // "7/10/2026 · 03:36", not "03:36:27 7/10/2026".
  await expect(row).toContainText(/\d{1,2}\/\d{1,2}\/\d{4} · \d{2}:\d{2}/);
  await expect(row).not.toContainText(/\d{2}:\d{2}:\d{2}/);
  // The 7-day chart is a fixed 180px: its panel must not be stretched to the
  // height of the skills column beside it, leaving a tall empty box.
  const chart = await page
    .locator(".panel", { has: page.locator(".activity-chart") })
    .boundingBox();
  const skills = await page
    .locator(".panel", { hasText: "Bức tranh từng kỹ năng" })
    .boundingBox();
  expect(chart!.height).toBeLessThan(skills!.height);
  // Months of study must not become one endless page: the newest twenty are
  // shown and the rest come on request.
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("may-study-v1")!);
    const first = state.attempts[0];
    for (let i = 0; i < 44; i++)
      state.attempts.push({ ...first, id: `copy-${i}` });
    localStorage.setItem("may-study-v1", JSON.stringify(state));
  });
  await page.reload();
  const sessions = page.locator(".history-row small", { hasText: " phút" });
  await expect(sessions).toHaveCount(20);
  await page.getByRole("button", { name: "Xem thêm 20 buổi" }).click();
  await expect(sessions).toHaveCount(40);
  await page.getByRole("button", { name: "Xem thêm 5 buổi" }).click();
  await expect(sessions).toHaveCount(45);
  await expect(page.getByRole("button", { name: /Xem thêm/ })).toHaveCount(0);
});

test("a card marked 'again' that comes due does not replace the card she is on", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/vocabulary");
  await expect(
    page.getByRole("heading", { name: "reliable", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Lật thẻ để xem nghĩa" }).click();
  await page.getByRole("button", { name: "Chưa nhớ" }).click();
  // The next card is a new one; she is thinking about it.
  await expect(
    page.getByRole("heading", { name: "affordable", exact: true }),
  ).toBeVisible();
  // Eleven minutes pass: "reliable" is due again, but not under her nose.
  await page.clock.fastForward("11:00");
  await expect(
    page.getByRole("heading", { name: "affordable", exact: true }),
  ).toBeVisible();
  // Once she has answered, the returning card is the next one.
  await page.getByRole("button", { name: "Lật thẻ để xem nghĩa" }).click();
  await page.getByRole("button", { name: "Nhớ rồi" }).click();
  await expect(
    page.getByRole("heading", { name: "reliable", exact: true }),
  ).toBeVisible();
});

test("the home screen and the garden count the same due cards, her own included", async ({
  page,
}) => {
  await page.goto("/vocabulary");
  await page.getByRole("button", { name: "Lật thẻ để xem nghĩa" }).click();
  await page.getByRole("button", { name: "Nhớ rồi" }).click();
  const due = async () =>
    Number(
      (
        await page.getByRole("button", { name: /^Ôn hôm nay/ }).innerText()
      ).match(/(\d+)\s*$/)![1],
    );
  const before = await due();
  // Two cards she added herself, as the notebook would have saved them.
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("may-study-v1")!);
    const at = new Date().toISOString();
    state.savedWords = { rc4: { addedAt: at }, rk4: { addedAt: at } };
    localStorage.setItem("may-study-v1", JSON.stringify(state));
  });
  await page.reload();
  expect(await due()).toBe(before + 2);
  // The home screen says the same number, not the authored cards alone.
  await page.goto("/");
  await expect(
    page.locator("section", { hasText: "SPACED REPETITION" }),
  ).toContainText(`${before + 2} từ`);
});

test("the word list is found without typing the diacritics", async ({
  page,
}) => {
  await page.goto("/vocabulary");
  await page
    .getByRole("button", { name: "Tất cả từ vựng", exact: true })
    .click();
  const search = page.getByRole("textbox", { name: "Tìm từ vựng" });
  await search.fill("ben vung");
  await expect(page.locator(".vocab-list-item")).toHaveCount(1);
  await expect(page.locator(".vocab-list-item")).toContainText("sustainable");
  // Capitals and the other composition of the same letters find it as well.
  await search.fill("BỀN VỮNG".normalize("NFD"));
  await expect(page.locator(".vocab-list-item")).toHaveCount(1);
});

test("finishing a Speaking lesson while still recording, or the instant after stopping, says what is happening", async ({
  page,
}) => {
  await page.goto("/practice/speaking-social");
  await page
    .getByRole("button", { name: "Bắt đầu ghi âm", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Dừng ghi âm", exact: true }),
  ).toBeVisible();
  await page.waitForTimeout(1200);
  await rateSelfCheck(page);
  const finish = page.getByRole("button", { name: "Hoàn thành buổi luyện" });
  const unfinished = page.getByText(/Bản ghi chưa xong/);
  const misleading = page.getByText(/Ghi âm câu trả lời trước khi hoàn thành/);
  // Still recording: it is not "nothing recorded".
  await finish.click();
  await expect(unfinished).toBeVisible();
  await expect(misleading).toHaveCount(0);
  // Stopped and finishing in the same instant, before the take is stored.
  await Promise.all([
    page.getByRole("button", { name: "Dừng ghi âm", exact: true }).click(),
    finish.click({ noWaitAfter: true }),
  ]);
  await expect(misleading).toHaveCount(0);
  // Once the take is stored, the same button files the session. On a fast
  // machine the take is already stored when the click lands and the session is
  // filed by that click, so only press again if it was not.
  const done = page.getByRole("heading", {
    name: "Gùa đã dành thời gian để luyện tập.",
  });
  await expect(
    page.getByRole("link", { name: "Tải bản ghi", exact: true }),
  ).toBeVisible();
  if (!(await done.isVisible())) await finish.click();
  await expect(done).toBeVisible();
});

test("the lesson clock moves every second, not in steps of ten", async ({
  page,
}) => {
  await page.goto("/practice/reading-market");
  const clock = async () => {
    const text = await page.locator("[role=timer]").first().innerText();
    const [minutes, seconds] = text
      .match(/(\d+):(\d{2})/)!
      .slice(1)
      .map(Number);
    return minutes * 60 + seconds;
  };
  await page.waitForTimeout(3500);
  // Three and a half seconds in: it shows them, instead of waiting for the
  // tenth second to write a batch.
  const early = await clock();
  expect(early).toBeGreaterThanOrEqual(2);
  expect(early).toBeLessThanOrEqual(5);
  // The whole session still adds up when a batch is written (after ten).
  await page.waitForTimeout(8000);
  const later = await clock();
  expect(later).toBeGreaterThanOrEqual(10);
  expect(later).toBeLessThanOrEqual(13);
});

test("changing an answer asks again how sure she is", async ({ page }) => {
  await page.goto("/practice/reading-market");
  const first = page.locator(".question").first();
  const sure = first.getByRole("button", { name: "Rất chắc" });
  await first.getByRole("radio").nth(0).check();
  await sure.click();
  await expect(sure).toHaveAttribute("aria-pressed", "true");
  // The same answer again changes nothing.
  await first.getByRole("radio").nth(0).check();
  await expect(sure).toHaveAttribute("aria-pressed", "true");
  // A different answer is a different claim: the earlier "sure" is gone.
  await first.getByRole("radio").nth(1).check();
  await expect(sure).toHaveAttribute("aria-pressed", "false");
  await expect(first.getByRole("button", { name: "Đoán" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  // It survives a reload as "not answered", so the lesson cannot be filed
  // with the old rating standing in for the new answer.
  await page.reload();
  await expect(
    page.locator(".question").first().getByRole("button", { name: "Rất chắc" }),
  ).toHaveAttribute("aria-pressed", "false");
});
