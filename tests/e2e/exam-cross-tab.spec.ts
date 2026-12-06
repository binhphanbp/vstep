import { expect, test, type Page } from "@playwright/test";
import {
  freshState,
  personalizeLegacyState,
  type ExamSession,
  type StudyState,
} from "../../src/lib/learning";
import { STATE_REV } from "../../src/lib/recovery";

const key = "may-study-v1";

async function openStaleExam(page: Page, exam: Partial<ExamSession>) {
  // Hold the rendered view while the other tab writes to shared storage.
  // The exam's update callback still reads the latest snapshot on every edit.
  await page.addInitScript((key) => {
    window.addEventListener(
      "storage",
      (event) => {
        if (event.key === key) event.stopImmediatePropagation();
      },
      true,
    );
  }, key);
  const other = await page.context().newPage();
  // Use a same-origin document without the app's autosaves for storage writes.
  await other.goto("/robots.txt");
  const state = freshState();
  state.rev = STATE_REV;
  const now = Date.now();
  state.exam = {
    id: "shown-exam",
    mode: "full",
    stage: 0,
    startedAt: now,
    deadline: now + 600_000,
    answers: {},
    writing: "",
    finished: false,
    ...exam,
  };
  await other.evaluate(
    ({ key, state }) => localStorage.setItem(key, JSON.stringify(state)),
    { key, state: personalizeLegacyState(state) },
  );
  await page.goto("/exam");
  return other;
}

function savedStudy(page: Page) {
  return page.evaluate((key) => localStorage.getItem(key)!, key);
}

function changeSavedExam(page: Page, change: Partial<ExamSession>) {
  return page.evaluate(
    ({ key, change }) => {
      const state = JSON.parse(localStorage.getItem(key)!) as StudyState;
      const next = JSON.stringify({
        ...state,
        exam: { ...state.exam, ...change },
        updatedAt: new Date(
          Math.max(Date.now(), Date.parse(state.updatedAt) + 1),
        ).toISOString(),
      });
      localStorage.setItem(key, next);
      return next;
    },
    { key, change },
  );
}

test("a stale exam summary cannot clear a new sitting started in another tab", async ({
  page,
}) => {
  const other = await openStaleExam(page, { stage: 3, finished: true });
  const prepare = page.getByRole("button", { name: "Chuẩn bị lượt mới" });
  await expect(prepare).toBeVisible();
  await other.goto("/exam");
  await other.getByRole("button", { name: "Chuẩn bị lượt mới" }).click();
  expect(JSON.parse(await savedStudy(other)).exam).toBeNull();
  await other.getByRole("checkbox").check();
  await other
    .getByRole("button", { name: /Bắt đầu \d+ phút của mình/ })
    .click();
  const before = await savedStudy(other);
  expect(JSON.parse(before).exam).toMatchObject({ finished: false, stage: 0 });

  await prepare.click();
  expect(await savedStudy(other)).toBe(before);
});

async function expectStaleChoiceIgnored(
  page: Page,
  change: Partial<ExamSession>,
  edit: (page: Page) => Promise<unknown>,
) {
  const other = await openStaleExam(page, {});
  await expect(page.locator('input[name="fl1"]').first()).toBeVisible();
  const before = await changeSavedExam(other, change);

  // Each edit starts with the old view. A rejected edit may refresh the page
  // to the new sitting before a second interaction can run.
  await edit(page);
  expect(await savedStudy(other)).toBe(before);
}

const chooseAnswer = (page: Page) =>
  page.locator('input[name="fl1"]').first().click();
const chooseMaterial = (page: Page) =>
  page.getByLabel("Chọn ngữ liệu").selectOption("1");

test("a stale answer cannot change another run", async ({ page }) => {
  await expectStaleChoiceIgnored(page, { id: "new-exam" }, chooseAnswer);
});

test("a stale material choice cannot change another run", async ({ page }) => {
  await expectStaleChoiceIgnored(page, { id: "new-exam" }, chooseMaterial);
});

test("a stale answer cannot change another stage", async ({ page }) => {
  await expectStaleChoiceIgnored(page, { stage: 1 }, chooseAnswer);
});

test("a stale material choice cannot change another stage", async ({
  page,
}) => {
  await expectStaleChoiceIgnored(page, { stage: 1 }, chooseMaterial);
});

test("stale answers cannot be saved past the current deadline", async ({
  page,
}) => {
  await expectStaleChoiceIgnored(page, { deadline: 0 }, chooseAnswer);
});

async function expectStaleWritingIgnored(
  page: Page,
  change: Partial<ExamSession>,
) {
  const other = await openStaleExam(page, {
    stage: 2,
    material: 1,
    writingTask2: "Original essay",
  });
  const writing = page.getByLabel("Bài viết trong phòng thi");
  await expect(writing).toHaveValue("Original essay");
  const before = await changeSavedExam(other, change);

  await writing.fill("Text from the old exam screen");
  expect(await savedStudy(other)).toBe(before);
}

test("stale writing cannot change another run", async ({ page }) => {
  await expectStaleWritingIgnored(page, { id: "new-exam" });
});

test("stale writing cannot change another stage", async ({ page }) => {
  await expectStaleWritingIgnored(page, { stage: 3 });
});

test("stale writing cannot be saved past the current deadline", async ({
  page,
}) => {
  await expectStaleWritingIgnored(page, { deadline: 0 });
});

async function expectStaleSpeakingIgnored(
  page: Page,
  change: Partial<ExamSession>,
) {
  const other = await openStaleExam(page, { stage: 3 });
  const spoken = page.getByRole("checkbox", {
    name: /Thiết bị này không ghi âm được/,
  });
  await expect(spoken).toBeVisible();
  const before = await changeSavedExam(other, change);

  await spoken.click();
  expect(await savedStudy(other)).toBe(before);
}

test("a stale speaking checkbox cannot change another run", async ({
  page,
}) => {
  await expectStaleSpeakingIgnored(page, { id: "new-exam" });
});

test("a stale speaking checkbox cannot change another stage", async ({
  page,
}) => {
  await expectStaleSpeakingIgnored(page, { stage: 2 });
});
