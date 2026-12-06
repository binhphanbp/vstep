import { test, expect } from "@playwright/test";
import {
  freshState,
  getExamStages,
  recordAttempt,
} from "../../src/lib/learning";
import { allLessons } from "../../src/lib/full-exam-content";
test("full exam navigates all materials and restores both writing tasks", async ({
  page,
}) => {
  await page.goto("/exam");
  await page.getByRole("button", { name: "Đề 01 · 172 phút" }).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Bắt đầu 172 phút của mình" }).click();
  await expect(page.getByLabel("Chọn ngữ liệu").locator("option")).toHaveCount(
    14,
  );
  await page.locator('input[name="fl1"]').first().check();
  await page.getByLabel("Chọn ngữ liệu").selectOption("13");
  await expect(page.locator('input[name="fl35"]')).toHaveCount(4);
  await page.reload();
  // The passage being worked on survives the reload: coming back to material 1
  // while the clock keeps running would cost the learner the place they were at.
  await expect(page.getByLabel("Chọn ngữ liệu")).toHaveValue("13");
  await expect(page.locator('input[name="fl35"]')).toHaveCount(4);
  await page.getByLabel("Chọn ngữ liệu").selectOption("0");
  await expect(page.locator('input[name="fl1"]').first()).toBeChecked();
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Nộp phần này & tiếp tục" }).click();
  await expect(page.getByLabel("Chọn ngữ liệu").locator("option")).toHaveCount(
    4,
  );
  await page.getByRole("button", { name: "Nộp phần này & tiếp tục" }).click();
  await page
    .getByLabel("Bài viết trong phòng thi")
    .fill("Dear Alex, This is my email response. Best wishes.");
  await page.getByLabel("Chọn bài viết").selectOption("1");
  await page
    .getByLabel("Bài viết trong phòng thi")
    .fill("This is my separate essay response about education.");
  await page.reload();
  // The task being written stays open across the reload, and both drafts keep
  // their own text.
  await expect(page.getByLabel("Chọn bài viết")).toHaveValue("1");
  await expect(page.getByLabel("Bài viết trong phòng thi")).toContainText(
    "separate essay",
  );
  await page.getByLabel("Chọn bài viết").selectOption("0");
  await expect(page.getByLabel("Bài viết trong phòng thi")).toContainText(
    "Dear Alex",
  );
  await page.getByRole("button", { name: "Nộp phần này & tiếp tục" }).click();
  await expect(page.getByLabel("Chọn phần Nói").locator("option")).toHaveCount(
    3,
  );
  await page
    .getByRole("button", { name: "Kết thúc buổi luyện", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Buổi luyện đã khép lại." }),
  ).toBeVisible();
  const firstListeningReview = page
    .getByText("Xem đáp án và giải thích", { exact: false })
    .first();
  await firstListeningReview.click();
  await expect(
    page.getByRole("heading", {
      name: "Bản chép lời để đối chiếu sau khi nộp",
    }),
  ).toBeVisible();
  const readingReview = page
    .locator("details")
    .filter({ hasText: "A little café, a bigger change" })
    .first();
  await readingReview.locator("> summary").click();
  await expect(
    readingReview.getByRole("heading", {
      name: "Bài đọc để đối chiếu sau khi nộp",
    }),
  ).toBeVisible();
  await expect(readingReview.locator(".passage")).toContainText(
    "When Linh opened her café",
  );
  const attempts = await page.evaluate(
    () => JSON.parse(localStorage.getItem("may-study-v1")!).attempts,
  );
  expect(
    attempts.filter((a: { skill: string }) => a.skill === "writing"),
  ).toHaveLength(2);
  // Only fl1 was answered, so only its section is filed. The Reading stage was
  // never touched and must not appear as 0/40 of study that never happened.
  expect(
    attempts.reduce((n: number, a: { total: number }) => n + a.total, 0),
  ).toBe(1);
  expect(
    attempts.filter((a: { skill: string }) => a.skill === "reading"),
  ).toHaveLength(0);
});

test("switching speaking parts saves the recording being stopped on unmount", async ({
  page,
}) => {
  const state = freshState();
  const time = Date.now();
  state.exam = {
    id: "record-recovery",
    mode: "full",
    startedAt: time,
    deadline: time + 720000,
    stage: 3,
    answers: {},
    writing: "",
    finished: false,
  };
  await page.goto("/");
  await page.evaluate(
    (s) => localStorage.setItem("may-study-v1", JSON.stringify(s)),
    state,
  );
  await page.goto("/exam");
  await page
    .getByRole("button", { name: "Bắt đầu ghi âm", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Dừng ghi âm", exact: true }),
  ).toBeVisible();
  await page.waitForTimeout(1500);
  await page.getByLabel("Chọn phần Nói").selectOption("1");
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("may-study-v1")!).attempts.length,
      ),
    )
    .toBe(1);
  await page.getByLabel("Chọn phần Nói").selectOption("0");
  await expect(
    page.getByRole("link", { name: "Tải bản ghi", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Tải bản ghi", exact: true }),
  ).toBeVisible();
  const attempts = await page.evaluate(
    () => JSON.parse(localStorage.getItem("may-study-v1")!).attempts,
  );
  expect(attempts).toHaveLength(1);
  expect(attempts[0].seconds).toBeGreaterThan(0);
  expect(attempts[0].recordingId).toBe("exam-record-recovery-speaking-social");
});

test("a short microphone test does not stay as the time filed for the Speaking part", async ({
  page,
}) => {
  const state = freshState();
  const time = Date.now();
  state.exam = {
    id: "mic-test",
    mode: "full",
    startedAt: time,
    deadline: time + 720000,
    stage: 3,
    answers: {},
    writing: "",
    finished: false,
  };
  await page.goto("/");
  await page.evaluate(
    (s) => localStorage.setItem("may-study-v1", JSON.stringify(s)),
    state,
  );
  await page.goto("/exam");
  const seconds = async () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("may-study-v1")!).attempts.map(
        (a: { seconds: number }) => a.seconds,
      ),
    );
  await page
    .getByRole("button", { name: "Bắt đầu ghi âm", exact: true })
    .click();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Dừng ghi âm", exact: true }).click();
  await expect.poll(seconds).toHaveLength(1);
  const test = (await seconds())[0];
  expect(test).toBeLessThanOrEqual(2);
  // The answer itself, recorded over the test.
  await page.getByRole("button", { name: "Ghi lại bản mới" }).click();
  await page.waitForTimeout(4500);
  await page.getByRole("button", { name: "Dừng ghi âm", exact: true }).click();
  await expect.poll(async () => (await seconds())[0]).toBeGreaterThanOrEqual(4);
  // Still one attempt for the part, not one per take.
  expect(await seconds()).toHaveLength(1);
});

test("finished full exam 02 splits Listening and Reading scores, filters missed items, and unlocks AI grading on Task 1", async ({
  page,
}) => {
  const stages = getExamStages("full2");
  const listenLesson = allLessons.find((l) => l.id === stages[0].lessonIds[0])!;
  const readLesson = allLessons.find((l) => l.id === stages[1].lessonIds[0])!;
  const task1Id = stages[2].lessonIds[0];
  const examId = "full2-review";

  let state = freshState();
  const listenAnswers = Object.fromEntries(
    listenLesson.questions.map((q) => [q.id, q.answer]),
  );
  const readAnswers = {
    [readLesson.questions[0].id]: readLesson.questions[0].answer,
    [readLesson.questions[1].id]: (readLesson.questions[1].answer + 1) % 4,
  };
  state = recordAttempt(state, {
    id: `exam:${examId}:${listenLesson.id}`,
    lessonId: listenLesson.id,
    skill: "listening",
    date: new Date().toISOString(),
    answers: listenAnswers,
    correct: listenLesson.questions.length,
    total: listenLesson.questions.length,
    seconds: 180,
  });
  state = recordAttempt(state, {
    id: `exam:${examId}:${readLesson.id}`,
    lessonId: readLesson.id,
    skill: "reading",
    date: new Date().toISOString(),
    answers: readAnswers,
    correct: 1,
    total: readLesson.questions.length,
    seconds: 600,
  });
  state = recordAttempt(state, {
    id: `exam:${examId}:${task1Id}`,
    lessonId: task1Id,
    skill: "writing",
    date: new Date().toISOString(),
    answers: {},
    correct: 0,
    total: 0,
    text: "Dear Coordinator, I am writing to share my suggestions for the upcoming community library event next month.",
    seconds: 900,
  });
  state.exam = {
    id: examId,
    mode: "full2",
    startedAt: Date.now() - 3600_000,
    deadline: Date.now(),
    stage: 3,
    answers: { ...listenAnswers, ...readAnswers },
    writing:
      "Dear Coordinator, I am writing to share my suggestions for the upcoming community library event next month.",
    finished: true,
  };

  await page.route("**/api/grade/status", (route) =>
    route.fulfill({ json: { available: true } }),
  );
  await page.goto("/offline");
  await page.evaluate(
    (s) => localStorage.setItem("may-study-v1", JSON.stringify(s)),
    state,
  );
  await page.goto("/exam");

  await expect(page.locator(".stat-card")).toHaveCount(3);
  await expect(page.locator(".stat-card").nth(0)).toContainText(
    `${listenLesson.questions.length}/${listenLesson.questions.length}`,
  );
  await expect(page.locator(".stat-card").nth(1)).toContainText(
    `1/${readLesson.questions.length}`,
  );

  // Exam 02 Task 1 now has approved requirements and renders the AI grade button.
  await expect(
    page.getByRole("heading", { name: "Chấm bài email bằng AI" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Chấm bài viết này" }),
  ).toBeVisible();

  // Fully correct listening section disappears when filtering missed items only.
  await expect(page.getByText(listenLesson.title)).toBeVisible();
  await page.getByRole("button", { name: /^Chỉ câu sai và bỏ trống/ }).click();
  await expect(page.getByText(listenLesson.title)).toHaveCount(0);

  const readDetails = page
    .locator("details")
    .filter({ hasText: readLesson.title })
    .first();
  await expect(readDetails.locator("> summary")).toContainText(
    `1/${readLesson.questions.length} đúng`,
  );
  await readDetails.locator("> summary").click();
  await expect(readDetails.locator("> fieldset")).toHaveCount(
    readLesson.questions.length - 1,
  );
});
