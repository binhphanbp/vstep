import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { freshState } from "../../src/lib/learning";

async function openIpa(page: Page, path = "/ipa") {
  const state = freshState();
  state.profile.onboarded = true;
  await page.addInitScript((initial) => {
    if (!localStorage.getItem("may-study-v1")) {
      localStorage.setItem("may-study-v1", JSON.stringify(initial));
    }
  }, state);
  await page.goto(path);
  await expect(page.locator("main h1")).toContainText("Bảng IPA");
}

test("44 IPA tiles, mouth cross-section states, tricky filter, and counterpart jump work cleanly", async ({
  page,
}) => {
  await openIpa(page);

  await expect(page.locator(".ipa-tile")).toHaveCount(44);
  await expect(page.locator(".ipa-mouth-svg")).toBeVisible();

  // Default selected sound is /θ/ (thin): voiceless, velum raised
  await expect(page.locator(".ipa-detail-col")).toContainText("/θ/");
  await expect(page.locator(".ipa-mouth-badges")).toContainText(
    "Ngạc mềm nâng · Mũi đóng",
  );
  await expect(page.locator(".ipa-mouth-badges")).toContainText(
    "Dây thanh: ĐỨNG YÊN",
  );

  // Switch to nasal /ŋ/ (sing): velum lowers & vocal cords vibrate
  await page.getByRole("button", { name: /Âm \/ŋ\// }).click();
  await expect(page.locator(".ipa-detail-col")).toContainText("/ŋ/");
  await expect(page.locator(".ipa-mouth-badges")).toContainText(
    "Ngạc mềm hạ · Hơi lên mũi",
  );
  await expect(page.locator(".ipa-mouth-badges")).toContainText(
    "Dây thanh: RUNG",
  );

  // Switch to aspirated /p/ (pea) then use 1-click counterpart jump to /b/
  await page.getByRole("button", { name: /Âm \/p\// }).click();
  await expect(page.locator(".ipa-mouth-svg")).toContainText("Bay khi bật hơi");
  await page.getByRole("button", { name: /So với \/b\// }).click();
  await expect(page.locator(".ipa-detail-col")).toContainText("/b/");
  await expect(page.locator(".ipa-mouth-badges")).toContainText(
    "Dây thanh: RUNG",
  );

  // Filter down to the 16 high-impact Vietnamese-learner sounds
  await page.getByRole("button", { name: /16 âm người Việt hay sai/ }).click();
  await expect(page.locator(".ipa-tile")).toHaveCount(16);
  await page.getByRole("button", { name: "Đủ 44 âm" }).click();
  await expect(page.locator(".ipa-tile")).toHaveCount(44);
});

test("minimal pairs studio supports listening quiz and jumping back to a sound mouth model", async ({
  page,
}) => {
  await openIpa(page);

  await page.getByRole("tab", { name: /Cặp âm dễ nhầm/ }).click();
  await expect(page.locator(".ipa-pair-row")).toHaveCount(4);

  // Switch to /θ/ vs /s/ pair and complete a listening discrimination item
  await page.getByRole("button", { name: "/θ/ lưỡi giữa răng vs /s/" }).click();
  await expect(page.locator(".ipa-pair-row").first()).toContainText("think");

  await page.getByRole("button", { name: "Bắt đầu nghe thử cặp này" }).click();
  const options = page.locator(".ipa-quiz-option");
  await expect(options).toHaveCount(2);
  await options.first().click();
  await expect(page.locator(".ipa-quiz-feedback")).toBeVisible();
  await expect(page.locator(".ipa-quiz-card")).toContainText("Đúng");

  // Jump straight to the /θ/ mouth model on Tab 1
  await page.getByRole("button", { name: "Khẩu hình /θ/" }).click();
  await expect(
    page.getByRole("tab", { name: "Bảng 44 âm IPA" }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".ipa-detail-col")).toContainText("/θ/");
});

test("sentence IPA transcriber resolves words via Mây dictionary and jumps to mouth diagrams", async ({
  page,
}) => {
  await openIpa(page);

  await page.getByRole("tab", { name: "Tra phiên âm câu nói" }).click();
  await expect(page.locator(".ipa-token-card").first()).toBeVisible();

  await page.locator("#ipa-sentence-input").fill("I think sheep work well");
  await page.getByRole("button", { name: "Phân tích phiên âm IPA" }).click();

  await expect(page.locator(".ipa-token-card")).toHaveCount(5);
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "think" }),
  ).toContainText("θ");

  // Click the /θ/ phoneme chip inside "think" to inspect its mouth model
  await page
    .locator(".ipa-token-card")
    .filter({ hasText: "think" })
    .getByRole("button", { name: "θ" })
    .click();
  await expect(
    page.getByRole("tab", { name: "Bảng 44 âm IPA" }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".ipa-detail-col")).toContainText("/θ/");
});

test("all three /ipa tabs pass WCAG 2.2 AA accessibility and stay overflow-free on mobile", async ({
  page,
}) => {
  await openIpa(page);

  for (const tabName of [
    "Bảng 44 âm IPA",
    "Cặp âm dễ nhầm (12)",
    "Tra phiên âm câu nói",
  ]) {
    await page.getByRole("tab", { name: tabName }).click();
    if (tabName === "Tra phiên âm câu nói") {
      await expect(page.locator(".ipa-token-card").first()).toBeVisible();
    }
    const axe = await new AxeBuilder({ page })
      .withTags([
        "wcag2a",
        "wcag2aa",
        "wcag21a",
        "wcag21aa",
        "wcag22aa",
        "best-practice",
      ])
      .analyze();
    expect(
      axe.violations.map((v) => ({ id: v.id, nodes: v.nodes.length })),
      tabName,
    ).toEqual([]);
  }

  // Mobile 390×844 layout check & contextual Guided Tour on /ipa
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("tab", { name: "Bảng 44 âm IPA" }).click();
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Xem hướng dẫn trang này" }).click();
  await expect(page.locator(".tour-card")).toBeVisible();
  await expect(page.locator(".tour-card")).toContainText("44 âm");
});

test("mastered progress persists across reload, phase scrubbing works, and sentence transcriber inflects -s/-ed accurately", async ({
  page,
}) => {
  await openIpa(page);

  // Scrub animation manually via clickable phase pills
  await page.getByRole("button", { name: "Pha 1 · Chuẩn bị" }).click();
  await expect(page.locator(".ipa-phase-caption")).toContainText("Pha 1/3:");
  await page.getByRole("button", { name: "Pha 3 · Nhả hơi" }).click();
  await expect(page.locator(".ipa-phase-caption")).toContainText("Pha 3/3:");

  // Mark /θ/ as mastered, confirm persistence across reload and "Chưa vững" filter
  await page.getByRole("button", { name: "Đánh dấu đã vững" }).click();
  await expect(
    page.getByRole("button", { name: "Đã vững âm này" }),
  ).toBeVisible();
  await expect(page.locator(".ipa-heading-meta")).toContainText(
    "Đã vững 1/44 âm",
  );

  await page.reload();
  await expect(page.locator(".ipa-heading-meta")).toContainText(
    "Đã vững 1/44 âm",
  );
  await page.getByRole("button", { name: "Chưa vững (43)" }).click();
  await expect(page.locator(".ipa-tile")).toHaveCount(43);
  await page.getByRole("button", { name: "Đủ 44 âm" }).click();

  // Keyboard ArrowRight steps to next sound (/ð/)
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".ipa-detail-col")).toContainText("/ð/");

  // Sentence IPA transcriber: common irregulars, -s/-ed ending pills, punctuation skipping, full IPA strip
  await page.getByRole("tab", { name: "Tra phiên âm câu nói" }).click();
  await page
    .locator("#ipa-sentence-input")
    .fill("I am reading books and worked with those friends — nice!");
  await page.getByRole("button", { name: "Phân tích phiên âm IPA" }).click();

  // Punctuation "—" is skipped -> 10 real word cards
  await expect(page.locator(".ipa-token-card")).toHaveCount(10);
  await expect(page.locator(".ipa-sentence-code")).toContainText("æm");
  await expect(page.locator(".ipa-sentence-code")).toContainText("ˈriːdɪŋ");
  await expect(page.locator(".ipa-sentence-code")).toContainText("ðəʊz");
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "books" }),
  ).toContainText("Đuôi -s đọc /s/");
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "worked" }),
  ).toContainText("Đuôi -ed đọc /t/");
  await expect(page.locator(".ipa-tricky-summary")).toBeVisible();
});
