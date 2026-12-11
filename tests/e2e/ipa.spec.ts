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

  // Default selected sound is /θ/ (thin): voiceless, oral airflow, wrong-vs-right contrast & hands-free echo drill
  await expect(page.locator(".ipa-detail-col")).toContainText("/θ/");
  await expect(page.locator(".ipa-mouth-badges")).toContainText("Hơi ra miệng");
  await expect(page.locator(".ipa-mouth-badges")).toContainText(
    "Cổ họng: KHÔNG RUNG",
  );
  await expect(
    page.getByRole("button", { name: /Nghe sai → chuẩn/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Nghe sai → chuẩn/ }).click();
  await expect(page.locator(".ipa-contrast-tip")).toContainText("sin");
  await expect(page.locator(".ipa-step-rhythm")).toBeVisible();
  await page.getByRole("button", { name: "Đọc nhại 4 từ" }).click();
  await expect(page.locator(".ipa-echo-cue")).toBeVisible();
  await page.getByRole("button", { name: "Dừng đọc nhại" }).click();
  await expect(page.locator(".ipa-echo-cue")).toHaveCount(0);

  // Calm Focus Mode hides the 44-tile chart and restores cleanly
  await page.getByRole("button", { name: "Tập trung 1 âm" }).click();
  await expect(page.locator(".ipa-chart-col")).toHaveCount(0);
  await page.getByRole("button", { name: "Hiện lại bảng 44 âm" }).click();
  await expect(page.locator(".ipa-tile")).toHaveCount(44);

  // Switch to nasal /ŋ/ (sing): nasal airflow & vibrating throat
  await page.getByRole("button", { name: /Âm \/ŋ\// }).click();
  await expect(page.locator(".ipa-detail-col")).toContainText("/ŋ/");
  await expect(page.locator(".ipa-mouth-badges")).toContainText("Hơi lên mũi");
  await expect(page.locator(".ipa-mouth-badges")).toContainText(
    "Cổ họng: RUNG",
  );

  // Switch to aspirated /p/ (pea) then use 1-click counterpart jump to /b/
  await page.getByRole("button", { name: /Âm \/p\// }).click();
  await expect(page.locator(".ipa-mouth-svg")).toContainText("Bay khi bật hơi");
  await page.getByRole("button", { name: /So với \/b\// }).click();
  await expect(page.locator(".ipa-detail-col")).toContainText("/b/");
  await expect(page.locator(".ipa-mouth-badges")).toContainText(
    "Cổ họng: RUNG",
  );

  // Filter down to the 16 high-impact Vietnamese-learner sounds
  await page.getByRole("button", { name: /16 âm người Việt hay sai/ }).click();
  await expect(page.locator(".ipa-tile")).toHaveCount(16);
  await page.getByRole("button", { name: "Đủ 44 âm" }).click();
  await expect(page.locator(".ipa-tile")).toHaveCount(44);

  // Beginner 5-stage roadmap, stage filter, 3-sound daily warm-up, plain-Vietnamese coach & collapsible details
  await expect(page.locator(".ipa-stage-pill")).toHaveCount(5);
  await expect(page.locator(".ipa-vi-bridge")).toContainText(
    "Nghe gần giống gì?",
  );
  await expect(page.locator(".ipa-hand-check")).toContainText(
    "Tự kiểm tra 3 giây",
  );
  await expect(page.locator(".ipa-shadow-card")).toContainText(
    "Ghép vào câu VSTEP ngắn",
  );

  await page.locator(".ipa-stage-pill").first().click();
  await expect(page.locator(".ipa-tile")).toHaveCount(4);
  await expect(page.locator(".ipa-stage-active-bar")).toContainText("Chặng 1");
  await page.getByRole("button", { name: "Hiện lại đủ 44 âm" }).click();
  await expect(page.locator(".ipa-tile")).toHaveCount(44);

  // 60-second zero-pressure ear diagnostic -> personalized priority sprint
  await page.getByRole("button", { name: "Kiểm tra 1 phút" }).click();
  await expect(page.locator(".ipa-diag-banner")).toContainText("Câu 1/5");
  for (let i = 0; i < 5; i++) {
    await page.locator(".ipa-diag-choice").first().click();
    await page
      .getByRole("button", {
        name: i === 4 ? "Xem kết quả ưu tiên" : "Câu tiếp theo",
      })
      .click();
  }
  await expect(page.locator(".ipa-diag-summary")).toBeVisible();
  await page.getByRole("button", { name: /Luyện ngay .* âm ưu tiên/ }).click();
  await expect(page.locator(".ipa-warmup-banner")).toBeVisible();
  await page.getByRole("button", { name: "Thoát lượt" }).click();
  // Diagnostic weak sounds persist across reload as the personal priority bar
  await expect(page.locator(".ipa-focus-memory-bar")).toBeVisible();
  await page.reload();
  await expect(page.locator(".ipa-focus-memory-bar")).toBeVisible();

  await page.getByRole("button", { name: /Luyện nhanh 3 âm hôm nay/ }).click();
  await expect(page.locator(".ipa-warmup-chip")).toHaveCount(3);
  await page.getByRole("button", { name: /Qua âm tiếp theo/ }).click();
  await page.getByRole("button", { name: /Qua âm tiếp theo/ }).click();
  await page.getByRole("button", { name: /Hoàn thành lượt 3 âm/ }).click();
  await expect(page.locator(".ipa-warmup-banner")).toContainText("Tuyệt vời!");
  // Rotating into another 3-sound sprint picks fresh unpracticed sounds (/tʃ/, /iː/, /ɪ/)
  await page.getByRole("button", { name: "Luyện thêm 3 âm nữa" }).click();
  await expect(page.locator(".ipa-warmup-chip").first()).toContainText("/tʃ/");
  await page.getByRole("button", { name: "Thoát lượt" }).click();
  await expect(page.locator(".ipa-warmup-banner")).toHaveCount(0);

  await page.locator(".ipa-more-summary").click();
  await expect(page.locator(".ipa-more-details")).toHaveAttribute("open", "");
  await expect(page.locator(".ipa-more-body")).toContainText(
    "Cách đặt miệng chuẩn",
  );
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
  // Complete 5 questions to verify encouraging 5-question round milestone
  for (let q = 1; q < 5; q++) {
    await page.getByRole("button", { name: "Câu tiếp theo" }).click();
    await options.first().click();
  }
  await expect(page.locator(".ipa-quiz-milestone")).toContainText(
    "Hoàn thành lượt 5 câu",
  );

  // 60-second VSTEP -s/-es & -ed mastery kit + 30-second 5-word reflex quiz on Tab 2
  await expect(page.locator(".ipa-endings-card")).toContainText(
    "Đuôi -s / -es",
  );
  await page.getByRole("button", { name: "Đuôi -ed" }).click();
  await expect(page.locator(".ipa-endings-card")).toContainText("worked");
  await page.getByRole("button", { name: "Thử phản xạ 5 từ" }).click();
  await expect(page.locator(".ipa-ending-quiz")).toContainText("Từ 1/5");
  for (let i = 0; i < 5; i++) {
    await page.locator(".ipa-ending-choice").first().click();
    await page
      .getByRole("button", { name: i === 4 ? "Xem kết quả" : "Từ tiếp theo" })
      .click();
  }
  await expect(page.locator(".ipa-ending-quiz")).toContainText(
    "Xong lượt phản xạ 5 từ",
  );
  await page.getByRole("button", { name: "Đóng bài phản xạ" }).click();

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

  // Click the /θ/ phoneme chip inside "think" to inspect its mouth model, then return cleanly to Tab 3
  await page
    .locator(".ipa-token-card")
    .filter({ hasText: "think" })
    .getByRole("button", { name: "θ" })
    .click();
  await expect(
    page.getByRole("tab", { name: "Bảng 44 âm IPA" }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".ipa-detail-col")).toContainText("/θ/");
  await page
    .getByRole("button", { name: "Quay lại câu đang luyện ở Tab 3" })
    .click();
  await expect(
    page.getByRole("tab", { name: "Tra phiên âm câu nói" }),
  ).toHaveAttribute("aria-selected", "true");

  // Launch a custom 3-sound guided sprint directly from this sentence's tricky sounds
  await page
    .getByRole("button", { name: /Luyện nhanh .* âm khó trong câu này/ })
    .click();
  await expect(page.locator(".ipa-warmup-checklist")).toBeVisible();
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
  // Provide deterministic browser SpeechRecognition mock to verify Tab 1, Tab 2 & Tab 3 coaching
  await page.addInitScript(() => {
    const tab1Queue = [
      ["sin"],
      ["sin"],
      ["thin"],
      ["I think this Thursday is healthy"],
    ];
    const tab2Queue = [["ship"], ["sheep"]];
    const tab3Queue = [
      ["I am reading books and worked with those friends nice"],
      ["She give note games and take 2 buses at 7 30"],
    ];
    class MockSpeechRecognition {
      lang = "en-GB";
      interimResults = false;
      maxAlternatives = 5;
      continuous = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        const next = document.querySelector("#ipa-panel-transcribe")
          ? (tab3Queue.shift() ?? [
              "I am reading books and worked with those friends nice",
            ])
          : document.querySelector("#ipa-panel-pairs")
            ? (tab2Queue.shift() ?? ["sheep"])
            : (tab1Queue.shift() ?? ["thin"]);
        window.setTimeout(() => {
          const resultList = next.map((transcript) => ({ transcript }));
          this.onresult?.({
            results: Object.assign(
              [Object.assign(resultList, { length: resultList.length })],
              {
                length: 1,
              },
            ),
          });
          this.onend?.();
        }, 10);
      }
      stop() {
        this.onend?.();
      }
      abort() {}
    }
    (window as unknown as Record<string, unknown>).SpeechRecognition =
      MockSpeechRecognition;
  });

  await openIpa(page);

  // Real-time voice checker: Vietnamese confusion trap ("sin" for /θ/) -> kind tongue fix,
  // 2nd miss triggers anti-frustration rescue, then "thin" -> praise
  const voiceBtn = page.getByRole("button", {
    name: /Nói thử “thin” để Mây nghe/,
  });
  await expect(voiceBtn).toBeVisible();
  await voiceBtn.click();
  await expect(page.locator(".ipa-voice-feedback.is-trap")).toContainText(
    "Gần được rồi!",
  );
  await expect(
    page.locator(".ipa-voice-feedback.is-trap .ipa-fb-tag"),
  ).toBeVisible();
  await expect(
    page.locator(".ipa-voice-feedback.is-trap .ipa-fb-diff"),
  ).toContainText("sin");
  await expect(page.locator(".ipa-voice-feedback.is-trap")).toContainText(
    "Làm tốt:",
  );
  await expect(page.locator(".ipa-voice-feedback.is-trap")).toContainText(
    "Chỉnh nhẹ:",
  );
  await voiceBtn.click();
  await expect(page.locator(".ipa-rescue-box")).toBeVisible();
  await voiceBtn.click();
  await expect(page.locator(".ipa-voice-feedback.is-matched")).toContainText(
    "Chuẩn rồi!",
  );
  // Session coach summary card appears automatically after >= 2 practice attempts
  await expect(page.locator(".ipa-session-report")).toBeVisible();
  await expect(page.locator(".ipa-session-report")).toContainText(
    "Nhận xét phiên luyện của Gùa",
  );
  await expect(page.locator(".ipa-session-strengths")).toContainText("thin");
  // WCAG 2.2 AA check while structured feedback card + session coach report are BOTH live
  const feedbackAxe = await new AxeBuilder({ page })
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
    feedbackAxe.violations.map((v) => ({ id: v.id, nodes: v.nodes.length })),
  ).toEqual([]);
  // Session report reset clears the card cleanly
  await page
    .getByRole("button", { name: "Làm mới nhận xét phiên luyện" })
    .click();
  await expect(page.locator(".ipa-session-report")).toHaveCount(0);

  // Sentence shadowing voice check
  await page.getByRole("button", { name: "Nói theo câu này" }).click();
  await expect(
    page.locator(".ipa-shadow-card .ipa-voice-feedback.is-matched"),
  ).toContainText("Rất mượt rồi");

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

  // Tab 2 live speak-test: twin trap ("ship" for "sheep") -> mouth fix, then "sheep" -> praise
  await page.getByRole("tab", { name: /Cặp âm dễ nhầm/ }).click();
  const speakSheepBtn = page.getByRole("button", { name: "Nói thử “sheep”" });
  await speakSheepBtn.click();
  await expect(
    page.locator(".ipa-pair-speak-box .ipa-voice-feedback.is-trap"),
  ).toContainText("ship");
  await speakSheepBtn.click();
  await expect(
    page.locator(".ipa-pair-speak-box .ipa-voice-feedback.is-matched"),
  ).toContainText("Chuẩn rồi!");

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

  // Live Tab 3 custom-sentence speak-check highlights heard words
  await page
    .getByRole("button", { name: "Nói thử cả câu để Mây nghe" })
    .click();
  await expect(page.locator(".ipa-sentence-review")).toContainText("10/10 từ");
  await expect(page.locator(".ipa-token-card.is-heard")).toHaveCount(10);

  // Regression guards: gives/notes/games/buses/7:30/2 resolve to accurate RP IPA & clean meanings
  await page
    .locator("#ipa-sentence-input")
    .fill("She gives notes, games, and takes 2 buses at 7:30");
  await page.getByRole("button", { name: "Phân tích phiên âm IPA" }).click();
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "gives" }),
  ).toContainText("/ɡɪvz/");
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "notes" }),
  ).toContainText("/nəʊts/");
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "games" }),
  ).toContainText("/ɡeɪmz/");
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "takes" }),
  ).toContainText("lấy, đi (xe)");
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "buses" }),
  ).toContainText("Đuôi -s/-es đọc /ɪz/");
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "7:30" }),
  ).toContainText("/ˈsevn ˈθɜːti/");
  // Dropped -s ending detection in Tab 3 sentence review ("gives/notes/takes" spoken without -s)
  await page
    .getByRole("button", { name: "Nói thử cả câu để Mây nghe" })
    .click();
  await expect(page.locator(".ipa-sentence-review .ipa-fb-tag")).toContainText(
    "Rớt âm cuối",
  );
  await expect(
    page.locator(".ipa-sentence-review .ipa-fb-checklist"),
  ).toContainText("gives");
  const tab3FeedbackAxe = await new AxeBuilder({ page })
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
    tab3FeedbackAxe.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.length,
    })),
  ).toEqual([]);
  await expect(
    page.getByRole("button", { name: "Đọc tách từng từ" }),
  ).toBeVisible();
  // Multi-syllable stress cue check ("Visiting another city enjoy")
  await page
    .locator("#ipa-sentence-input")
    .fill("Visiting another city to enjoy");
  await page.getByRole("button", { name: "Phân tích phiên âm IPA" }).click();
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "Visiting" }),
  ).toContainText("Nhấn âm 1");
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "another" }),
  ).toContainText("Nhấn âm 2");
  await expect(
    page.locator(".ipa-token-card").filter({ hasText: "enjoy" }),
  ).toContainText("Nhấn âm 2");

  // 20 classic VSTEP mispronounced words (silent letters / swallowed syllables / stress traps)
  await expect(page.locator(".ipa-traps-card")).toBeVisible();
  await page.getByRole("button", { name: "Nuốt âm tiết (7)" }).click();
  await expect(page.locator(".ipa-trap-item")).toHaveCount(7);
  await expect(
    page.locator(".ipa-trap-item").filter({ hasText: "comfortable" }),
  ).toContainText("/ˈkʌmftəbl/");
  await page
    .locator(".ipa-trap-item")
    .filter({ hasText: "comfortable" })
    .getByRole("button", { name: "Đánh dấu nhớ" })
    .click();
  await expect(page.locator(".ipa-traps-card")).toContainText(
    "Đã luyện 1/20 từ",
  );
});
