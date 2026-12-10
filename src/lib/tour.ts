export const TOUR_STORAGE_KEY = "may-tour-v1";
export const TOUR_OPEN_EVENT = "may:open-tour";

export type TourId =
  | "home"
  | "lesson"
  | "practice-lib"
  | "papers"
  | "vocabulary"
  | "ipa"
  | "workspace";

export type TourPlacement = "bottom" | "top" | "right" | "left" | "center";
export type MascotPose = "wave" | "listen" | "sprout" | "sparkle";

export type TourStep = {
  id: string;
  /** Ordered selectors; the first visible match in the current viewport/DOM wins. */
  selectors: string[];
  preferred?: Exclude<TourPlacement, "center">;
  pose: MascotPose;
  title: string;
  body: string;
};

export type TourDefinition = {
  id: TourId;
  label: string;
  steps: TourStep[];
};

export type BoxRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

export type CaretSide = "top" | "bottom" | "left" | "right" | "none";

export type ComputedTourLayout = {
  spotlight: BoxRect | null;
  cardTop: number;
  cardLeft: number;
  cardWidth: number;
  placement: TourPlacement;
  caretSide: CaretSide;
  caretOffset: number;
};

export const TOURS: Record<TourId, TourDefinition> = {
  home: {
    id: "home",
    label: "Làm quen góc học của Gùa",
    steps: [
      {
        id: "home-welcome",
        selectors: [".welcome-card"],
        preferred: "bottom",
        pose: "wave",
        title: "Góc học dành riêng cho Gùa",
        body: "Mỗi lần mở Mây, Gùa chỉ cần bấm “Bắt đầu buổi học” ngay trên thẻ này để vào bài đầu tiên trong ngày — không phải tự lo hôm nay nên học bài nào.",
      },
      {
        id: "home-mood",
        selectors: [".mood-bar"],
        preferred: "bottom",
        pose: "sparkle",
        title: "Hôm nay Gùa thấy thế nào?",
        body: "Ngày nào hơi mệt, Gùa cứ chọn “☁️ Hơi mệt” nhé. Mây sẽ tự rút gọn thành buổi học nhẹ 10 phút để Gùa giữ nhịp mà không bị quá sức.",
      },
      {
        id: "home-plan",
        selectors: [".plan-list", ".quick-session"],
        preferred: "top",
        pose: "sprout",
        title: "Kế hoạch nhỏ mỗi ngày",
        body: "Mây chọn sẵn 2–3 hoạt động vừa quỹ thời gian của Gùa, ưu tiên kỹ năng còn mỏng hoặc dạng câu hay nhầm kèm nhãn giải thích rõ lý do.",
      },
      {
        id: "home-progress",
        selectors: [".daily-progress", ".skills-grid"],
        preferred: "left",
        pose: "sparkle",
        title: "Nhịp học & độ chính xác thật",
        body: "Vòng tròn ghi lại số phút học hôm nay, còn 4 thẻ kỹ năng tách riêng độ chính xác lần đầu để Gùa nhìn thấy đúng năng lực thật của mình.",
      },
      {
        id: "home-nav",
        selectors: [".sidebar nav", ".mobile-menu"],
        preferred: "right",
        pose: "listen",
        title: "Kho đề, Vườn từ & Sổ ghi chú",
        body: "Thanh điều hướng mở ra 42 bài luyện ngắn, 5 đề thi đủ 4 phần có audio thật, Vườn từ vựng, Sổ tay lỗi sai và Sổ ghi chú riêng của Gùa.",
      },
      {
        id: "home-lookup",
        selectors: [".vocab-teaser", ".skills-grid"],
        preferred: "left",
        pose: "sprout",
        title: "Mẹo nhỏ: Bôi đen để tra từ ngay",
        body: "Trong bất kỳ bài đọc hay màn chữa đề nào, Gùa chỉ cần nhấp đúp hoặc bôi đen từ tiếng Anh là hiện ngay nghĩa, phát âm và nút gieo vào Vườn từ!",
      },
    ],
  },
  lesson: {
    id: "lesson",
    label: "Cách học sâu một bài",
    steps: [
      {
        id: "lesson-material",
        selectors: [".practice-side", ".reading-panel"],
        preferred: "right",
        pose: "listen",
        title: "Ngữ liệu, Tô câu & Giấy nháp",
        body: "Cột trái giữ đề bài hoặc máy nghe từng câu. Gùa có thể bật “Tô câu” để gạch chân câu bằng chứng và mở “Nháp” ghi nhanh từ khóa, dàn ý.",
      },
      {
        id: "lesson-lookup",
        selectors: [".passage", ".audio-panel", ".reading-panel"],
        preferred: "bottom",
        pose: "sprout",
        title: "Bôi đen từ tiếng Anh để tra nghĩa",
        body: "Gặp từ mới trong bài đọc hoặc câu hỏi, Gùa nhấp đúp hay quét chọn 1–4 từ để xem nghĩa tiếng Việt, phiên âm IPA và lưu kèm câu văn đó vào Vườn từ.",
      },
      {
        id: "lesson-work",
        selectors: [
          ".question",
          ".writing-area",
          ".record-controls",
          ".learning-insights",
        ],
        preferred: "left",
        pose: "sparkle",
        title: "Làm bài & đánh dấu độ chắc chắn",
        body: "Với câu trắc nghiệm, sau khi chọn A/B/C/D Gùa bấm thêm “Đoán / Chưa chắc / Rất chắc” nhé — Mây sẽ nhận ra câu đúng nhờ ăn may để nhắc ôn lại.",
      },
      {
        id: "lesson-submit",
        selectors: [
          ".answer-submit",
          ".result-banner",
          ".writing-area",
          ".record-controls",
        ],
        preferred: "top",
        pose: "wave",
        title: "Nộp bài, ghi chú riêng & chấm AI",
        body: "Nộp xong sẽ hiện giải thích từng phương án, câu bằng chứng gốc, chỗ tự ghi chú bằng lời của Gùa và khung chấm thử Viết/Nói bằng AI.",
      },
    ],
  },
  "practice-lib": {
    id: "practice-lib",
    label: "Thư viện 42 bài luyện ngắn",
    steps: [
      {
        id: "plib-filters",
        selectors: [".filters"],
        preferred: "bottom",
        pose: "wave",
        title: "Lọc kỹ năng & tìm kiếm không dấu",
        body: "Chọn kỹ năng muốn rèn, lọc riêng bài “Chưa học” hoặc gõ từ khóa không dấu để tìm nhanh chủ đề Gùa hứng thú.",
      },
      {
        id: "plib-cards",
        selectors: [".lesson-card", ".empty-state"],
        preferred: "bottom",
        pose: "sprout",
        title: "Mỗi bài gọn 10–20 phút",
        body: "Từng thẻ ghi rõ mức dự kiến B1/B2, chủ đề và thời lượng để Gùa dễ tranh thủ hoàn thành trọn vẹn một bài nhỏ mỗi ngày.",
      },
      {
        id: "plib-next",
        selectors: ['.sidebar a[href="/papers"]', ".mobile-menu"],
        preferred: "right",
        pose: "listen",
        title: "Sẵn sàng thử đề dài 4 kỹ năng?",
        body: "Khi đã quen từng dạng bài ở đây, Gùa ghé “Kho đề luyện” hoặc “Phòng thi thử” để tập phân bổ thời gian cho cả đề nhé.",
      },
    ],
  },
  papers: {
    id: "papers",
    label: "Luyện đề sát phòng thi",
    steps: [
      {
        id: "papers-bank",
        selectors: [
          ".paper-grid",
          ".paper-landing > .panel",
          ".paper-workspace",
          ".stat-grid",
          ".paper-review",
          ".page-heading",
        ],
        preferred: "bottom",
        pose: "wave",
        title: "5 đề đủ 4 kỹ năng có audio thật",
        body: "Mỗi đề gồm 35 câu Nghe, 40 câu Đọc, 2 bài Viết và 3 phần Nói. Mỗi lần làm đều được lưu thành một lượt riêng để Gùa đối chiếu tiến bộ.",
      },
      {
        id: "papers-scope",
        selectors: [
          ".exam-modes",
          ".paper-card",
          ".paper-stage-strip",
          ".review-summary",
          ".paper-review",
        ],
        preferred: "right",
        pose: "sparkle",
        title: "Làm cả đề hoặc tách riêng 1 kỹ năng",
        body: "Ngày bận Gùa có thể chọn làm riêng từng phần Nghe, Đọc, Viết hoặc Nói có tính giờ như trong đề thật, không bắt buộc ngồi đủ 172 phút.",
      },
      {
        id: "papers-mode",
        selectors: [
          ".paper-landing-side",
          ".paper-workspace-head",
          ".review-filter",
          ".paper-grid",
          ".paper-review",
        ],
        preferred: "left",
        pose: "listen",
        title: "Phòng thi mô phỏng & Luyện thoải mái",
        body: "“Phòng thi mô phỏng” khóa toàn màn hình và chỉ phát bài nghe 1 lần như đi thi thật; còn “Luyện thoải mái” chia 2 cột bài Đọc, cho nghe lại và tra từ tự do.",
      },
      {
        id: "papers-flag",
        selectors: [
          ".flag-toggle",
          ".paper-actions-bar",
          ".retry-drill",
          ".paper-landing-side",
          ".paper-card .button",
          ".paper-review",
        ],
        preferred: "top",
        pose: "sprout",
        title: "Đánh dấu “Xem lại” & chữa câu sai",
        body: "Trong lúc làm, câu nào phân vân Gùa bấm “Xem lại” để bảng câu hỏi nhắc màu vàng trước khi nộp; nộp xong có thể lọc riêng câu sai để làm lại ngay.",
      },
    ],
  },
  vocabulary: {
    id: "vocabulary",
    label: "Vườn từ vựng nhớ lâu",
    steps: [
      {
        id: "vocab-card",
        selectors: [".flashcard", ".vocab-list", ".empty-state"],
        preferred: "bottom",
        pose: "sprout",
        title: "Thử nhớ nghĩa trước khi lật thẻ",
        body: "Gùa thử nhớ nghĩa và đặt nhẩm một câu rồi bấm lật thẻ (hoặc nhấn phím Cách); nhấn phím R bất cứ lúc nào để nghe lại phát âm.",
      },
      {
        id: "vocab-rate",
        selectors: [
          ".review-buttons",
          ".flashcard",
          ".vocab-list-item",
          'aside[aria-label="Cách ôn lại"] .panel',
          ".empty-state",
        ],
        preferred: "top",
        pose: "sparkle",
        title: "Chọn mức nhớ thật (phím 1–4)",
        body: "Từ chọn “Chưa nhớ” sẽ quay lại sau 10 phút; từ đã vững sẽ tự giãn lịch sang vài ngày đến vài tuần để không phải học nhồi nhét.",
      },
      {
        id: "vocab-all",
        selectors: [".filters"],
        preferred: "bottom",
        pose: "wave",
        title: "Quản lý & sửa nghĩa từ tự gieo",
        body: "Tab “Tất cả từ vựng” cho phép tìm nhanh không dấu và chỉnh lại nghĩa tiếng Việt gần gũi nhất với Gùa cho những từ bôi đen thêm từ bài đọc.",
      },
    ],
  },
  ipa: {
    id: "ipa",
    label: "Luyện phát âm với bảng 44 âm IPA",
    steps: [
      {
        id: "ipa-chart",
        selectors: [".ipa-roadmap-card", ".ipa-chart-col", ".ipa-tabs"],
        preferred: "bottom",
        pose: "listen",
        title: "Học theo 5 chặng nhỏ hoặc 3 âm mỗi ngày",
        body: "Không cần nhớ cả 44 âm một lúc — Gùa bấm “Luyện nhanh 3 âm hôm nay” (~3 phút) hoặc chọn từng chặng 4–5 âm, hay lọc nhanh “16 âm người Việt hay sai” nhé.",
      },
      {
        id: "ipa-mouth",
        selectors: [".ipa-detail-col", ".ipa-mouth-stage", ".ipa-tabs"],
        preferred: "left",
        pose: "sprout",
        title: "Khẩu hình động, Mây nghe chấm & câu VSTEP",
        body: "Xem mặt cắt miệng kèm cầu nối tiếng Việt và mẹo tự kiểm tra 3 giây. Gùa bấm “Nói thử … để Mây nghe” để nhận gợi ý chỉnh lưỡi/môi ngay, dùng “Tự thu & nghe lại” hoặc tập shadowing ở khung câu VSTEP ngắn bên dưới.",
      },
      {
        id: "ipa-modes",
        selectors: [".ipa-tabs"],
        preferred: "bottom",
        pose: "sparkle",
        title: "Cặp âm dễ nhầm & Tra phiên âm cả câu",
        body: "Chuyển sang “Cặp âm dễ nhầm” để luyện tai phân biệt như ship/sheep, work/walk, hoặc mở “Tra phiên âm câu nói” để dán câu Speaking VSTEP và xem khẩu hình từng âm.",
      },
    ],
  },
  workspace: {
    id: "workspace",
    label: "Hướng dẫn nhanh không gian học",
    steps: [
      {
        id: "ws-heading",
        selectors: [".page-heading", "main h1"],
        preferred: "bottom",
        pose: "wave",
        title: "Không gian học lưu ngay trên máy",
        body: "Mọi tiến độ, ghi chú và bản thu của Gùa trên trang này đều được lưu tự động ngay trên thiết bị, mở được cả khi mất mạng.",
      },
      {
        id: "ws-content",
        selectors: [
          ".timeline-card",
          ".weak-spots",
          ".note-card",
          ".stat-grid",
          ".panel",
          ".empty-state",
        ],
        preferred: "bottom",
        pose: "sprout",
        title: "Đi từng bước nhỏ, nhìn rõ chỗ cần bù",
        body: "Mây giữ lại đúng những câu sai, ghi chú tự viết và nhịp học thật để Gùa ôn đúng trọng tâm thay vì phải làm lại từ đầu.",
      },
      {
        id: "ws-backup",
        selectors: [".target-pill", ".topbar-right"],
        preferred: "bottom",
        pose: "sparkle",
        title: "Mục tiêu & sao lưu an toàn",
        body: "Bấm vào huy hiệu mục tiêu góc phải trên để điều chỉnh ngày thi dự kiến, xuất bản sao dự phòng hoặc đồng bộ đám mây bất cứ lúc nào.",
      },
    ],
  },
};

export function resolveTourForPath(pathname: string): TourDefinition {
  if (pathname === "/") return TOURS.home;
  if (pathname === "/practice") return TOURS["practice-lib"];
  if (pathname.startsWith("/practice/")) return TOURS.lesson;
  if (pathname === "/papers" || pathname.startsWith("/papers/"))
    return TOURS.papers;
  if (pathname.startsWith("/vocabulary")) return TOURS.vocabulary;
  if (pathname.startsWith("/ipa")) return TOURS.ipa;
  return TOURS.workspace;
}

export function readSeenTours(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(TOUR_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter((item): item is string => typeof item === "string"),
    );
  } catch {
    return new Set();
  }
}

export function markTourSeen(tourId: TourId): void {
  if (typeof window === "undefined") return;
  try {
    const seen = readSeenTours();
    seen.add(tourId);
    window.localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify([...seen]));
    window.dispatchEvent(new CustomEvent("may:tour-seen"));
  } catch {
    // Private browsing or quota full: tour still closes cleanly for this view.
  }
}

export function requestGuidedTour(tourId?: TourId): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(TOUR_OPEN_EVENT, { detail: { tourId } }),
  );
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes both the spotlight cutout frame (clamped inside the viewport) and
 * the callout card position + caret pointer so the card never clips off-screen
 * even on 1280×570 short laptops or 390×844 phones.
 */
export function computeTourLayout(
  target: BoxRect | null,
  viewport: { width: number; height: number },
  cardHeight: number,
  preferred: Exclude<TourPlacement, "center"> = "bottom",
): ComputedTourLayout {
  const margin = 12;
  const gap = 14;
  const pad = 8;
  const vw = Math.max(320, viewport.width);
  const vh = Math.max(360, viewport.height);
  const cardWidth = Math.min(384, vw - margin * 2);
  const safeCardHeight = Math.min(Math.max(176, cardHeight), vh - margin * 2);

  if (!target || target.width <= 0 || target.height <= 0) {
    return {
      spotlight: null,
      cardWidth,
      cardLeft: Math.round((vw - cardWidth) / 2),
      cardTop: clamp(
        Math.round((vh - safeCardHeight) / 2),
        margin,
        vh - safeCardHeight - margin,
      ),
      placement: "center",
      caretSide: "none",
      caretOffset: Math.round(cardWidth / 2),
    };
  }

  const left = clamp(target.left - pad, 6, vw - 12);
  const top = clamp(target.top - pad, 6, vh - 12);
  const right = clamp(target.left + target.width + pad, left + 12, vw - 6);
  const bottom = clamp(target.top + target.height + pad, top + 12, vh - 6);
  const spot: BoxRect = {
    left: Math.round(left),
    top: Math.round(top),
    width: Math.round(right - left),
    height: Math.round(bottom - top),
  };

  const space: Record<Exclude<TourPlacement, "center">, number> = {
    bottom: vh - (spot.top + spot.height) - margin - gap,
    top: spot.top - margin - gap,
    right: vw - (spot.left + spot.width) - margin - gap,
    left: spot.left - margin - gap,
  };

  const fits = (side: Exclude<TourPlacement, "center">): boolean => {
    if (side === "bottom" || side === "top") {
      return space[side] >= safeCardHeight;
    }
    if (side === preferred && vw >= 760) {
      return space[side] >= 256;
    }
    return space[side] >= cardWidth;
  };

  const order: Exclude<TourPlacement, "center">[] = [
    preferred,
    "bottom",
    "top",
    "right",
    "left",
  ];
  let chosen: TourPlacement = "center";
  for (const candidate of order) {
    if (fits(candidate)) {
      chosen = candidate;
      break;
    }
  }

  // On short laptops (e.g. 1280×570) or 150% DPI-scaled desktops (e.g. 838×720),
  // a tall target like `.practice-side` or `.sidebar` may leave < cardHeight vertically
  // yet still have a clean 280px+ column beside it.
  if (chosen === "center") {
    const horizontalBest = space.right >= space.left ? "right" : "left";
    const verticalBest = space.bottom >= space.top ? "bottom" : "top";
    if (space[horizontalBest] >= 248 && vw >= 760) {
      chosen = horizontalBest;
    } else if (space[verticalBest] >= 130) {
      chosen = verticalBest;
    }
  }

  const spotCenterX = spot.left + spot.width / 2;
  const spotCenterY = spot.top + spot.height / 2;

  if (chosen === "bottom") {
    const cardLeft = Math.round(
      clamp(spotCenterX - cardWidth / 2, margin, vw - cardWidth - margin),
    );
    const cardTop = Math.round(
      clamp(spot.top + spot.height + gap, margin, vh - safeCardHeight - margin),
    );
    const overlaps = cardTop < spot.top + spot.height + 4;
    return {
      spotlight: spot,
      cardWidth,
      cardLeft,
      cardTop,
      placement: "bottom",
      caretSide: overlaps ? "none" : "top",
      caretOffset: Math.round(
        clamp(spotCenterX - cardLeft, 26, cardWidth - 26),
      ),
    };
  }

  if (chosen === "top") {
    const cardLeft = Math.round(
      clamp(spotCenterX - cardWidth / 2, margin, vw - cardWidth - margin),
    );
    const cardTop = Math.round(
      clamp(
        spot.top - safeCardHeight - gap,
        margin,
        vh - safeCardHeight - margin,
      ),
    );
    const overlaps = cardTop + safeCardHeight > spot.top - 4;
    return {
      spotlight: spot,
      cardWidth,
      cardLeft,
      cardTop,
      placement: "top",
      caretSide: overlaps ? "none" : "bottom",
      caretOffset: Math.round(
        clamp(spotCenterX - cardLeft, 26, cardWidth - 26),
      ),
    };
  }

  if (chosen === "right") {
    const placedWidth =
      space.right >= 248
        ? Math.min(cardWidth, Math.floor(space.right))
        : cardWidth;
    const cardLeft = Math.round(
      clamp(spot.left + spot.width + gap, margin, vw - placedWidth - margin),
    );
    const cardTop = Math.round(
      clamp(
        spotCenterY - safeCardHeight / 2,
        margin,
        vh - safeCardHeight - margin,
      ),
    );
    const overlaps = cardLeft < spot.left + spot.width + 4;
    return {
      spotlight: spot,
      cardWidth: placedWidth,
      cardLeft,
      cardTop,
      placement: "right",
      caretSide: overlaps ? "none" : "left",
      caretOffset: Math.round(
        clamp(spotCenterY - cardTop, 26, safeCardHeight - 26),
      ),
    };
  }

  if (chosen === "left") {
    const placedWidth =
      space.left >= 248
        ? Math.min(cardWidth, Math.floor(space.left))
        : cardWidth;
    const cardLeft = Math.round(
      clamp(spot.left - placedWidth - gap, margin, vw - placedWidth - margin),
    );
    const cardTop = Math.round(
      clamp(
        spotCenterY - safeCardHeight / 2,
        margin,
        vh - safeCardHeight - margin,
      ),
    );
    const overlaps = cardLeft + placedWidth > spot.left - 4;
    return {
      spotlight: spot,
      cardWidth: placedWidth,
      cardLeft,
      cardTop,
      placement: "left",
      caretSide: overlaps ? "none" : "right",
      caretOffset: Math.round(
        clamp(spotCenterY - cardTop, 26, safeCardHeight - 26),
      ),
    };
  }

  // Tall target covering most of the screen: dock cleanly in the bottom-right corner
  // so both the highlighted content and all tour buttons remain 100% readable.
  return {
    spotlight: spot,
    cardWidth,
    cardLeft: Math.round(
      clamp(vw - cardWidth - 20, margin, vw - cardWidth - margin),
    ),
    cardTop: Math.round(
      clamp(vh - safeCardHeight - 20, margin, vh - safeCardHeight - margin),
    ),
    placement: "center",
    caretSide: "none",
    caretOffset: Math.round(cardWidth / 2),
  };
}

function boxesIntersect(a: BoxRect, b: BoxRect, buffer = 0): boolean {
  return (
    a.left < b.left + b.width + buffer &&
    a.left + a.width + buffer > b.left &&
    a.top < b.top + b.height + buffer &&
    a.top + a.height + buffer > b.top
  );
}

/**
 * Picks where Rùa nhỏ docks around the tour card so the 74×74 mascot never
 * spills outside the viewport AND never sits on top of the spotlighted target.
 */
export function chooseMascotDock(
  layout: ComputedTourLayout,
  viewportWidth: number,
  cardHeight = 224,
): "mascot-left" | "mascot-right" | "mascot-inline" {
  const safeHeight = Math.max(176, cardHeight);
  const mascotTop = layout.cardTop + safeHeight - 82;
  const candidates: ("mascot-left" | "mascot-right")[] =
    layout.placement === "right"
      ? ["mascot-right", "mascot-left"]
      : ["mascot-left", "mascot-right"];

  for (const side of candidates) {
    const box: BoxRect =
      side === "mascot-left"
        ? {
            left: layout.cardLeft - 62,
            top: mascotTop,
            width: 74,
            height: 74,
          }
        : {
            left: layout.cardLeft + layout.cardWidth - 12,
            top: mascotTop,
            width: 74,
            height: 74,
          };
    const inViewport =
      box.left >= 8 && box.left + box.width <= viewportWidth - 8;
    const clearOfSpotlight =
      !layout.spotlight || !boxesIntersect(box, layout.spotlight, 6);
    if (inViewport && clearOfSpotlight) return side;
  }

  return "mascot-inline";
}
