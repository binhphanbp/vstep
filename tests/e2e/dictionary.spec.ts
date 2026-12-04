import AxeBuilder from "@axe-core/playwright";
import { test, expect, type Page } from "@playwright/test";
import { freshState } from "../../src/lib/learning";

async function selectWordIn(page: Page, selector: string, target: string) {
  await page.evaluate(
    ({ sel, word }) => {
      const container = document.querySelector(sel);
      if (!container) throw new Error(`Container not found: ${sel}`);
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const text = node.textContent ?? "";
        const idx = text.toLowerCase().indexOf(word.toLowerCase());
        if (idx >= 0) {
          const range = document.createRange();
          range.setStart(node, idx);
          range.setEnd(node, idx + word.length);
          const selection = window.getSelection()!;
          selection.removeAllRanges();
          selection.addRange(range);
          (node.parentElement ?? container).dispatchEvent(
            new MouseEvent("mouseup", { bubbles: true }),
          );
          return;
        }
      }
      throw new Error(`Word "${word}" not found inside ${sel}`);
    },
    { sel: selector, word: target },
  );
}

test("highlighting an inflected word in a passage shows its lemma, speaks it, edits meaning, and plants it into the vocabulary garden", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const spoken: string[] = [];
    (window as unknown as { __spokenWords: string[] }).__spokenWords = spoken;
    const synth = {
      speaking: false,
      paused: false,
      pending: false,
      onvoiceschanged: null,
      getVoices: () => [
        {
          name: "Mock UK English",
          lang: "en-GB",
          default: true,
          localService: true,
          voiceURI: "mock-en-gb",
        } as SpeechSynthesisVoice,
      ],
      cancel: () => {},
      pause: () => {},
      resume: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
      speak: (utterance: SpeechSynthesisUtterance) => {
        spoken.push(utterance.text);
        setTimeout(
          () => utterance.onend?.(new Event("end") as SpeechSynthesisEvent),
          10,
        );
      },
    };
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: synth,
    });
  });

  await page.setViewportSize({ width: 1280, height: 570 });
  await page.goto("/practice/reading-cafe");
  await expect(page.locator(".passage")).toContainText("customers");

  await selectWordIn(page, ".passage", "customers");

  const popover = page.getByRole("dialog", { name: "Tra từ customer" });
  await expect(popover).toBeVisible();
  await expect(popover).toBeInViewport({ ratio: 1 });
  await expect(popover).toContainText("Dạng gốc của “customers”");
  await expect(popover.locator(".dict-ipa")).toBeVisible();

  const axe = await new AxeBuilder({ page })
    .include(".dict-popover")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(axe.violations).toEqual([]);

  await popover.getByRole("button", { name: "Nghe phát âm customer" }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { __spokenWords: string[] }).__spokenWords,
      ),
    )
    .toEqual(["customer"]);

  await popover.getByRole("button", { name: "Sửa nghĩa" }).click();
  await popover
    .getByLabel("Nghĩa tiếng Việt muốn lưu")
    .fill("khách hàng ghé quán");
  await popover.getByRole("button", { name: "Lưu vào Vườn từ" }).click();
  await expect(popover).toContainText("Đã lưu vào Vườn từ");

  await page.keyboard.press("Escape");
  await expect(popover).toHaveCount(0);

  await page.goto("/vocabulary");
  await expect(page.locator(".page-heading .pill")).toContainText("1 tự thêm");
  await page.getByRole("button", { name: "Tất cả từ vựng" }).click();
  await page.getByLabel("Tìm từ vựng").fill("customer");
  const row = page.locator(".vocab-list-item").first();
  await expect(row).toContainText("customer");
  await expect(row).toContainText("Tự thêm");
  await expect(row).toContainText("khách hàng ghé quán · Cuộc sống Sài Gòn");
  await expect(row).toContainText(
    "When Linh opened her café in Ho Chi Minh City, she expected most customers to buy a drink and leave.",
  );

  await row.getByRole("button", { name: "Sửa nghĩa" }).click();
  await row.getByLabel("Nghĩa mới cho customer").fill("thực khách của quán");
  await row.getByRole("button", { name: "Lưu" }).click();
  await expect(row).toContainText("thực khách của quán");

  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Bỏ khỏi vườn" }).click();
  await expect(page.locator(".vocab-list-item")).toHaveCount(0);
});

test("highlighting a word already in the open vocabulary deck reports it without duplicating", async ({
  page,
}) => {
  await page.goto("/practice/reading-cafe");
  await expect(page.locator(".passage")).toContainText("students");
  // Add a custom word first, then re-highlight it to verify duplicate protection.
  await selectWordIn(page, ".passage", "students");
  const popover = page.locator(".dict-popover");
  await expect(popover).toBeVisible();
  await popover.getByRole("button", { name: "Lưu vào Vườn từ" }).click();
  await expect(popover).toContainText("Đã lưu vào Vườn từ");
  await page.keyboard.press("Escape");

  // Re-highlighting the same saved word shows its saved badge instead of adding another copy.
  await selectWordIn(page, ".passage", "students");
  await expect(page.locator(".dict-popover")).toContainText(
    "Đã lưu vào Vườn từ",
  );

  // Scrolling the inner reading panel dismisses the floating popover cleanly.
  await page.locator(".reading-panel").evaluate((el) => {
    el.scrollTop = 120;
    el.dispatchEvent(new Event("scroll"));
  });
  await expect(page.locator(".dict-popover")).toHaveCount(0);

  // Decorative English badges and links never trigger dictionary popups.
  await selectWordIn(page, ".panel-label", "PASSAGE");
  await page.waitForTimeout(50);
  await expect(page.locator(".dict-popover")).toHaveCount(0);

  // Highlighting a word when Tô câu mode is active yields to sentence highlighting.
  await page.getByRole("button", { name: "Tô câu" }).click();
  await selectWordIn(page, ".passage", "customers");
  await expect(page.locator(".dict-popover")).toHaveCount(0);
});

test("timed exam rooms lock out dictionary lookup until the sitting is submitted", async ({
  page,
}) => {
  // 1. Simulated Exam Room (/papers/132 in exam mode) blocks lookup while running.
  await page.goto("/papers/132");
  await page.getByRole("radio", { name: /Chỉ Đọc/ }).check();
  await page.getByRole("checkbox", { name: /đủ 60 phút/ }).check();
  await page.getByRole("button", { name: "Chấp nhận và bắt đầu thi" }).click();
  await expect(page.locator(".exam-where")).toContainText("Luyện riêng · Đọc");

  await selectWordIn(page, ".exam-passage .paper-text", "predators");
  await page.waitForTimeout(80);
  await expect(page.locator(".dict-popover")).toHaveCount(0);

  // Submitting unlocks dictionary lookup on the review screen.
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Nộp bài" }).click();
  await expect(
    page.getByText("ĐỀ 132 · ĐÃ HOÀN THÀNH · CHỈ ĐỌC"),
  ).toBeVisible();

  await page.locator(".paper-review details summary").first().click();
  await selectWordIn(page, ".paper-review .paper-text", "predators");
  const reviewPopover = page.getByRole("dialog", { name: "Tra từ predator" });
  await expect(reviewPopover).toBeVisible();
  await expect(reviewPopover).toContainText("động vật săn mồi");
  await page.keyboard.press("Escape");

  // 2. Active timed /exam also blocks lookup while running.
  const activeExamState = freshState();
  activeExamState.exam = {
    id: "lock-check",
    mode: "mini",
    startedAt: Date.now(),
    deadline: Date.now() + 600_000,
    stage: 1,
    answers: {},
    writing: "",
    finished: false,
  };
  await page.goto("/offline");
  await page.evaluate(
    (s) => localStorage.setItem("may-study-v1", JSON.stringify(s)),
    activeExamState,
  );
  await page.goto("/exam");
  await expect(page.locator(".passage")).toBeVisible();
  await selectWordIn(page, ".passage", "visitors");
  await page.waitForTimeout(80);
  await expect(page.locator(".dict-popover")).toHaveCount(0);
});
