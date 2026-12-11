import type { DictionaryEntry } from "./dictionary";
import type { Vocabulary } from "./content";

export type IpaGroup = "monophthong" | "diphthong" | "consonant";

export type AirflowKind =
  "oral" | "nasal" | "fricative" | "plosive" | "affricate" | "lateral";

export type TongueShape = {
  /** Tip x on 460×250 sagittal canvas (112 = between teeth, 134 = alveolar ridge, 160 = retracted). */
  tipX: number;
  /** Tip y on 460×250 sagittal canvas (88 = touching ridge, 128 = neutral, 152 = low floor). */
  tipY: number;
  /** Tongue body / blade x (166 = front, 200 = central, 232 = back). */
  bodyX: number;
  /** Tongue body y (84 = high/close, 118 = mid, 148 = open/low). */
  bodyY: number;
  /** Tongue back / root x (246–268). */
  backX: number;
  /** Tongue back y (92 = velar touch, 136 = neutral). */
  backY: number;
};

export type MouthPose = {
  start: TongueShape;
  end?: TongueShape;
  /** 0.15 = nearly closed, 0.95 = wide open. */
  jawOpen: number;
  endJawOpen?: number;
  /** 0 = wide/spread smile, 0.35 = relaxed, 0.95 = tightly rounded. */
  lipRound: number;
  endLipRound?: number;
  /** Both lips pressed together during closure phase (p, b, m). */
  lipClosed?: boolean;
  /** Upper teeth gently touching lower lip (f, v). */
  labiodental?: boolean;
  /** Tongue tip resting lightly between upper & lower front teeth (θ, ð). */
  interdental?: boolean;
  /** Soft palate lowered so air escapes through the nasal cavity (m, n, ŋ). */
  velumOpen: boolean;
  airflow: AirflowKind;
  /** 0 = paper still, 0.3 = mild flutter, 0.65 = steady stream, 0.95 = strong puff. */
  paperMove: number;
  /** Focal articulation point on the 460×250 sagittal SVG. */
  placeX: number;
  placeY: number;
  placeLabel: string;
  /** Three short live phase captions synced to animation progress (0-35%, 35-70%, 70-100%). */
  phases: readonly [string, string, string];
};

export type IpaExample = {
  word: string;
  ipa: string;
  meaning: string;
  /** Substring inside `word` representing the target sound for subtle highlighting. */
  highlight: string;
};

export type IpaPhoneme = {
  id: string;
  symbol: string;
  group: IpaGroup;
  category: string;
  voiced: boolean;
  longVowel: boolean;
  /** True for the 16 high-impact sounds Vietnamese learners most frequently mispronounce. */
  trickyForVi: boolean;
  anchor: {
    word: string;
    ipa: string;
    meaning: string;
  };
  examples: readonly IpaExample[];
  spellings: readonly string[];
  steps: readonly string[];
  viTip: string;
  /** Counterpart phoneme id (voiceless/voiced or short/long pair) for 1-click comparison. */
  pairId?: string;
  bbcQuery: string;
  mouth: MouthPose;
};

export type MinimalPairItem = {
  a: { word: string; ipa: string; meaning: string };
  b: { word: string; ipa: string; meaning: string };
};

export type MinimalPairGroup = {
  id: string;
  soundA: string;
  soundB: string;
  title: string;
  difference: string;
  viTip: string;
  pairs: readonly MinimalPairItem[];
};

export type PronunciationDrill = {
  id: string;
  topic: string;
  sentence: string;
  focusIds: readonly string[];
  note: string;
};

export const IPA_PHONEMES: readonly IpaPhoneme[] = [
  // ─────────────────── 12 MONOPHTHONGS (4 × 3) ───────────────────
  {
    id: "i-long",
    symbol: "iː",
    group: "monophthong",
    category: "Nguyên âm đơn · Dài",
    voiced: true,
    longVowel: true,
    trickyForVi: false,
    pairId: "i-short",
    anchor: { word: "sheep", ipa: "/ʃiːp/", meaning: "con cừu" },
    examples: [
      { word: "sheep", ipa: "/ʃiːp/", meaning: "con cừu", highlight: "ee" },
      { word: "speak", ipa: "/spiːk/", meaning: "nói", highlight: "ea" },
      {
        word: "believe",
        ipa: "/bɪˈliːv/",
        meaning: "tin tưởng",
        highlight: "ie",
      },
      {
        word: "evening",
        ipa: "/ˈiːvnɪŋ/",
        meaning: "buổi tối",
        highlight: "e",
      },
    ],
    spellings: [
      "ee (see, green)",
      "ea (tea, read)",
      "ie / ei (piece, receive)",
      "e (be, these)",
    ],
    steps: [
      "Kéo nhẹ hai khóe miệng sang ngang như đang mỉm cười, hai hàm răng gần chạm nhau.",
      "Nâng phần thân lưỡi trước lên thật cao gần vòm miệng trên nhưng không chạm vào.",
      "Rung dây thanh và giữ âm kéo dài hơn khoảng 1,5 lần so với âm ngắn /ɪ/.",
    ],
    viTip:
      "Khá giống chữ “i” tiếng Việt nhưng căng cơ miệng hơn và phải kéo dài rõ — nếu đọc ngắn quá sẽ biến thành “ship” (/ʃɪp/ — con tàu).",
    bbcQuery: "long vowel i sheep",
    mouth: {
      start: {
        tipX: 140,
        tipY: 118,
        bodyX: 170,
        bodyY: 88,
        backX: 244,
        backY: 132,
      },
      jawOpen: 0.2,
      lipRound: 0.05,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.15,
      placeX: 170,
      placeY: 88,
      placeLabel: "Thân lưỡi trước nâng cao · môi căng cười",
      phases: [
        "Kéo nhẹ khóe miệng sang hai bên",
        "Nâng lưỡi trước lên cao sát vòm miệng trên",
        "Rung dây thanh, giữ luồng hơi dài đều",
      ],
    },
  },
  {
    id: "i-short",
    symbol: "ɪ",
    group: "monophthong",
    category: "Nguyên âm đơn · Ngắn",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    pairId: "i-long",
    anchor: { word: "ship", ipa: "/ʃɪp/", meaning: "con tàu" },
    examples: [
      { word: "ship", ipa: "/ʃɪp/", meaning: "con tàu", highlight: "i" },
      { word: "live", ipa: "/lɪv/", meaning: "sinh sống", highlight: "i" },
      { word: "busy", ipa: "/ˈbɪzi/", meaning: "bận rộn", highlight: "u" },
      { word: "minute", ipa: "/ˈmɪnɪt/", meaning: "phút", highlight: "i" },
    ],
    spellings: [
      "i (sit, big, finish)",
      "y (gym, system)",
      "ui (build, guitar)",
      "e không nhấn (decide)",
    ],
    steps: [
      "Thả lỏng hoàn toàn môi và hàm — không kéo căng khóe miệng như /iː/.",
      "Đặt thân lưỡi thấp hơn và lùi nhẹ về sau một chút so với /iː/.",
      "Phát âm dứt khoát, rất ngắn, âm sắc nằm giữa “i” và “ê” của tiếng Việt.",
    ],
    viTip:
      "Người Việt rất hay đọc /ɪ/ giống hệt “i” kéo dài, làm “live” (sống) nghe thành “leave” (rời đi). Mẹo: thả lỏng miệng, đọc ngắn và hơi ngả về “ê”.",
    bbcQuery: "short vowel I ship",
    mouth: {
      start: {
        tipX: 146,
        tipY: 126,
        bodyX: 180,
        bodyY: 102,
        backX: 248,
        backY: 134,
      },
      jawOpen: 0.34,
      lipRound: 0.25,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.12,
      placeX: 180,
      placeY: 102,
      placeLabel: "Lưỡi hơi hạ và thả lỏng · âm bật ngắn",
      phases: [
        "Thả lỏng hai khóe miệng và hàm dưới",
        "Lưỡi nâng vừa phải, thấp hơn /iː/",
        "Phát âm ngắn gọn giữa “i” và “ê”",
      ],
    },
  },
  {
    id: "u-short",
    symbol: "ʊ",
    group: "monophthong",
    category: "Nguyên âm đơn · Ngắn",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    pairId: "u-long",
    anchor: { word: "good", ipa: "/ɡʊd/", meaning: "tốt" },
    examples: [
      { word: "good", ipa: "/ɡʊd/", meaning: "tốt", highlight: "oo" },
      { word: "book", ipa: "/bʊk/", meaning: "quyển sách", highlight: "oo" },
      { word: "put", ipa: "/pʊt/", meaning: "đặt, để", highlight: "u" },
      { word: "would", ipa: "/wʊd/", meaning: "sẽ (lịch sự)", highlight: "ou" },
    ],
    spellings: [
      "oo (book, look, foot)",
      "u (put, full, sugar)",
      "oul (could, should, would)",
    ],
    steps: [
      "Tròn môi nhẹ nhưng giữ môi thả lỏng, không chu dài căng cứng như /uː/.",
      "Nâng phần sau lưỡi lên mức gần cao, hơi tiến về giữa khoang miệng.",
      "Đọc ngắn, gọn, nghe hơi pha nhẹ giữa “u” và “ư”.",
    ],
    viTip:
      "Đừng chu môi quá mạnh để đọc “good” thành “gút” kéo dài. Hãy thả lỏng môi và ngắt âm thật gọn — đó là khác biệt rõ giữa “full” (/fʊl/) và “fool” (/fuːl/).",
    bbcQuery: "short vowel u good",
    mouth: {
      start: {
        tipX: 164,
        tipY: 136,
        bodyX: 214,
        bodyY: 104,
        backX: 254,
        backY: 112,
      },
      jawOpen: 0.34,
      lipRound: 0.62,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.14,
      placeX: 214,
      placeY: 104,
      placeLabel: "Sau lưỡi nâng vừa · môi tròn thả lỏng",
      phases: [
        "Tròn môi nhẹ nhàng, không căng cứng",
        "Nâng phần sau lưỡi gần cuối vòm miệng",
        "Rung dây thanh, ngắt âm thật gọn",
      ],
    },
  },
  {
    id: "u-long",
    symbol: "uː",
    group: "monophthong",
    category: "Nguyên âm đơn · Dài",
    voiced: true,
    longVowel: true,
    trickyForVi: false,
    pairId: "u-short",
    anchor: { word: "shoot", ipa: "/ʃuːt/", meaning: "chụp, quay" },
    examples: [
      {
        word: "shoot",
        ipa: "/ʃuːt/",
        meaning: "chụp ảnh, bắn",
        highlight: "oo",
      },
      { word: "food", ipa: "/fuːd/", meaning: "đồ ăn", highlight: "oo" },
      {
        word: "school",
        ipa: "/skuːl/",
        meaning: "trường học",
        highlight: "oo",
      },
      {
        word: "improve",
        ipa: "/ɪmˈpruːv/",
        meaning: "cải thiện",
        highlight: "o",
      },
    ],
    spellings: [
      "oo (moon, soon, room)",
      "u (rule, music)",
      "ou / ew (group, new)",
      "oe / ue (shoe, blue)",
    ],
    steps: [
      "Chu tròn hai môi gọn về phía trước tạo khẩu hình nhỏ như ống hút.",
      "Đẩy phần sau lưỡi lùi về phía sau và nâng lên cao sát cuối vòm miệng.",
      "Rung dây thanh và kéo dài luồng hơi đều, rõ.",
    ],
    viTip:
      "Gần giống chữ “u” tiếng Việt nhưng chu môi rõ hơn và giữ âm dài hơi hơn để phân biệt với âm ngắn /ʊ/ trong “foot” hay “pull”.",
    bbcQuery: "long vowel u shoot",
    mouth: {
      start: {
        tipX: 170,
        tipY: 138,
        bodyX: 228,
        bodyY: 92,
        backX: 258,
        backY: 104,
      },
      jawOpen: 0.22,
      lipRound: 0.94,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.22,
      placeX: 228,
      placeY: 92,
      placeLabel: "Sau lưỡi nâng cao · môi chu tròn nhỏ",
      phases: [
        "Chu tròn hai môi về phía trước",
        "Lùi và nâng cao phần sau lưỡi",
        "Rung dây thanh, kéo dài âm /uː/",
      ],
    },
  },
  {
    id: "e-short",
    symbol: "e",
    group: "monophthong",
    category: "Nguyên âm đơn · Ngắn",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    pairId: "ae",
    anchor: { word: "bed", ipa: "/bed/", meaning: "cái giường" },
    examples: [
      { word: "bed", ipa: "/bed/", meaning: "cái giường", highlight: "e" },
      { word: "friend", ipa: "/frend/", meaning: "người bạn", highlight: "ie" },
      { word: "ready", ipa: "/ˈredi/", meaning: "sẵn sàng", highlight: "ea" },
      { word: "many", ipa: "/ˈmeni/", meaning: "nhiều", highlight: "a" },
    ],
    spellings: [
      "e (pen, desk, check)",
      "ea (head, bread, weather)",
      "a / ie (any, said, friend)",
    ],
    steps: [
      "Mở hàm vừa phải, khoảng cách hai hàm răng nhỏ hơn hẳn so với /æ/.",
      "Môi mở tự nhiên, không tròn; đầu lưỡi chạm nhẹ chân răng cửa dưới.",
      "Phát âm ngắn, gọn như chữ “e” nhẹ tiếng Việt.",
    ],
    viTip:
      "Khá dễ với người Việt — điểm cần để ý duy nhất là giữ miệng mở vừa phải và đọc ngắn, tránh mở rộng quá thành /æ/ khiến “bed” nhầm với “bad”.",
    bbcQuery: "short vowel e bed",
    mouth: {
      start: {
        tipX: 138,
        tipY: 132,
        bodyX: 176,
        bodyY: 116,
        backX: 248,
        backY: 138,
      },
      jawOpen: 0.5,
      lipRound: 0.18,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.14,
      placeX: 176,
      placeY: 116,
      placeLabel: "Lưỡi trước độ cao trung bình · mở hàm vừa",
      phases: [
        "Mở hàm vừa phải, môi tự nhiên",
        "Thân lưỡi trước giữ ở tầm giữa",
        "Rung dây thanh, phát âm /e/ ngắn gọn",
      ],
    },
  },
  {
    id: "schwa",
    symbol: "ə",
    group: "monophthong",
    category: "Nguyên âm đơn · Âm lướt (Schwa)",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    pairId: "er-long",
    anchor: { word: "teacher", ipa: "/ˈtiːtʃə/", meaning: "giáo viên" },
    examples: [
      { word: "about", ipa: "/əˈbaʊt/", meaning: "về, khoảng", highlight: "a" },
      {
        word: "teacher",
        ipa: "/ˈtiːtʃə/",
        meaning: "giáo viên",
        highlight: "er",
      },
      { word: "support", ipa: "/səˈpɔːt/", meaning: "hỗ trợ", highlight: "u" },
      { word: "problem", ipa: "/ˈprɒbləm/", meaning: "vấn đề", highlight: "e" },
    ],
    spellings: ["Bất kỳ nguyên âm a, e, i, o, u nào khi KHÔNG nhận trọng âm"],
    steps: [
      "Thả lỏng toàn bộ cơ mặt, môi, hàm và lưỡi về vị trí nghỉ tự nhiên nhất.",
      "Hé miệng thật nhẹ, không cố gắng tạo hình môi nào cả.",
      "Phát ra một âm “ơ” cực nhẹ và ngắn lướt qua để nhường nổi bật cho âm tiết có trọng âm.",
    ],
    viTip:
      "Đây là âm phổ biến NHẤT trong tiếng Anh! Người Việt thường đọc rõ từng chữ (ví dụ “about” thành “a-bao”) làm câu bị cứng; chuyển âm không nhấn về /ə/ nhẹ sẽ giúp giọng tự nhiên ngay lập tức.",
    bbcQuery: "schwa sound teacher",
    mouth: {
      start: {
        tipX: 156,
        tipY: 134,
        bodyX: 200,
        bodyY: 120,
        backX: 252,
        backY: 138,
      },
      jawOpen: 0.42,
      lipRound: 0.3,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.1,
      placeX: 200,
      placeY: 120,
      placeLabel: "Lưỡi ở trung tâm hoàn toàn thả lỏng",
      phases: [
        "Thả lỏng môi, hàm và toàn bộ lưỡi",
        "Lưỡi nằm yên ở vị trí giữa khoang miệng",
        "Lướt thật nhẹ âm “ơ” ngắn, không nhấn mạnh",
      ],
    },
  },
  {
    id: "er-long",
    symbol: "ɜː",
    group: "monophthong",
    category: "Nguyên âm đơn · Dài",
    voiced: true,
    longVowel: true,
    trickyForVi: true,
    pairId: "schwa",
    anchor: { word: "bird", ipa: "/bɜːd/", meaning: "con chim" },
    examples: [
      { word: "bird", ipa: "/bɜːd/", meaning: "con chim", highlight: "ir" },
      { word: "work", ipa: "/wɜːk/", meaning: "làm việc", highlight: "or" },
      { word: "learn", ipa: "/lɜːn/", meaning: "học tập", highlight: "ear" },
      {
        word: "service",
        ipa: "/ˈsɜːvɪs/",
        meaning: "dịch vụ",
        highlight: "er",
      },
    ],
    spellings: [
      "ir (bird, first)",
      "er (her, service)",
      "ur (turn, nurse)",
      "or / ear (work, word, learn)",
    ],
    steps: [
      "Mở hàm vừa phải, môi thả lỏng hơi tròn nhẹ — tuyệt đối không mở rộng như “o”.",
      "Giữ thân lưỡi phẳng ở giữa khoang miệng và hơi căng hơn âm /ə/.",
      "Rung dây thanh và kéo dài rõ âm “ơ” (theo giọng Anh-Anh không cần cuộn đầu lưỡi).",
    ],
    viTip:
      "Rất nhiều bạn thấy “work” có chữ “o” nên đọc nhầm thành “uốc” (/wɔːk/ — walk!). Hãy nhớ “work / word / world” đều đọc âm /ɜː/ dài như “ơ”.",
    bbcQuery: "long vowel bird",
    mouth: {
      start: {
        tipX: 158,
        tipY: 130,
        bodyX: 202,
        bodyY: 114,
        backX: 252,
        backY: 134,
      },
      jawOpen: 0.44,
      lipRound: 0.36,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.16,
      placeX: 202,
      placeY: 114,
      placeLabel: "Giữa lưỡi giữ phẳng · kéo dài âm “ơ”",
      phases: [
        "Giữ môi thả lỏng, hàm mở vừa",
        "Thân lưỡi đặt ở trung tâm hơi căng",
        "Rung dây thanh, kéo dài đều âm /ɜː/",
      ],
    },
  },
  {
    id: "o-long",
    symbol: "ɔː",
    group: "monophthong",
    category: "Nguyên âm đơn · Dài",
    voiced: true,
    longVowel: true,
    trickyForVi: false,
    pairId: "o-short",
    anchor: { word: "door", ipa: "/dɔː/", meaning: "cánh cửa" },
    examples: [
      { word: "door", ipa: "/dɔː/", meaning: "cánh cửa", highlight: "oor" },
      { word: "talk", ipa: "/tɔːk/", meaning: "trò chuyện", highlight: "al" },
      {
        word: "morning",
        ipa: "/ˈmɔːnɪŋ/",
        meaning: "buổi sáng",
        highlight: "or",
      },
      { word: "course", ipa: "/kɔːs/", meaning: "khóa học", highlight: "our" },
    ],
    spellings: [
      "or / oor (sport, floor)",
      "al / aw (walk, saw)",
      "au / ough (autumn, thought)",
    ],
    steps: [
      "Tròn môi rõ và hơi nhô môi về phía trước, tạo khoang miệng vang.",
      "Hạ hàm mức trung bình, kéo thân lưỡi lùi về phía sau.",
      "Rung dây thanh và kéo dài âm “o” sâu, tròn tiếng.",
    ],
    viTip:
      "Chữ “o” sâu và tròn môi hơn “o” tiếng Việt, kéo dài rõ để tách biệt “sport” (/spɔːt/) với “spot” (/spɒt/) hoặc “walk” (/wɔːk/) với “work” (/wɜːk/).",
    bbcQuery: "long vowel door",
    mouth: {
      start: {
        tipX: 170,
        tipY: 142,
        bodyX: 224,
        bodyY: 120,
        backX: 256,
        backY: 128,
      },
      jawOpen: 0.56,
      lipRound: 0.82,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.18,
      placeX: 224,
      placeY: 120,
      placeLabel: "Sau lưỡi lùi · môi tròn sâu kéo dài",
      phases: [
        "Tròn môi rõ và hạ hàm mức vừa",
        "Đẩy phần sau lưỡi lùi nhẹ về cuống họng",
        "Rung dây thanh, giữ âm /ɔː/ tròn và dài",
      ],
    },
  },
  {
    id: "ae",
    symbol: "æ",
    group: "monophthong",
    category: "Nguyên âm đơn · Ngắn (E bẹt)",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    pairId: "e-short",
    anchor: { word: "cat", ipa: "/kæt/", meaning: "con mèo" },
    examples: [
      { word: "cat", ipa: "/kæt/", meaning: "con mèo", highlight: "a" },
      { word: "habit", ipa: "/ˈhæbɪt/", meaning: "thói quen", highlight: "a" },
      { word: "plan", ipa: "/plæn/", meaning: "kế hoạch", highlight: "a" },
      { word: "relax", ipa: "/rɪˈlæks/", meaning: "thư giãn", highlight: "a" },
    ],
    spellings: ["a trong âm tiết đóng (man, bad, happy, practice)"],
    steps: [
      "Mở rộng hàm dưới xuống thấp (cảm nhận miệng mở dọc rộng hẳn ra).",
      "Đồng thời kéo nhẹ khóe miệng sang hai bên, hạ thấp thân lưỡi, đầu lưỡi tì sau răng dưới.",
      "Đọc nhanh một âm pha giữa “e” và “a” (dân gian hay gọi là “e bẹt”).",
    ],
    viTip:
      "Lỗi kinh điển là đọc /æ/ thành “e” hẹp khiến “bad” (tệ) nghe như “bed” (giường) hay “man” nghe như “men”. Mẹo: đặt khẩu hình chuẩn bị nói “a”, nhưng phát ra tiếng “e”.",
    bbcQuery: "short vowel ae cat",
    mouth: {
      start: {
        tipX: 138,
        tipY: 146,
        bodyX: 176,
        bodyY: 140,
        backX: 248,
        backY: 148,
      },
      jawOpen: 0.88,
      lipRound: 0.08,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.16,
      placeX: 176,
      placeY: 140,
      placeLabel: "Hàm hạ rộng · lưỡi trước hạ thấp",
      phases: [
        "Hạ thấp hàm dưới, mở rộng khẩu hình",
        "Kéo nhẹ khóe miệng, lưỡi đặt thấp phía trước",
        "Phát âm ngắn pha giữa “e” và “a”",
      ],
    },
  },
  {
    id: "uh",
    symbol: "ʌ",
    group: "monophthong",
    category: "Nguyên âm đơn · Ngắn",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    pairId: "a-long",
    anchor: { word: "up", ipa: "/ʌp/", meaning: "lên trên" },
    examples: [
      { word: "up", ipa: "/ʌp/", meaning: "lên trên", highlight: "u" },
      { word: "study", ipa: "/ˈstʌdi/", meaning: "học tập", highlight: "u" },
      { word: "money", ipa: "/ˈmʌni/", meaning: "tiền bạc", highlight: "o" },
      { word: "enough", ipa: "/ɪˈnʌf/", meaning: "đủ", highlight: "ou" },
    ],
    spellings: [
      "u (cup, bus, lunch)",
      "o (love, come, month)",
      "ou (country, young, enough)",
    ],
    steps: [
      "Thả lỏng môi hoàn toàn, mở hàm mức trung bình (nhỏ hơn âm /ɑː/).",
      "Giữ phần giữa lưỡi hạ thấp nhẹ ở trung tâm khoang miệng.",
      "Đọc rất gọn và dứt khoát, âm sắc gần chữ “ă” ngắn tiếng Việt.",
    ],
    viTip:
      "Nhiều bạn đọc “study” thành “sờ-ta-đi” kéo dài hoặc đọc “love” thành “lốp”. Nhớ rằng /ʌ/ rất ngắn, giống chữ “ă” dứt khoát — đối lập rõ với /ɑː/ dài trong “heart” vs “hut”.",
    bbcQuery: "short vowel up",
    mouth: {
      start: {
        tipX: 158,
        tipY: 142,
        bodyX: 204,
        bodyY: 136,
        backX: 252,
        backY: 144,
      },
      jawOpen: 0.64,
      lipRound: 0.22,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.14,
      placeX: 204,
      placeY: 136,
      placeLabel: "Lưỡi giữa hơi hạ · bật ngắn như “ă”",
      phases: [
        "Thả lỏng môi, mở hàm vừa phải",
        "Đặt lưỡi ở trung tâm, hơi hạ thấp",
        "Rung dây thanh, bật âm ngắn gọn",
      ],
    },
  },
  {
    id: "a-long",
    symbol: "ɑː",
    group: "monophthong",
    category: "Nguyên âm đơn · Dài",
    voiced: true,
    longVowel: true,
    trickyForVi: false,
    pairId: "uh",
    anchor: { word: "far", ipa: "/fɑː/", meaning: "xa" },
    examples: [
      { word: "far", ipa: "/fɑː/", meaning: "xa", highlight: "ar" },
      { word: "start", ipa: "/stɑːt/", meaning: "bắt đầu", highlight: "ar" },
      { word: "class", ipa: "/klɑːs/", meaning: "lớp học", highlight: "a" },
      { word: "father", ipa: "/ˈfɑːðə/", meaning: "bố", highlight: "a" },
    ],
    spellings: [
      "ar (car, park, garden)",
      "a trước s/f/th (fast, after, bath)",
      "al / ear (calm, heart)",
    ],
    steps: [
      "Mở rộng hàm dưới thoải mái như khi bác sĩ bảo nói “a…”.",
      "Hạ thấp và lùi nhẹ phần sau lưỡi về phía họng, không tròn môi.",
      "Rung dây thanh và kéo dài âm “a” sâu, ấm từ cổ họng.",
    ],
    viTip:
      "Sâu và dài hơn chữ “a” tiếng Việt một chút; nhớ giữ hơi dài để không nhầm “march” (/mɑːtʃ/) với “much” (/mʌtʃ/).",
    bbcQuery: "long vowel far",
    mouth: {
      start: {
        tipX: 168,
        tipY: 150,
        bodyX: 222,
        bodyY: 144,
        backX: 256,
        backY: 146,
      },
      jawOpen: 0.9,
      lipRound: 0.25,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.16,
      placeX: 222,
      placeY: 144,
      placeLabel: "Hàm mở sâu · cuống lưỡi hạ thấp",
      phases: [
        "Hạ hàm mở rộng khoang miệng thoải mái",
        "Lưỡi hạ thấp và lùi nhẹ về phía sau",
        "Rung dây thanh, kéo dài âm /ɑː/ ấm sâu",
      ],
    },
  },
  {
    id: "o-short",
    symbol: "ɒ",
    group: "monophthong",
    category: "Nguyên âm đơn · Ngắn",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    pairId: "o-long",
    anchor: { word: "on", ipa: "/ɒn/", meaning: "ở trên" },
    examples: [
      { word: "on", ipa: "/ɒn/", meaning: "ở trên", highlight: "o" },
      { word: "coffee", ipa: "/ˈkɒfi/", meaning: "cà phê", highlight: "o" },
      { word: "topic", ipa: "/ˈtɒpɪk/", meaning: "chủ đề", highlight: "o" },
      { word: "watch", ipa: "/wɒtʃ/", meaning: "xem, đồng hồ", highlight: "a" },
    ],
    spellings: ["o (hot, shop, job, stop)", "a sau w/qu (want, wash, quality)"],
    steps: [
      "Mở rộng hàm dưới và tròn nhẹ hai môi (ít chu hơn /ɔː/).",
      "Hạ thấp phần sau lưỡi về đáy khoang miệng.",
      "Phát âm “o” thật ngắn, dứt khoát.",
    ],
    viTip:
      "Gần giống chữ “o” ngắn của tiếng Việt nhưng mở hàm thấp hơn một chút. Ngắt âm thật gọn để phân biệt “not” (/nɒt/) với “north” (/nɔːθ/).",
    bbcQuery: "short vowel on",
    mouth: {
      start: {
        tipX: 168,
        tipY: 148,
        bodyX: 224,
        bodyY: 140,
        backX: 256,
        backY: 144,
      },
      jawOpen: 0.82,
      lipRound: 0.58,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.14,
      placeX: 224,
      placeY: 140,
      placeLabel: "Sau lưỡi hạ thấp · môi hơi tròn ngắn",
      phases: [
        "Hạ hàm rộng, môi tròn nhẹ tự nhiên",
        "Đẩy phần sau lưỡi xuống thấp",
        "Rung dây thanh, ngắt âm /ɒ/ ngắn gọn",
      ],
    },
  },

  // ─────────────────── 8 DIPHTHONGS (3-col grid) ───────────────────
  {
    id: "ia",
    symbol: "ɪə",
    group: "diphthong",
    category: "Nguyên âm đôi · Lướt về /ə/",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "here", ipa: "/hɪə/", meaning: "ở đây" },
    examples: [
      { word: "here", ipa: "/hɪə/", meaning: "ở đây", highlight: "ere" },
      { word: "clear", ipa: "/klɪə/", meaning: "rõ ràng", highlight: "ear" },
      { word: "idea", ipa: "/aɪˈdɪə/", meaning: "ý tưởng", highlight: "ea" },
      {
        word: "career",
        ipa: "/kəˈrɪə/",
        meaning: "sự nghiệp",
        highlight: "eer",
      },
    ],
    spellings: [
      "ear (near, year)",
      "eer (cheer, volunteer)",
      "ere (here)",
      "ea (idea, real)",
    ],
    steps: [
      "Bắt đầu từ khẩu hình âm ngắn /ɪ/ (môi thả lỏng, lưỡi trước nâng gần cao).",
      "Lướt mềm lưỡi về trung tâm khoang miệng sang âm /ə/ nhẹ.",
      "Giữ phần đầu rõ hơn, phần cuối thả nhẹ như một hơi thở nối liền.",
    ],
    viTip:
      "Đừng tách thành hai âm rời “i-ơ” nặng bằng nhau; đọc thành một nhịp trượt liền mạch “i-ơ” với phần “ơ” nhỏ dần ở cuối.",
    bbcQuery: "diphthong here",
    mouth: {
      start: {
        tipX: 146,
        tipY: 124,
        bodyX: 180,
        bodyY: 100,
        backX: 248,
        backY: 134,
      },
      end: {
        tipX: 156,
        tipY: 134,
        bodyX: 200,
        bodyY: 120,
        backX: 252,
        backY: 138,
      },
      jawOpen: 0.34,
      endJawOpen: 0.44,
      lipRound: 0.22,
      endLipRound: 0.3,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.14,
      placeX: 190,
      placeY: 110,
      placeLabel: "Lưỡi trượt từ /ɪ/ về giữa /ə/",
      phases: [
        "Đặt lưỡi ở vị trí ngắn /ɪ/",
        "Lướt mượt lưỡi vào giữa khoang miệng",
        "Thả nhẹ kết thúc bằng âm lướt /ə/",
      ],
    },
  },
  {
    id: "ei",
    symbol: "eɪ",
    group: "diphthong",
    category: "Nguyên âm đôi · Lướt lên /ɪ/",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    anchor: { word: "wait", ipa: "/weɪt/", meaning: "chờ đợi" },
    examples: [
      { word: "wait", ipa: "/weɪt/", meaning: "chờ đợi", highlight: "ai" },
      { word: "say", ipa: "/seɪ/", meaning: "nói", highlight: "ay" },
      { word: "make", ipa: "/meɪk/", meaning: "làm, tạo ra", highlight: "a" },
      {
        word: "mistake",
        ipa: "/mɪˈsteɪk/",
        meaning: "lỗi sai",
        highlight: "a",
      },
    ],
    spellings: [
      "a_e (make, take, late)",
      "ai (rain, train)",
      "ay (day, stay)",
      "ea / ei (great, eight)",
    ],
    steps: [
      "Bắt đầu từ âm /e/ với hàm mở vừa và môi tự nhiên.",
      "Từ từ khép nhẹ hàm và kéo khóe miệng lên, nâng lưỡi trước sang vị trí /ɪ/.",
      "Nối hai pha thành một âm lướt duy nhất (gần như “ây” mềm).",
    ],
    viTip:
      "Người Việt rất hay bẹt âm /eɪ/ thành chữ “ê” đơn (đọc “cake” thành “kêk”, “say” thành “sê”). Phải có độ trượt lên “i” ở cuối thì người bản xứ mới nghe ra ngay!",
    bbcQuery: "diphthong wait",
    mouth: {
      start: {
        tipX: 138,
        tipY: 132,
        bodyX: 176,
        bodyY: 116,
        backX: 248,
        backY: 138,
      },
      end: {
        tipX: 144,
        tipY: 124,
        bodyX: 178,
        bodyY: 98,
        backX: 248,
        backY: 134,
      },
      jawOpen: 0.52,
      endJawOpen: 0.28,
      lipRound: 0.16,
      endLipRound: 0.12,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.14,
      placeX: 177,
      placeY: 106,
      placeLabel: "Lưỡi nâng trượt từ /e/ lên /ɪ/",
      phases: [
        "Mở hàm vừa phát âm khởi đầu /e/",
        "Khép nhẹ hàm, đẩy thân lưỡi nâng cao dần",
        "Khép gọn về âm /ɪ/ mượt mà",
      ],
    },
  },
  {
    id: "ua",
    symbol: "ʊə",
    group: "diphthong",
    category: "Nguyên âm đôi · Lướt về /ə/",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "tour", ipa: "/tʊə/", meaning: "chuyến tham quan" },
    examples: [
      {
        word: "tour",
        ipa: "/tʊə/",
        meaning: "chuyến du lịch",
        highlight: "our",
      },
      { word: "pure", ipa: "/pjʊə/", meaning: "tinh khiết", highlight: "ure" },
      { word: "cure", ipa: "/kjʊə/", meaning: "chữa khỏi", highlight: "ure" },
      {
        word: "tourist",
        ipa: "/ˈtʊərɪst/",
        meaning: "du khách",
        highlight: "our",
      },
    ],
    spellings: [
      "our (tour, tourist)",
      "ure (cure, secure, pure)",
      "oor (poor)",
    ],
    steps: [
      "Bắt đầu từ khẩu hình tròn môi thả lỏng của âm /ʊ/.",
      "Mở nhẹ môi và đưa lưỡi từ phía sau trượt về giữa khoang miệng /ə/.",
      "Giữ luồng hơi liền mạch (ở tiếng Anh hiện đại nhiều từ như “sure, poor” cũng thường được đọc đơn giản hóa thành /ɔː/).",
    ],
    viTip:
      "Đừng đọc “tour” thành “tua” cứng ngắt hai tiếng; để môi mở dần từ “u” sang “ơ” nhẹ trong một hơi.",
    bbcQuery: "diphthong tour",
    mouth: {
      start: {
        tipX: 164,
        tipY: 136,
        bodyX: 214,
        bodyY: 104,
        backX: 254,
        backY: 112,
      },
      end: {
        tipX: 156,
        tipY: 134,
        bodyX: 200,
        bodyY: 120,
        backX: 252,
        backY: 138,
      },
      jawOpen: 0.34,
      endJawOpen: 0.44,
      lipRound: 0.62,
      endLipRound: 0.3,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.14,
      placeX: 207,
      placeY: 112,
      placeLabel: "Môi mở dần từ /ʊ/ về trung tâm /ə/",
      phases: [
        "Tròn nhẹ môi ở khẩu hình /ʊ/",
        "Thả lỏng môi và đưa lưỡi vào trung tâm",
        "Kết thúc nhẹ nhàng bằng âm /ə/",
      ],
    },
  },
  {
    id: "oi",
    symbol: "ɔɪ",
    group: "diphthong",
    category: "Nguyên âm đôi · Lướt lên /ɪ/",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "boy", ipa: "/bɔɪ/", meaning: "cậu bé" },
    examples: [
      { word: "boy", ipa: "/bɔɪ/", meaning: "cậu bé", highlight: "oy" },
      {
        word: "choice",
        ipa: "/tʃɔɪs/",
        meaning: "sự lựa chọn",
        highlight: "oi",
      },
      {
        word: "enjoy",
        ipa: "/ɪnˈdʒɔɪ/",
        meaning: "tận hưởng",
        highlight: "oy",
      },
      { word: "voice", ipa: "/vɔɪs/", meaning: "giọng nói", highlight: "oi" },
    ],
    spellings: ["oi (oil, point, noisy)", "oy (boy, toy, enjoy)"],
    steps: [
      "Bắt đầu bằng môi tròn mở vừa ở âm /ɔː/, lưỡi lùi về phía sau.",
      "Nhanh chóng trải rộng môi và đẩy lưỡi tiến lên phía trước về vị trí /ɪ/.",
      "Nhấn rõ nhịp đầu rồi lướt mềm về cuối.",
    ],
    viTip:
      "Khá gần vần “oi” tiếng Việt — chỉ cần tròn môi rõ hơn một chút ở lúc mở đầu để âm vang và dày hơn.",
    bbcQuery: "diphthong boy",
    mouth: {
      start: {
        tipX: 170,
        tipY: 142,
        bodyX: 224,
        bodyY: 120,
        backX: 256,
        backY: 128,
      },
      end: {
        tipX: 146,
        tipY: 124,
        bodyX: 180,
        bodyY: 100,
        backX: 248,
        backY: 134,
      },
      jawOpen: 0.56,
      endJawOpen: 0.3,
      lipRound: 0.78,
      endLipRound: 0.16,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.15,
      placeX: 202,
      placeY: 112,
      placeLabel: "Môi tròn /ɔ/ trải rộng trượt lên /ɪ/",
      phases: [
        "Tròn môi rõ ở khẩu hình /ɔ/",
        "Trải môi và đẩy thân lưỡi tiến lên trước",
        "Khép gọn về âm ngắn /ɪ/",
      ],
    },
  },
  {
    id: "ou",
    symbol: "əʊ",
    group: "diphthong",
    category: "Nguyên âm đôi · Lướt về /ʊ/",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    anchor: { word: "show", ipa: "/ʃəʊ/", meaning: "chỉ ra, buổi diễn" },
    examples: [
      {
        word: "show",
        ipa: "/ʃəʊ/",
        meaning: "trình chiếu, chỉ ra",
        highlight: "ow",
      },
      { word: "go", ipa: "/ɡəʊ/", meaning: "đi", highlight: "o" },
      { word: "focus", ipa: "/ˈfəʊkəs/", meaning: "tập trung", highlight: "o" },
      {
        word: "although",
        ipa: "/ɔːlˈðəʊ/",
        meaning: "mặc dù",
        highlight: "ough",
      },
    ],
    spellings: [
      "o_e (home, phone, note)",
      "oa (boat, road)",
      "ow (know, slow)",
      "o (go, open)",
    ],
    steps: [
      "Bắt đầu từ vị trí thả lỏng ở giữa khoang miệng (/ə/), KHÔNG chu tròn môi ngay.",
      "Từ từ thu nhỏ và chu tròn hai môi về khẩu hình âm /ʊ/ ở nửa sau.",
      "Nghe như âm “ơ-u” mềm (hoặc “âu” nhẹ) nối liền một hơi.",
    ],
    viTip:
      "Người Việt rất hay đọc /əʊ/ thành chữ “ô” đứng yên (“go” thành “gô”, “home” thành “hôm”). Hãy cho môi khép tròn dần ở cuối để ra đúng chất tiếng Anh!",
    bbcQuery: "diphthong show",
    mouth: {
      start: {
        tipX: 156,
        tipY: 134,
        bodyX: 200,
        bodyY: 120,
        backX: 252,
        backY: 138,
      },
      end: {
        tipX: 164,
        tipY: 136,
        bodyX: 216,
        bodyY: 102,
        backX: 254,
        backY: 112,
      },
      jawOpen: 0.46,
      endJawOpen: 0.28,
      lipRound: 0.28,
      endLipRound: 0.78,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.15,
      placeX: 208,
      placeY: 112,
      placeLabel: "Từ giữa /ə/ thu môi tròn dần sang /ʊ/",
      phases: [
        "Bắt đầu thả lỏng ở giữa khoang miệng /ə/",
        "Lùi nhẹ lưỡi và bắt đầu thu tròn môi",
        "Khép tròn môi gọn ở âm /ʊ/",
      ],
    },
  },
  {
    id: "ea",
    symbol: "eə",
    group: "diphthong",
    category: "Nguyên âm đôi · Lướt về /ə/",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "hair", ipa: "/heə/", meaning: "mái tóc" },
    examples: [
      { word: "hair", ipa: "/heə/", meaning: "mái tóc", highlight: "air" },
      { word: "share", ipa: "/ʃeə/", meaning: "chia sẻ", highlight: "are" },
      {
        word: "careful",
        ipa: "/ˈkeəfl/",
        meaning: "cẩn thận",
        highlight: "are",
      },
      { word: "wear", ipa: "/weə/", meaning: "mặc, đeo", highlight: "ear" },
    ],
    spellings: [
      "air (chair, pair, fair)",
      "are (care, share)",
      "ear / ere (wear, bear, where)",
    ],
    steps: [
      "Mở hàm rộng hơn âm /e/ một chút, môi mở tự nhiên không tròn.",
      "Bắt đầu ở khẩu hình /e/ rồi lướt êm lưỡi vào trung tâm /ə/.",
      "Giữ hai nhịp gắn chặt trong một âm tiết duy nhất.",
    ],
    viTip:
      "Chú ý đừng nhầm nhóm “ear”: “wear, bear, pear” đọc /eə/, còn “hear, near, dear” lại đọc /ɪə/.",
    bbcQuery: "diphthong hair",
    mouth: {
      start: {
        tipX: 138,
        tipY: 136,
        bodyX: 176,
        bodyY: 122,
        backX: 248,
        backY: 140,
      },
      end: {
        tipX: 156,
        tipY: 134,
        bodyX: 200,
        bodyY: 120,
        backX: 252,
        backY: 138,
      },
      jawOpen: 0.62,
      endJawOpen: 0.44,
      lipRound: 0.16,
      endLipRound: 0.28,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.14,
      placeX: 188,
      placeY: 122,
      placeLabel: "Mở rộng /e/ rồi lướt êm vào giữa /ə/",
      phases: [
        "Mở hàm hơi rộng ở khẩu hình /e/",
        "Lưỡi rút nhẹ vào giữa khoang miệng",
        "Thả nhẹ cuối hơi bằng âm /ə/",
      ],
    },
  },
  {
    id: "ai",
    symbol: "aɪ",
    group: "diphthong",
    category: "Nguyên âm đôi · Lướt lên /ɪ/",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "my", ipa: "/maɪ/", meaning: "của tôi" },
    examples: [
      { word: "my", ipa: "/maɪ/", meaning: "của tôi", highlight: "y" },
      { word: "time", ipa: "/taɪm/", meaning: "thời gian", highlight: "i" },
      { word: "try", ipa: "/traɪ/", meaning: "cố gắng", highlight: "y" },
      {
        word: "decide",
        ipa: "/dɪˈsaɪd/",
        meaning: "quyết định",
        highlight: "i",
      },
    ],
    spellings: [
      "i_e (like, time, life)",
      "y (my, try, sky)",
      "igh (night, right, high)",
      "ie (tie, die)",
    ],
    steps: [
      "Mở rộng hàm dưới ở khẩu hình /a/, lưỡi nằm thấp thoải mái.",
      "Đóng dần hàm lên và đẩy thân lưỡi trượt cao về phía trước sang /ɪ/.",
      "Giữ phần đầu mạnh và rõ, phần sau nâng nhẹ tự nhiên.",
    ],
    viTip:
      "Gần giống vần “ai” tiếng Việt — chỉ cần nhớ vẫn đọc rõ phụ âm cuối đi sau nó (ví dụ “like” có /k/, “time” khép môi /m/, “five” có /v/).",
    bbcQuery: "diphthong my",
    mouth: {
      start: {
        tipX: 152,
        tipY: 148,
        bodyX: 196,
        bodyY: 144,
        backX: 252,
        backY: 148,
      },
      end: {
        tipX: 146,
        tipY: 124,
        bodyX: 180,
        bodyY: 100,
        backX: 248,
        backY: 134,
      },
      jawOpen: 0.86,
      endJawOpen: 0.3,
      lipRound: 0.16,
      endLipRound: 0.16,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.15,
      placeX: 188,
      placeY: 122,
      placeLabel: "Hàm mở rộng /a/ rồi khép trượt lên /ɪ/",
      phases: [
        "Hạ hàm mở rộng cho âm đầu /a/",
        "Nâng hàm dần, đẩy lưỡi lên phía trước",
        "Chốt nhẹ nhàng ở vị trí /ɪ/",
      ],
    },
  },
  {
    id: "au",
    symbol: "aʊ",
    group: "diphthong",
    category: "Nguyên âm đôi · Lướt về /ʊ/",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "cow", ipa: "/kaʊ/", meaning: "con bò" },
    examples: [
      { word: "cow", ipa: "/kaʊ/", meaning: "con bò", highlight: "ow" },
      { word: "house", ipa: "/haʊs/", meaning: "ngôi nhà", highlight: "ou" },
      {
        word: "around",
        ipa: "/əˈraʊnd/",
        meaning: "xung quanh",
        highlight: "ou",
      },
      { word: "allow", ipa: "/əˈlaʊ/", meaning: "cho phép", highlight: "ow" },
    ],
    spellings: ["ou (out, house, sound, mouth)", "ow (now, how, town, down)"],
    steps: [
      "Mở rộng hàm dưới ở âm /a/, môi mở tự nhiên.",
      "Khép dần hàm và thu tròn hai môi về khẩu hình âm /ʊ/.",
      "Lướt mượt trong một hơi như “ao” nhưng môi khép tròn rõ ở cuối.",
    ],
    viTip:
      "Đừng bỏ quên pha tròn môi ở cuối — nếu mở miệng giữ nguyên sẽ nghe hơi bẹt. Với từ như “house” hay “mouth”, nhớ phát nốt âm cuối /s/ hoặc /θ/.",
    bbcQuery: "diphthong cow",
    mouth: {
      start: {
        tipX: 156,
        tipY: 148,
        bodyX: 202,
        bodyY: 144,
        backX: 252,
        backY: 148,
      },
      end: {
        tipX: 164,
        tipY: 136,
        bodyX: 216,
        bodyY: 104,
        backX: 254,
        backY: 114,
      },
      jawOpen: 0.86,
      endJawOpen: 0.3,
      lipRound: 0.18,
      endLipRound: 0.78,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.16,
      placeX: 208,
      placeY: 124,
      placeLabel: "Mở rộng /a/ rồi thu tròn môi sang /ʊ/",
      phases: [
        "Hạ hàm rộng bắt đầu ở âm /a/",
        "Nâng hàm và bắt đầu thu tròn hai môi",
        "Khép tròn môi mượt ở âm /ʊ/",
      ],
    },
  },

  // ─────────────────── 24 CONSONANTS (8 × 3) ───────────────────
  // Row 1: Plosives & Affricates (4 voiceless/voiced pairs)
  {
    id: "p",
    symbol: "p",
    group: "consonant",
    category: "Phụ âm bật hơi · Vô thanh",
    voiced: false,
    longVowel: false,
    trickyForVi: true,
    pairId: "b",
    anchor: { word: "pea", ipa: "/piː/", meaning: "hạt đậu" },
    examples: [
      { word: "pea", ipa: "/piː/", meaning: "hạt đậu", highlight: "p" },
      { word: "paper", ipa: "/ˈpeɪpə/", meaning: "tờ giấy", highlight: "p" },
      { word: "plan", ipa: "/plæn/", meaning: "kế hoạch", highlight: "p" },
      { word: "helpful", ipa: "/ˈhelpfl/", meaning: "hữu ích", highlight: "p" },
    ],
    spellings: ["p (pen, open, stop)", "pp (happy, apple, support)"],
    steps: [
      "Mím chặt hai môi trên và môi dưới để chặn toàn bộ luồng hơi bên trong.",
      "Nâng nắp chắn mũi đóng lối lên mũi, giữ dây thanh hoàn toàn ĐỨNG YÊN.",
      "Bật mở hai môi thật dứt khoát để luồng gió thoát ra mạnh (làm bay tờ giấy trước miệng!).",
    ],
    viTip:
      "Chữ “p” tiếng Việt (như “pin”) không bật gió, nên người Việt đọc “pea / park” rất dễ bị người bản xứ nghe nhầm thành “bee / bark”. Thử cầm tờ giấy trước miệng: đọc /p/ tờ giấy PHẢI rung mạnh!",
    bbcQuery: "consonant p pea",
    mouth: {
      start: {
        tipX: 152,
        tipY: 136,
        bodyX: 196,
        bodyY: 128,
        backX: 250,
        backY: 138,
      },
      end: {
        tipX: 152,
        tipY: 138,
        bodyX: 196,
        bodyY: 130,
        backX: 250,
        backY: 140,
      },
      jawOpen: 0.14,
      endJawOpen: 0.44,
      lipRound: 0.3,
      lipClosed: true,
      velumOpen: false,
      airflow: "plosive",
      paperMove: 0.96,
      placeX: 112,
      placeY: 124,
      placeLabel: "Hai môi mím kín · bật luồng hơi mạnh",
      phases: [
        "Mím kín hai môi, nén hơi bên trong khoang miệng",
        "Dây thanh đứng yên, áp suất hơi tăng lên",
        "Bật mở hai môi: luồng hơi đẩy tờ giấy rung mạnh!",
      ],
    },
  },
  {
    id: "b",
    symbol: "b",
    group: "consonant",
    category: "Phụ âm bật · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    pairId: "p",
    anchor: { word: "boat", ipa: "/bəʊt/", meaning: "con thuyền" },
    examples: [
      { word: "boat", ipa: "/bəʊt/", meaning: "con thuyền", highlight: "b" },
      { word: "busy", ipa: "/ˈbɪzi/", meaning: "bận rộn", highlight: "b" },
      { word: "habit", ipa: "/ˈhæbɪt/", meaning: "thói quen", highlight: "b" },
      { word: "job", ipa: "/dʒɒb/", meaning: "công việc", highlight: "b" },
    ],
    spellings: ["b (book, table, job)", "bb (hobby, rubber)"],
    steps: [
      "Mím kín hai môi giống hệt khẩu hình của /p/.",
      "Đặt tay lên cổ họng: rung dây thanh ngay khi mở môi.",
      "Bật môi nhẹ hơn /p/ rất nhiều — tờ giấy trước miệng gần như không bay.",
    ],
    viTip:
      "Khẩu hình y hệt /p/ nhưng dây thanh rung và KHÔNG bật luồng hơi mạnh. Lưu ý âm /b/ ở cuối từ như “job, club” vẫn phải mím nhẹ môi chứ đừng nuốt mất.",
    bbcQuery: "consonant b boat",
    mouth: {
      start: {
        tipX: 152,
        tipY: 136,
        bodyX: 196,
        bodyY: 128,
        backX: 250,
        backY: 138,
      },
      end: {
        tipX: 152,
        tipY: 138,
        bodyX: 196,
        bodyY: 130,
        backX: 250,
        backY: 140,
      },
      jawOpen: 0.14,
      endJawOpen: 0.42,
      lipRound: 0.3,
      lipClosed: true,
      velumOpen: false,
      airflow: "plosive",
      paperMove: 0.2,
      placeX: 112,
      placeY: 124,
      placeLabel: "Hai môi mím kín · rung dây thanh nhẹ",
      phases: [
        "Mím kín hai môi giống khẩu hình /p/",
        "Dây thanh ở cổ họng bắt đầu rung lên",
        "Mở môi nhẹ nhàng: hơi thoát êm, giấy đứng yên",
      ],
    },
  },
  {
    id: "t",
    symbol: "t",
    group: "consonant",
    category: "Phụ âm bật hơi · Vô thanh",
    voiced: false,
    longVowel: false,
    trickyForVi: false,
    pairId: "d",
    anchor: { word: "tea", ipa: "/tiː/", meaning: "trà" },
    examples: [
      { word: "tea", ipa: "/tiː/", meaning: "trà", highlight: "t" },
      { word: "topic", ipa: "/ˈtɒpɪk/", meaning: "chủ đề", highlight: "t" },
      {
        word: "student",
        ipa: "/ˈstjuːdənt/",
        meaning: "sinh viên",
        highlight: "t",
      },
      {
        word: "finished",
        ipa: "/ˈfɪnɪʃt/",
        meaning: "đã hoàn thành",
        highlight: "ed",
      },
    ],
    spellings: [
      "t (time, city, cat)",
      "tt (better, letter)",
      "-ed sau âm vô thanh (worked, watched)",
    ],
    steps: [
      "Đặt đầu lưỡi ấn kín vào chân răng cửa trên (KHÔNG chạm vào mặt răng).",
      "Giữ dây thanh đứng yên hoàn toàn, nén hơi sau đầu lưỡi.",
      "Hạ nhanh đầu lưỡi để bật ra luồng hơi sắc, gọn.",
    ],
    viTip:
      "Khác chữ “t” tiếng Việt ở 2 chỗ: đầu lưỡi đặt lùi lên chân răng trên (chứ không tì sát mặt răng) và bật hơi gió rõ khi đứng đầu từ (“tea, time”) hoặc cuối từ (“cat, night”).",
    bbcQuery: "consonant t tea",
    mouth: {
      start: {
        tipX: 134,
        tipY: 94,
        bodyX: 178,
        bodyY: 114,
        backX: 248,
        backY: 136,
      },
      end: {
        tipX: 142,
        tipY: 122,
        bodyX: 184,
        bodyY: 124,
        backX: 248,
        backY: 138,
      },
      jawOpen: 0.28,
      endJawOpen: 0.44,
      lipRound: 0.24,
      velumOpen: false,
      airflow: "plosive",
      paperMove: 0.88,
      placeX: 136,
      placeY: 92,
      placeLabel: "Đầu lưỡi chặn chân răng trên · bật hơi sắc",
      phases: [
        "Đầu lưỡi ấn kín vào chân răng trên",
        "Nén hơi phía sau lưỡi, dây thanh đứng yên",
        "Hạ bật đầu lưỡi: luồng hơi thoát mạnh ra ngoài",
      ],
    },
  },
  {
    id: "d",
    symbol: "d",
    group: "consonant",
    category: "Phụ âm bật · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    pairId: "t",
    anchor: { word: "dog", ipa: "/dɒɡ/", meaning: "con chó" },
    examples: [
      { word: "dog", ipa: "/dɒɡ/", meaning: "con chó", highlight: "d" },
      { word: "daily", ipa: "/ˈdeɪli/", meaning: "hằng ngày", highlight: "d" },
      {
        word: "decide",
        ipa: "/dɪˈsaɪd/",
        meaning: "quyết định",
        highlight: "d",
      },
      { word: "played", ipa: "/pleɪd/", meaning: "đã chơi", highlight: "ed" },
    ],
    spellings: [
      "d (day, study, good)",
      "dd (middle, address)",
      "-ed sau âm hữu thanh (lived, called)",
    ],
    steps: [
      "Đặt đầu lưỡi chạm chân răng cửa trên giống hệt /t/.",
      "Rung dây thanh ở cổ họng (sờ tay lên cổ sẽ cảm thấy rung rõ).",
      "Hạ đầu lưỡi nhẹ nhàng, ít hơi gió bật ra ngoài.",
    ],
    viTip:
      "Đừng bỏ quên âm /d/ cuối từ — đặc biệt đuôi quá khứ “-ed” như “lived, learned, studied” giúp bài Nói VSTEP ghi điểm ngữ pháp và phát âm rõ rệt.",
    bbcQuery: "consonant d dog",
    mouth: {
      start: {
        tipX: 134,
        tipY: 94,
        bodyX: 178,
        bodyY: 114,
        backX: 248,
        backY: 136,
      },
      end: {
        tipX: 142,
        tipY: 122,
        bodyX: 184,
        bodyY: 124,
        backX: 248,
        backY: 138,
      },
      jawOpen: 0.28,
      endJawOpen: 0.42,
      lipRound: 0.24,
      velumOpen: false,
      airflow: "plosive",
      paperMove: 0.2,
      placeX: 136,
      placeY: 92,
      placeLabel: "Đầu lưỡi chạm chân răng trên · rung dây thanh",
      phases: [
        "Đặt đầu lưỡi chạm chân răng trên",
        "Rung dây thanh ở cổ họng trước khi mở",
        "Hạ đầu lưỡi thả âm /d/ êm, không bật hơi mạnh",
      ],
    },
  },
  {
    id: "tsh",
    symbol: "tʃ",
    group: "consonant",
    category: "Phụ âm tắc-xát · Vô thanh",
    voiced: false,
    longVowel: false,
    trickyForVi: true,
    pairId: "dzh",
    anchor: { word: "cheese", ipa: "/tʃiːz/", meaning: "phô mai" },
    examples: [
      { word: "cheese", ipa: "/tʃiːz/", meaning: "phô mai", highlight: "ch" },
      { word: "check", ipa: "/tʃek/", meaning: "kiểm tra", highlight: "ch" },
      {
        word: "future",
        ipa: "/ˈfjuːtʃə/",
        meaning: "tương lai",
        highlight: "t",
      },
      { word: "watch", ipa: "/wɒtʃ/", meaning: "xem", highlight: "tch" },
    ],
    spellings: [
      "ch (chair, cheap, teacher)",
      "tch (match, kitchen)",
      "t + ure (picture, nature)",
    ],
    steps: [
      "Chu tròn hai môi về phía trước giống chuẩn bị nói âm /ʃ/.",
      "Chặn hơi bằng đầu và mặt lưỡi ép sát phía sau chân răng trên, dây thanh đứng yên.",
      "Bật mở lưỡi để hơi ma sát thoát mạnh ra ngoài — mạnh và sắc hơn chữ “ch” tiếng Việt.",
    ],
    viTip:
      "Chữ “ch” tiếng Việt không chu môi và không bật hơi, nên đọc “cheap” dễ nhầm với “sheep”. Nhớ combo 2 bước: CHU MÔI + BẬT HƠI SẮC (giấy rung mạnh!).",
    bbcQuery: "consonant tsh cheese",
    mouth: {
      start: {
        tipX: 142,
        tipY: 92,
        bodyX: 174,
        bodyY: 94,
        backX: 246,
        backY: 134,
      },
      end: {
        tipX: 146,
        tipY: 104,
        bodyX: 178,
        bodyY: 100,
        backX: 246,
        backY: 136,
      },
      jawOpen: 0.26,
      endJawOpen: 0.34,
      lipRound: 0.86,
      velumOpen: false,
      airflow: "affricate",
      paperMove: 0.84,
      placeX: 148,
      placeY: 92,
      placeLabel: "Chặn sau chân răng trên · chu môi bật xát",
      phases: [
        "Chu môi tròn, mặt lưỡi chặn kín sau chân răng trên",
        "Nén hơi không rung cổ họng",
        "Bật nhẹ lưỡi tạo luồng hơi xát sắc mạnh",
      ],
    },
  },
  {
    id: "dzh",
    symbol: "dʒ",
    group: "consonant",
    category: "Phụ âm tắc-xát · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    pairId: "tsh",
    anchor: { word: "June", ipa: "/dʒuːn/", meaning: "tháng Sáu" },
    examples: [
      { word: "June", ipa: "/dʒuːn/", meaning: "tháng Sáu", highlight: "J" },
      { word: "job", ipa: "/dʒɒb/", meaning: "công việc", highlight: "j" },
      {
        word: "language",
        ipa: "/ˈlæŋɡwɪdʒ/",
        meaning: "ngôn ngữ",
        highlight: "ge",
      },
      { word: "suggest", ipa: "/səˈdʒest/", meaning: "gợi ý", highlight: "g" },
    ],
    spellings: [
      "j (job, enjoy, journey)",
      "g trước e/i/y (page, gym, large)",
      "dge (bridge, knowledge)",
    ],
    steps: [
      "Chu tròn hai môi và đặt lưỡi chặn sau chân răng trên y hệt khẩu hình /tʃ/.",
      "Rung mạnh dây thanh ở cổ họng ngay lúc bật mở lưỡi.",
      "Hơi thoát ra vừa phải, dày giọng (đặc biệt nhớ đọc rõ âm này ở cuối từ như “page, college”).",
    ],
    viTip:
      "Người Việt hay đọc “job” thành “dóp” hoặc “chóp”. Hãy đặt khẩu hình chu môi y hệt /tʃ/ rồi rung cổ họng thật rõ!",
    bbcQuery: "consonant dzh June",
    mouth: {
      start: {
        tipX: 142,
        tipY: 92,
        bodyX: 174,
        bodyY: 94,
        backX: 246,
        backY: 134,
      },
      end: {
        tipX: 146,
        tipY: 104,
        bodyX: 178,
        bodyY: 100,
        backX: 246,
        backY: 136,
      },
      jawOpen: 0.26,
      endJawOpen: 0.34,
      lipRound: 0.86,
      velumOpen: false,
      airflow: "affricate",
      paperMove: 0.35,
      placeX: 148,
      placeY: 92,
      placeLabel: "Chặn sau chân răng trên · chu môi rung dây thanh",
      phases: [
        "Chu môi tròn, đặt lưỡi chặn sau chân răng trên",
        "Rung dây thanh mạnh ngay tại cổ họng",
        "Mở khe hẹp đẩy âm /dʒ/ dày và vang",
      ],
    },
  },
  {
    id: "k",
    symbol: "k",
    group: "consonant",
    category: "Phụ âm bật hơi · Vô thanh",
    voiced: false,
    longVowel: false,
    trickyForVi: false,
    pairId: "g",
    anchor: { word: "car", ipa: "/kɑː/", meaning: "xe hơi" },
    examples: [
      { word: "car", ipa: "/kɑː/", meaning: "xe hơi", highlight: "c" },
      { word: "keep", ipa: "/kiːp/", meaning: "giữ gìn", highlight: "k" },
      {
        word: "school",
        ipa: "/skuːl/",
        meaning: "trường học",
        highlight: "ch",
      },
      { word: "book", ipa: "/bʊk/", meaning: "quyển sách", highlight: "k" },
    ],
    spellings: [
      "k (key, work)",
      "c (cat, music, coffee)",
      "ck (back, check)",
      "ch / qu (school, quick)",
    ],
    steps: [
      "Nâng phần sau (cuống) lưỡi ép kín lên cuối vòm miệng.",
      "Giữ dây thanh đứng yên, giữ hơi nén phía sau điểm chặn.",
      "Hạ nhanh cuống lưỡi để bật ra một luồng gió rõ nét (nhất là đầu từ như “car, coffee”).",
    ],
    viTip:
      "Chữ “c/k” tiếng Việt không bật gió nên đọc “coat” dễ nghe thành “goat”. Khi /k/ đứng đầu từ nhận trọng âm, hãy bật luồng hơi rõ ra khỏi cổ họng!",
    bbcQuery: "consonant k car",
    mouth: {
      start: {
        tipX: 168,
        tipY: 142,
        bodyX: 224,
        bodyY: 100,
        backX: 248,
        backY: 94,
      },
      end: {
        tipX: 164,
        tipY: 142,
        bodyX: 218,
        bodyY: 122,
        backX: 252,
        backY: 126,
      },
      jawOpen: 0.36,
      endJawOpen: 0.48,
      lipRound: 0.25,
      velumOpen: false,
      airflow: "plosive",
      paperMove: 0.85,
      placeX: 242,
      placeY: 96,
      placeLabel: "Cuống lưỡi chặn cuối vòm miệng · bật hơi mạnh",
      phases: [
        "Nâng cuống lưỡi chặn kín cuối vòm miệng",
        "Nén hơi phía sau cổ họng, dây thanh đứng yên",
        "Hạ bật cuống lưỡi phóng luồng hơi sắc ra ngoài",
      ],
    },
  },
  {
    id: "g",
    symbol: "g",
    group: "consonant",
    category: "Phụ âm bật · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    pairId: "k",
    anchor: { word: "go", ipa: "/ɡəʊ/", meaning: "đi" },
    examples: [
      { word: "go", ipa: "/ɡəʊ/", meaning: "đi", highlight: "g" },
      { word: "garden", ipa: "/ˈɡɑːdn/", meaning: "khu vườn", highlight: "g" },
      { word: "agree", ipa: "/əˈɡriː/", meaning: "đồng ý", highlight: "g" },
      { word: "big", ipa: "/bɪɡ/", meaning: "to lớn", highlight: "g" },
    ],
    spellings: [
      "g (good, great, bag)",
      "gg (egg, bigger)",
      "gu / gh (guest, ghost)",
    ],
    steps: [
      "Nâng cuống lưỡi chạm kín cuối vòm miệng y hệt vị trí của /k/.",
      "Rung dây thanh ở cổ họng ngay khi chuẩn bị mở lưỡi.",
      "Hạ cuống lưỡi êm, không bật gió mạnh.",
    ],
    viTip:
      "Khác với chữ “g” tiếng Việt (vốn là âm xát mềm), /g/ tiếng Anh bật dứt khoát từ cuối vòm miệng và cần đọc nhẹ rõ cả ở cuối từ như “big, bag, dog”.",
    bbcQuery: "consonant g go",
    mouth: {
      start: {
        tipX: 168,
        tipY: 142,
        bodyX: 224,
        bodyY: 100,
        backX: 248,
        backY: 94,
      },
      end: {
        tipX: 164,
        tipY: 142,
        bodyX: 218,
        bodyY: 122,
        backX: 252,
        backY: 126,
      },
      jawOpen: 0.36,
      endJawOpen: 0.46,
      lipRound: 0.25,
      velumOpen: false,
      airflow: "plosive",
      paperMove: 0.22,
      placeX: 242,
      placeY: 96,
      placeLabel: "Cuống lưỡi chạm cuối vòm miệng · rung dây thanh",
      phases: [
        "Nâng cuống lưỡi chạm kín cuối vòm miệng",
        "Rung dây thanh ở cổ họng rõ ràng",
        "Hạ cuống lưỡi thả âm /g/ êm và chắc",
      ],
    },
  },

  // Row 2: Fricatives (4 voiceless/voiced pairs)
  {
    id: "f",
    symbol: "f",
    group: "consonant",
    category: "Phụ âm xát · Vô thanh",
    voiced: false,
    longVowel: false,
    trickyForVi: false,
    pairId: "v",
    anchor: { word: "fly", ipa: "/flaɪ/", meaning: "bay" },
    examples: [
      { word: "fly", ipa: "/flaɪ/", meaning: "bay", highlight: "f" },
      { word: "coffee", ipa: "/ˈkɒfi/", meaning: "cà phê", highlight: "ff" },
      { word: "photo", ipa: "/ˈfəʊtəʊ/", meaning: "bức ảnh", highlight: "ph" },
      { word: "enough", ipa: "/ɪˈnʌf/", meaning: "đủ", highlight: "gh" },
    ],
    spellings: [
      "f (free, safe, life)",
      "ff (office, different)",
      "ph (phone, photo)",
      "gh (laugh, enough)",
    ],
    steps: [
      "Đặt nhẹ cạnh răng cửa hàm trên chạm vào mặt trong môi dưới.",
      "Giữ dây thanh hoàn toàn đứng yên.",
      "Thổi luồng hơi đều đi qua khe hẹp giữa răng trên và môi dưới, nghe tiếng gió “phì” nhẹ.",
    ],
    viTip:
      "Âm “ph” tiếng Việt thường chỉ khép nhẹ môi; trong tiếng Anh hãy để răng cửa trên chạm nhẹ môi dưới rõ ràng, nhất là khi /f/ đứng cuối từ như “life, safe, staff”.",
    bbcQuery: "consonant f fly",
    mouth: {
      start: {
        tipX: 152,
        tipY: 136,
        bodyX: 196,
        bodyY: 128,
        backX: 250,
        backY: 138,
      },
      jawOpen: 0.22,
      lipRound: 0.18,
      labiodental: true,
      velumOpen: false,
      airflow: "fricative",
      paperMove: 0.68,
      placeX: 118,
      placeY: 124,
      placeLabel: "Răng trên chạm môi dưới · thổi hơi xát",
      phases: [
        "Răng cửa trên chạm nhẹ vào môi dưới",
        "Dây thanh đứng yên, giữ khe hở nhỏ",
        "Thổi đều luồng hơi ma sát qua khe răng-môi",
      ],
    },
  },
  {
    id: "v",
    symbol: "v",
    group: "consonant",
    category: "Phụ âm xát · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    pairId: "f",
    anchor: { word: "video", ipa: "/ˈvɪdiəʊ/", meaning: "video" },
    examples: [
      { word: "video", ipa: "/ˈvɪdiəʊ/", meaning: "video", highlight: "v" },
      { word: "visit", ipa: "/ˈvɪzɪt/", meaning: "ghé thăm", highlight: "v" },
      {
        word: "improve",
        ipa: "/ɪmˈpruːv/",
        meaning: "cải thiện",
        highlight: "v",
      },
      { word: "five", ipa: "/faɪv/", meaning: "số năm", highlight: "v" },
    ],
    spellings: ["v (very, travel, live, love)", "f trong “of” (/ɒv/)"],
    steps: [
      "Đặt cạnh răng cửa trên chạm nhẹ môi dưới y hệt âm /f/.",
      "Rung mạnh dây thanh ở cổ họng (môi dưới sẽ thấy tê rung nhẹ).",
      "Đẩy hơi qua khe răng-môi êm và liên tục.",
    ],
    viTip:
      "Người miền Nam đôi khi đọc nhẹ /v/ giống “d” hoặc bỏ quên /v/ cuối từ (“live” thành “li”, “five” thành “phai”). Chạm nhẹ răng trên vào môi dưới và rung cổ là chuẩn ngay!",
    bbcQuery: "consonant v video",
    mouth: {
      start: {
        tipX: 152,
        tipY: 136,
        bodyX: 196,
        bodyY: 128,
        backX: 250,
        backY: 138,
      },
      jawOpen: 0.22,
      lipRound: 0.18,
      labiodental: true,
      velumOpen: false,
      airflow: "fricative",
      paperMove: 0.34,
      placeX: 118,
      placeY: 124,
      placeLabel: "Răng trên chạm môi dưới · rung dây thanh",
      phases: [
        "Răng cửa trên chạm nhẹ vào môi dưới",
        "Rung dây thanh (cảm nhận môi dưới rung nhẹ)",
        "Đẩy luồng hơi xát hữu thanh liên tục",
      ],
    },
  },
  {
    id: "th-voiceless",
    symbol: "θ",
    group: "consonant",
    category: "Phụ âm xát răng · Vô thanh",
    voiced: false,
    longVowel: false,
    trickyForVi: true,
    pairId: "th-voiced",
    anchor: { word: "thin", ipa: "/θɪn/", meaning: "mỏng, gầy" },
    examples: [
      { word: "thin", ipa: "/θɪn/", meaning: "mỏng, gầy", highlight: "th" },
      { word: "think", ipa: "/θɪŋk/", meaning: "suy nghĩ", highlight: "th" },
      { word: "thank", ipa: "/θæŋk/", meaning: "cảm ơn", highlight: "th" },
      { word: "health", ipa: "/helθ/", meaning: "sức khỏe", highlight: "th" },
    ],
    spellings: ["th (think, three, month, bath, birthday, both)"],
    steps: [
      "Đưa đầu lưỡi nhô nhẹ ra kẹp hờ giữa hai hàm răng cửa trên và dưới (KHÔNG cắn chặt).",
      "Giữ dây thanh hoàn toàn đứng yên, nâng nắp chắn mũi đóng lối lên mũi.",
      "Thổi nhẹ một luồng hơi gió êm trượt qua kẽ lưỡi và răng cửa trên.",
    ],
    viTip:
      "Tuyệt đối đừng đọc thành chữ “th” tiếng Việt (bật hơi ở chân răng) hay chữ “s” (“think” biến thành “sink” — chìm tàu!). Chỉ cần thấy đầu lưỡi ló nhẹ giữa hai hàm răng rồi thổi gió là chuẩn 100%.",
    bbcQuery: "consonant th thin",
    mouth: {
      start: {
        tipX: 114,
        tipY: 122,
        bodyX: 168,
        bodyY: 122,
        backX: 244,
        backY: 138,
      },
      jawOpen: 0.24,
      lipRound: 0.18,
      interdental: true,
      velumOpen: false,
      airflow: "fricative",
      paperMove: 0.62,
      placeX: 116,
      placeY: 121,
      placeLabel: "Đầu lưỡi kẹp nhẹ giữa 2 hàm răng · thổi hơi",
      phases: [
        "Đưa đầu lưỡi đặt nhẹ giữa hai hàm răng cửa",
        "Dây thanh đứng yên, giữ kẽ hở mỏng trên đầu lưỡi",
        "Thổi nhẹ luồng gió trượt êm qua kẽ răng-lưỡi",
      ],
    },
  },
  {
    id: "th-voiced",
    symbol: "ð",
    group: "consonant",
    category: "Phụ âm xát răng · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    pairId: "th-voiceless",
    anchor: { word: "this", ipa: "/ðɪs/", meaning: "cái này" },
    examples: [
      { word: "this", ipa: "/ðɪs/", meaning: "cái này", highlight: "th" },
      { word: "there", ipa: "/ðeə/", meaning: "ở đó", highlight: "th" },
      { word: "mother", ipa: "/ˈmʌðə/", meaning: "mẹ", highlight: "th" },
      {
        word: "weather",
        ipa: "/ˈweðə/",
        meaning: "thời tiết",
        highlight: "th",
      },
    ],
    spellings: [
      "th trong từ chức năng (the, this, that, they, with, although, other)",
    ],
    steps: [
      "Đặt đầu lưỡi nhẹ giữa hai hàm răng cửa giống hệt âm /θ/.",
      "Đặt tay lên cổ họng và rung dây thanh thật rõ (đầu lưỡi sẽ thấy hơi tê rung).",
      "Đẩy hơi êm qua khe lưỡi-răng, chuyển nhanh sang nguyên âm kế tiếp.",
    ],
    viTip:
      "Người Việt hay đọc “this, that, they” thành “dít, dát, dây” (đầu lưỡi đập vào chân răng trên). Chỉ cần đẩy đầu lưỡi ra chạm nhẹ cạnh răng cửa rồi rung cổ là “they” lập tức khác hẳn “day”!",
    bbcQuery: "consonant th this",
    mouth: {
      start: {
        tipX: 114,
        tipY: 122,
        bodyX: 168,
        bodyY: 122,
        backX: 244,
        backY: 138,
      },
      jawOpen: 0.24,
      lipRound: 0.18,
      interdental: true,
      velumOpen: false,
      airflow: "fricative",
      paperMove: 0.3,
      placeX: 116,
      placeY: 121,
      placeLabel: "Đầu lưỡi giữa 2 hàm răng · rung dây thanh",
      phases: [
        "Đặt đầu lưỡi nhẹ giữa hai hàm răng cửa",
        "Rung dây thanh rõ ở cổ họng",
        "Hơi rung lướt nhẹ qua kẽ giữa lưỡi và răng trên",
      ],
    },
  },
  {
    id: "s",
    symbol: "s",
    group: "consonant",
    category: "Phụ âm xát · Vô thanh",
    voiced: false,
    longVowel: false,
    trickyForVi: false,
    pairId: "z",
    anchor: { word: "see", ipa: "/siː/", meaning: "nhìn thấy" },
    examples: [
      { word: "see", ipa: "/siː/", meaning: "nhìn thấy", highlight: "s" },
      { word: "study", ipa: "/ˈstʌdi/", meaning: "học tập", highlight: "s" },
      { word: "city", ipa: "/ˈsɪti/", meaning: "thành phố", highlight: "c" },
      {
        word: "nice",
        ipa: "/naɪs/",
        meaning: "tốt, dễ thương",
        highlight: "ce",
      },
    ],
    spellings: [
      "s (sun, bus, listen)",
      "ss (class, address)",
      "c trước e/i/y (city, nice, place)",
    ],
    steps: [
      "Khép gần hai hàm răng, kéo nhẹ môi giống mỉm cười (KHÔNG chu môi).",
      "Đưa đầu lưỡi lên rất sát chân răng trên nhưng chừa rãnh hẹp ở giữa.",
      "Giữ dây thanh đứng yên, thổi luồng hơi sắc và mảnh nghe “xì” rõ.",
    ],
    viTip:
      "Đừng bỏ quên âm /s/ cuối danh từ số nhiều và động từ ngôi thứ 3 (“works, books, students”) — đây là lỗi phổ biến nhất làm giảm điểm Nói VSTEP.",
    bbcQuery: "consonant s see",
    mouth: {
      start: {
        tipX: 135,
        tipY: 100,
        bodyX: 176,
        bodyY: 112,
        backX: 248,
        backY: 136,
      },
      jawOpen: 0.18,
      lipRound: 0.08,
      velumOpen: false,
      airflow: "fricative",
      paperMove: 0.64,
      placeX: 136,
      placeY: 98,
      placeLabel: "Khe hẹp tại chân răng trên · môi mở cười · tiếng gió sắc",
      phases: [
        "Khép gần hai hàm răng, môi hơi kéo ngang",
        "Đầu lưỡi áp sát chân răng trên tạo rãnh hẹp ở giữa",
        "Dây thanh đứng yên, thổi luồng hơi gió sắc /s/",
      ],
    },
  },
  {
    id: "z",
    symbol: "z",
    group: "consonant",
    category: "Phụ âm xát · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    pairId: "s",
    anchor: { word: "zoo", ipa: "/zuː/", meaning: "sở thú" },
    examples: [
      { word: "zoo", ipa: "/zuː/", meaning: "sở thú", highlight: "z" },
      { word: "easy", ipa: "/ˈiːzi/", meaning: "dễ dàng", highlight: "s" },
      { word: "busy", ipa: "/ˈbɪzi/", meaning: "bận rộn", highlight: "s" },
      {
        word: "friends",
        ipa: "/frendz/",
        meaning: "những người bạn",
        highlight: "s",
      },
    ],
    spellings: [
      "z / zz (zoo, size, jazz)",
      "s giữa hai nguyên âm hoặc cuối từ hữu thanh (music, is, days)",
    ],
    steps: [
      "Giữ răng, môi và đầu lưỡi ở đúng vị trí của âm /s/.",
      "Bật rung dây thanh ở cổ họng tạo tiếng vo ve giống tiếng ong bay “zzz”.",
      "Giữ luồng hơi đều và êm hơn /s/.",
    ],
    viTip:
      "Rất nhiều chữ viết là “s” nhưng đọc là /z/ như “is, easy, busy, music, please, friends”. Cảm nhận cổ họng rung lên để tách biệt “eyes” (/aɪz/) với “ice” (/aɪs/).",
    bbcQuery: "consonant z zoo",
    mouth: {
      start: {
        tipX: 135,
        tipY: 100,
        bodyX: 176,
        bodyY: 112,
        backX: 248,
        backY: 136,
      },
      jawOpen: 0.18,
      lipRound: 0.08,
      velumOpen: false,
      airflow: "fricative",
      paperMove: 0.34,
      placeX: 136,
      placeY: 98,
      placeLabel: "Khe hẹp tại chân răng trên · rung dây thanh vo ve",
      phases: [
        "Giữ răng và đầu lưỡi sát chân răng trên như /s/",
        "Rung dây thanh tạo tiếng “zzz” như ong bay",
        "Đẩy luồng hơi xát hữu thanh đều đặn",
      ],
    },
  },
  {
    id: "sh",
    symbol: "ʃ",
    group: "consonant",
    category: "Phụ âm xát · Vô thanh",
    voiced: false,
    longVowel: false,
    trickyForVi: true,
    pairId: "zh",
    anchor: { word: "shall", ipa: "/ʃæl/", meaning: "sẽ" },
    examples: [
      { word: "she", ipa: "/ʃiː/", meaning: "cô ấy", highlight: "sh" },
      { word: "share", ipa: "/ʃeə/", meaning: "chia sẻ", highlight: "sh" },
      {
        word: "finish",
        ipa: "/ˈfɪnɪʃ/",
        meaning: "hoàn thành",
        highlight: "sh",
      },
      { word: "station", ipa: "/ˈsteɪʃn/", meaning: "nhà ga", highlight: "ti" },
    ],
    spellings: [
      "sh (shop, English, wish)",
      "ti / ci / si (nation, social, session)",
      "s (sure, sugar)",
    ],
    steps: [
      "Chu tròn hai môi nhô rõ về phía trước như động tác ra hiệu “suỵt!” giữ im lặng.",
      "Kéo đầu lưỡi lùi nhẹ ra sau chân răng trên, nâng mặt lưỡi gần vòm miệng.",
      "Dây thanh đứng yên, thổi luồng hơi rộng và êm đi qua kẽ lưỡi.",
    ],
    viTip:
      "Người Việt hay đọc /ʃ/ không chu môi nên “she” (cô ấy) biến thành “see” (nhìn) và “short” thành “sort”. Mẹo siêu dễ nhớ: cứ thấy /ʃ/ là CHU MÔI “suỵt!”.",
    bbcQuery: "consonant sh shall",
    mouth: {
      start: {
        tipX: 146,
        tipY: 102,
        bodyX: 178,
        bodyY: 98,
        backX: 246,
        backY: 136,
      },
      jawOpen: 0.24,
      lipRound: 0.88,
      velumOpen: false,
      airflow: "fricative",
      paperMove: 0.72,
      placeX: 152,
      placeY: 98,
      placeLabel: "Lưỡi lùi sau chân răng trên · môi chu tròn “suỵt!”",
      phases: [
        "Chu tròn hai môi nhô về phía trước",
        "Đưa mặt lưỡi nâng sát sau chân răng trên",
        "Dây thanh đứng yên, thổi hơi rộng êm “shhh”",
      ],
    },
  },
  {
    id: "zh",
    symbol: "ʒ",
    group: "consonant",
    category: "Phụ âm xát · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    pairId: "sh",
    anchor: { word: "vision", ipa: "/ˈvɪʒn/", meaning: "tầm nhìn" },
    examples: [
      { word: "vision", ipa: "/ˈvɪʒn/", meaning: "tầm nhìn", highlight: "si" },
      {
        word: "usually",
        ipa: "/ˈjuːʒuəli/",
        meaning: "thường xuyên",
        highlight: "s",
      },
      {
        word: "decision",
        ipa: "/dɪˈsɪʒn/",
        meaning: "quyết định",
        highlight: "si",
      },
      {
        word: "pleasure",
        ipa: "/ˈpleʒə/",
        meaning: "niềm vui",
        highlight: "s",
      },
    ],
    spellings: [
      "s + ure (measure, treasure, pleasure)",
      "si + on (television, decision)",
      "su (usually, casual)",
    ],
    steps: [
      "Chu tròn hai môi và đặt lưỡi sau chân răng trên y hệt khẩu hình âm /ʃ/.",
      "Đặt tay lên cổ họng và rung dây thanh thật rõ.",
      "Đẩy luồng hơi xát trầm, ấm và mượt (không chặn bật như /dʒ/).",
    ],
    viTip:
      "Tiếng Việt không có âm này nên các từ rất hay dùng trong VSTEP Speaking như “usually, decision, television” thường bị đọc sai thành “d” hoặc “s”. Hãy bắt đầu từ tiếng “suỵt” (/ʃ/) rồi bật rung cổ họng!",
    bbcQuery: "consonant zh vision",
    mouth: {
      start: {
        tipX: 146,
        tipY: 102,
        bodyX: 178,
        bodyY: 98,
        backX: 246,
        backY: 136,
      },
      jawOpen: 0.24,
      lipRound: 0.88,
      velumOpen: false,
      airflow: "fricative",
      paperMove: 0.36,
      placeX: 152,
      placeY: 98,
      placeLabel: "Chu môi sau chân răng trên · rung dây thanh trầm",
      phases: [
        "Chu môi tròn và nâng lưỡi sau chân răng trên như /ʃ/",
        "Rung dây thanh ở cổ họng rõ ràng",
        "Đẩy luồng hơi xát mềm, vang và liên tục",
      ],
    },
  },

  // Row 3: Nasals, Glottal & Approximants (m, n, ŋ, h, l, r, w, j)
  {
    id: "m",
    symbol: "m",
    group: "consonant",
    category: "Phụ âm mũi · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "man", ipa: "/mæn/", meaning: "người đàn ông" },
    examples: [
      { word: "man", ipa: "/mæn/", meaning: "người đàn ông", highlight: "m" },
      {
        word: "morning",
        ipa: "/ˈmɔːnɪŋ/",
        meaning: "buổi sáng",
        highlight: "m",
      },
      { word: "time", ipa: "/taɪm/", meaning: "thời gian", highlight: "m" },
      { word: "calm", ipa: "/kɑːm/", meaning: "bình tĩnh", highlight: "m" },
    ],
    spellings: [
      "m (make, home, exam)",
      "mm (summer, common)",
      "mb / mn (climb, autumn)",
    ],
    steps: [
      "Khép nhẹ nhưng kín cả hai môi trên và dưới.",
      "Hạ nắp chắn mũi để mở lối thông lên khoang mũi.",
      "Rung dây thanh và đẩy toàn bộ luồng hơi vang đi qua đường mũi.",
    ],
    viTip:
      "Dễ với người Việt — chỉ cần chú ý khép hẳn môi khi /m/ ở cuối từ như “time, exam, home” để không nghe thành /n/ (“tine”).",
    bbcQuery: "consonant m man",
    mouth: {
      start: {
        tipX: 152,
        tipY: 136,
        bodyX: 196,
        bodyY: 128,
        backX: 250,
        backY: 138,
      },
      jawOpen: 0.14,
      lipRound: 0.28,
      lipClosed: true,
      velumOpen: true,
      airflow: "nasal",
      paperMove: 0.14,
      placeX: 112,
      placeY: 124,
      placeLabel: "Hai môi khép kín · nắp chắn mũi hạ: hơi lên mũi",
      phases: [
        "Khép kín hai môi chặn đường hơi qua miệng",
        "Nắp chắn mũi hạ xuống mở lối thông lên mũi",
        "Rung dây thanh, luồng âm vang đi qua mũi",
      ],
    },
  },
  {
    id: "n",
    symbol: "n",
    group: "consonant",
    category: "Phụ âm mũi · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "now", ipa: "/naʊ/", meaning: "bây giờ" },
    examples: [
      { word: "now", ipa: "/naʊ/", meaning: "bây giờ", highlight: "n" },
      { word: "note", ipa: "/nəʊt/", meaning: "ghi chú", highlight: "n" },
      {
        word: "online",
        ipa: "/ˌɒnˈlaɪn/",
        meaning: "trực tuyến",
        highlight: "n",
      },
      { word: "know", ipa: "/nəʊ/", meaning: "biết", highlight: "kn" },
    ],
    spellings: [
      "n (name, plan, green)",
      "nn (dinner, funny)",
      "kn (know, knee)",
    ],
    steps: [
      "Mở nhẹ môi, đặt đầu lưỡi áp kín vào chân răng cửa trên.",
      "Hạ nắp chắn mũi để luồng hơi rẽ lên khoang mũi.",
      "Rung dây thanh, giữ âm vang đều qua mũi.",
    ],
    viTip:
      "Lưu ý khi /n/ ở cuối từ (“plan, phone, green”), hãy đưa đầu lưỡi chạm hẳn lên chân răng trên chứ đừng đọc ngả sang “ng” (/ŋ/).",
    bbcQuery: "consonant n now",
    mouth: {
      start: {
        tipX: 134,
        tipY: 94,
        bodyX: 178,
        bodyY: 116,
        backX: 248,
        backY: 138,
      },
      jawOpen: 0.28,
      lipRound: 0.22,
      velumOpen: true,
      airflow: "nasal",
      paperMove: 0.14,
      placeX: 136,
      placeY: 92,
      placeLabel: "Đầu lưỡi chặn chân răng trên · hơi vang lên mũi",
      phases: [
        "Đầu lưỡi áp kín vào chân răng trên chặn lối miệng",
        "Nắp chắn mũi hạ xuống mở khoang mũi",
        "Rung dây thanh đẩy hơi ngân nhẹ qua mũi",
      ],
    },
  },
  {
    id: "ng",
    symbol: "ŋ",
    group: "consonant",
    category: "Phụ âm mũi · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "sing", ipa: "/sɪŋ/", meaning: "hát" },
    examples: [
      { word: "sing", ipa: "/sɪŋ/", meaning: "hát", highlight: "ng" },
      {
        word: "reading",
        ipa: "/ˈriːdɪŋ/",
        meaning: "việc đọc",
        highlight: "ng",
      },
      { word: "think", ipa: "/θɪŋk/", meaning: "suy nghĩ", highlight: "n" },
      {
        word: "morning",
        ipa: "/ˈmɔːnɪŋ/",
        meaning: "buổi sáng",
        highlight: "ng",
      },
    ],
    spellings: [
      "ng (song, long, speaking)",
      "n trước k/g (bank, think, English)",
    ],
    steps: [
      "Mở nhẹ miệng, thả đầu lưỡi xuống thấp tự nhiên.",
      "Nâng cuống lưỡi áp kín vào cuối vòm miệng (vị trí của /g/) đồng thời hạ nắp chắn mũi mở lối mũi.",
      "Rung dây thanh để hơi thoát êm qua mũi — KHÔNG bật thêm âm /g/ ở cuối từ như “sing”!",
    ],
    viTip:
      "Giống âm “ng” cuối tiếng Việt (trong “sông, nắng”), chỉ cần giữ nguyên luồng hơi đi qua mũi và tránh đọc “singing” thành “sing-gờ-ing” hay “reading” thành “read-in”.",
    bbcQuery: "consonant ng sing",
    mouth: {
      start: {
        tipX: 162,
        tipY: 142,
        bodyX: 222,
        bodyY: 102,
        backX: 248,
        backY: 94,
      },
      jawOpen: 0.34,
      lipRound: 0.24,
      velumOpen: true,
      airflow: "nasal",
      paperMove: 0.14,
      placeX: 242,
      placeY: 96,
      placeLabel: "Cuống lưỡi chạm cuối vòm miệng · hơi thoát mũi",
      phases: [
        "Nâng cuống lưỡi chặn khoang miệng sau",
        "Nắp chắn mũi hạ xuống mở đường hơi lên mũi",
        "Rung dây thanh, ngân êm qua mũi không bật /g/",
      ],
    },
  },
  {
    id: "h",
    symbol: "h",
    group: "consonant",
    category: "Phụ âm xát thanh hầu · Vô thanh",
    voiced: false,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "hat", ipa: "/hæt/", meaning: "cái mũ" },
    examples: [
      { word: "hat", ipa: "/hæt/", meaning: "cái mũ", highlight: "h" },
      { word: "habit", ipa: "/ˈhæbɪt/", meaning: "thói quen", highlight: "h" },
      { word: "helpful", ipa: "/ˈhelpfl/", meaning: "hữu ích", highlight: "h" },
      { word: "whole", ipa: "/həʊl/", meaning: "toàn bộ", highlight: "wh" },
    ],
    spellings: ["h (house, happy, behind)", "wh trước o (who, whole)"],
    steps: [
      "Mở miệng sẵn theo khẩu hình của nguyên âm đứng ngay sau nó.",
      "Giữ dây thanh mở nhẹ và KHÔNG rung.",
      "Thở ra một hơi ấm nhẹ từ cổ họng như khi hà hơi làm mờ mặt kính.",
    ],
    viTip:
      "Rất tự nhiên với người Việt. Lưu ý vài từ có chữ “h” câm không đọc như “hour, honest, honour”!",
    bbcQuery: "consonant h hat",
    mouth: {
      start: {
        tipX: 158,
        tipY: 138,
        bodyX: 202,
        bodyY: 128,
        backX: 252,
        backY: 140,
      },
      jawOpen: 0.48,
      lipRound: 0.22,
      velumOpen: false,
      airflow: "fricative",
      paperMove: 0.72,
      placeX: 274,
      placeY: 196,
      placeLabel: "Thanh quản mở nhẹ · hà hơi ấm không rung",
      phases: [
        "Mở miệng sẵn theo nguyên âm kế tiếp",
        "Thanh quản khép hờ, dây thanh đứng yên",
        "Hà nhẹ luồng hơi ấm từ cổ họng ra ngoài",
      ],
    },
  },
  {
    id: "l",
    symbol: "l",
    group: "consonant",
    category: "Phụ âm bên · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    pairId: "r",
    anchor: { word: "love", ipa: "/lʌv/", meaning: "yêu thương" },
    examples: [
      { word: "love", ipa: "/lʌv/", meaning: "yêu thương", highlight: "l" },
      { word: "learn", ipa: "/lɜːn/", meaning: "học tập", highlight: "l" },
      { word: "travel", ipa: "/ˈtrævl/", meaning: "du lịch", highlight: "l" },
      { word: "feel", ipa: "/fiːl/", meaning: "cảm thấy", highlight: "l" },
    ],
    spellings: ["l (light, life, school)", "ll (call, small, skill)"],
    steps: [
      "Đưa đầu lưỡi chạm chắc vào chân răng cửa trên.",
      "Giữ hai bên mép lưỡi thả lỏng để không khí đi vòng sang hai bên má.",
      "Rung dây thanh. Khi /l/ đứng cuối từ (“feel, school”), vẫn chạm đầu lưỡi lên chân răng trên và hơi nâng cuống lưỡi tạo tiếng “ồ” trầm (Dark L).",
    ],
    viTip:
      "Đầu từ như “love, light” rất dễ, nhưng cuối từ như “feel, school, people” người Việt hay biến /l/ thành “n” hoặc bỏ mất. Nhớ cong đầu lưỡi chạm chân răng trên trước khi khép từ nhé!",
    bbcQuery: "consonant l love",
    mouth: {
      start: {
        tipX: 134,
        tipY: 94,
        bodyX: 184,
        bodyY: 124,
        backX: 248,
        backY: 132,
      },
      jawOpen: 0.34,
      lipRound: 0.24,
      velumOpen: false,
      airflow: "lateral",
      paperMove: 0.16,
      placeX: 136,
      placeY: 92,
      placeLabel: "Đầu lưỡi chạm chân răng trên · hơi lách 2 bên lưỡi",
      phases: [
        "Chạm đầu lưỡi vào chân răng trên",
        "Rung dây thanh, thả hai bên mép lưỡi",
        "Luồng hơi đi vòng qua hai bên lưỡi êm ái",
      ],
    },
  },
  {
    id: "r",
    symbol: "r",
    group: "consonant",
    category: "Phụ âm tiếp cận · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: true,
    pairId: "l",
    anchor: { word: "red", ipa: "/red/", meaning: "màu đỏ" },
    examples: [
      { word: "red", ipa: "/red/", meaning: "màu đỏ", highlight: "r" },
      { word: "read", ipa: "/riːd/", meaning: "đọc", highlight: "r" },
      {
        word: "practice",
        ipa: "/ˈpræktɪs/",
        meaning: "luyện tập",
        highlight: "r",
      },
      { word: "write", ipa: "/raɪt/", meaning: "viết", highlight: "wr" },
    ],
    spellings: [
      "r (room, road, friend)",
      "rr (sorry, carry)",
      "wr (write, wrong)",
    ],
    steps: [
      "Chu nhẹ hai môi về phía trước một chút.",
      "Cong nhẹ đầu lưỡi lùi về sau chân răng trên nhưng TUYỆT ĐỐI KHÔNG chạm vào vòm miệng hay răng.",
      "Rung dây thanh để âm trượt mượt vào nguyên âm phía sau (không rung lưỡi rrr như tiếng Việt).",
    ],
    viTip:
      "Khác hẳn chữ “r” rung hoặc đọc thành “g”/“d” tiếng Việt! Nếu đầu lưỡi chạm chân răng trên sẽ thành /l/ (“right” → “light”). Cứ nhớ: hơi chu môi + đầu lưỡi cong lơ lửng KHÔNG chạm gì cả.",
    bbcQuery: "consonant r red",
    mouth: {
      start: {
        tipX: 152,
        tipY: 108,
        bodyX: 192,
        bodyY: 118,
        backX: 248,
        backY: 132,
      },
      end: {
        tipX: 156,
        tipY: 124,
        bodyX: 196,
        bodyY: 124,
        backX: 250,
        backY: 136,
      },
      jawOpen: 0.34,
      lipRound: 0.64,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.16,
      placeX: 154,
      placeY: 108,
      placeLabel: "Đầu lưỡi cong lơ lửng không chạm · môi hơi chu",
      phases: [
        "Chu nhẹ hai môi về phía trước",
        "Cong đầu lưỡi lùi lại, lơ lửng không chạm lợi",
        "Rung dây thanh lướt mượt vào nguyên âm",
      ],
    },
  },
  {
    id: "w",
    symbol: "w",
    group: "consonant",
    category: "Bán nguyên âm · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "wet", ipa: "/wet/", meaning: "ẩm ướt" },
    examples: [
      { word: "wet", ipa: "/wet/", meaning: "ẩm ướt", highlight: "w" },
      { word: "week", ipa: "/wiːk/", meaning: "tuần lễ", highlight: "w" },
      { word: "water", ipa: "/ˈwɔːtə/", meaning: "nước", highlight: "w" },
      { word: "quiet", ipa: "/ˈkwaɪət/", meaning: "yên tĩnh", highlight: "u" },
    ],
    spellings: [
      "w (work, wait, away)",
      "wh (what, where, when)",
      "u sau q/g (quick, language)",
    ],
    steps: [
      "Chu tròn hai môi thật nhỏ về phía trước như âm /uː/, KHÔNG để răng trên chạm môi dưới.",
      "Nâng nhẹ phần sau lưỡi lên cao gần cuối vòm miệng.",
      "Rung dây thanh và mở nhanh môi trượt ngay sang nguyên âm đứng sau.",
    ],
    viTip:
      "Nhiều bạn nhầm /w/ với /v/ (“west” thành “vest”). Hãy kiểm tra gương: /w/ chu tròn 2 môi, còn /v/ thì răng trên chạm môi dưới.",
    bbcQuery: "consonant w wet",
    mouth: {
      start: {
        tipX: 168,
        tipY: 138,
        bodyX: 224,
        bodyY: 96,
        backX: 256,
        backY: 108,
      },
      end: {
        tipX: 156,
        tipY: 134,
        bodyX: 198,
        bodyY: 122,
        backX: 250,
        backY: 136,
      },
      jawOpen: 0.22,
      endJawOpen: 0.44,
      lipRound: 0.94,
      endLipRound: 0.3,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.18,
      placeX: 112,
      placeY: 124,
      placeLabel: "Hai môi chu tròn nhỏ · trượt mở nhanh",
      phases: [
        "Chu tròn hai môi nhỏ như âm /uː/",
        "Rung dây thanh, nâng nhẹ phần sau lưỡi",
        "Mở nhanh môi trượt thẳng vào nguyên âm",
      ],
    },
  },
  {
    id: "j",
    symbol: "j",
    group: "consonant",
    category: "Bán nguyên âm · Hữu thanh",
    voiced: true,
    longVowel: false,
    trickyForVi: false,
    anchor: { word: "yes", ipa: "/jes/", meaning: "đúng, vâng" },
    examples: [
      { word: "yes", ipa: "/jes/", meaning: "vâng, có", highlight: "y" },
      { word: "year", ipa: "/jɪə/", meaning: "năm", highlight: "y" },
      { word: "useful", ipa: "/ˈjuːsfl/", meaning: "hữu ích", highlight: "u" },
      {
        word: "student",
        ipa: "/ˈstjuːdənt/",
        meaning: "sinh viên",
        highlight: "u",
      },
    ],
    spellings: [
      "y đầu từ (you, young, yesterday)",
      "u / ew (university, music, new)",
    ],
    steps: [
      "Kéo nhẹ khóe miệng sang ngang, nâng thân lưỡi trước lên thật cao gần vòm miệng trên giống /iː/.",
      "Không để lưỡi chạm sát gây ma sát mạnh như /dʒ/.",
      "Rung dây thanh và lướt nhanh lưỡi xuống nguyên âm kế tiếp.",
    ],
    viTip:
      "Cẩn thận ký hiệu IPA! Chữ /j/ trong phiên âm luôn đọc là “y” mềm (như “yes, you”), KHÔNG đọc là “gi/ch” (âm trong “June, job” là /dʒ/).",
    bbcQuery: "consonant j yes",
    mouth: {
      start: {
        tipX: 142,
        tipY: 116,
        bodyX: 174,
        bodyY: 88,
        backX: 244,
        backY: 132,
      },
      end: {
        tipX: 152,
        tipY: 132,
        bodyX: 192,
        bodyY: 120,
        backX: 248,
        backY: 136,
      },
      jawOpen: 0.22,
      endJawOpen: 0.44,
      lipRound: 0.1,
      velumOpen: false,
      airflow: "oral",
      paperMove: 0.14,
      placeX: 174,
      placeY: 90,
      placeLabel: "Thân lưỡi nâng gần vòm miệng trên · trượt êm như “y”",
      phases: [
        "Nâng cao thân lưỡi trước gần vòm miệng trên",
        "Rung dây thanh, giữ khe mở êm không xát",
        "Trượt nhanh lưỡi xuống nguyên âm kế tiếp",
      ],
    },
  },
];

export const IPA_MONOPHTHONGS = IPA_PHONEMES.filter(
  (p) => p.group === "monophthong",
);
export const IPA_DIPHTHONGS = IPA_PHONEMES.filter(
  (p) => p.group === "diphthong",
);
export const IPA_CONSONANTS = IPA_PHONEMES.filter(
  (p) => p.group === "consonant",
);
export const TRICKY_VI_PHONEMES = IPA_PHONEMES.filter((p) => p.trickyForVi);

const BY_ID = new Map<string, IpaPhoneme>(IPA_PHONEMES.map((p) => [p.id, p]));
const BY_SYMBOL = new Map<string, IpaPhoneme>(
  IPA_PHONEMES.map((p) => [p.symbol, p]),
);

export function findIpaById(id: string): IpaPhoneme | undefined {
  return BY_ID.get(id);
}

export function findIpaBySymbol(symbol: string): IpaPhoneme | undefined {
  return BY_SYMBOL.get(symbol);
}

/**
 * Longest-first IPA symbol table including common dictionary variants
 * (e.g. `ɡ` U+0261, `ɛ`, `ɝ`, `ɫ`, `ʤ`, `ʧ`, `oʊ`, ASCII `:`) so any entry
 * from `public/dict/*.json` or `src/lib/content.ts` maps cleanly to our 44 sounds.
 */
const IPA_TOKEN_TABLE: readonly (readonly [string, string])[] = [
  ["tʃ", "tsh"],
  ["dʒ", "dzh"],
  ["ɪə", "ia"],
  ["iə", "ia"],
  ["eɪ", "ei"],
  ["ʊə", "ua"],
  ["uə", "ua"],
  ["ɔɪ", "oi"],
  ["əʊ", "ou"],
  ["oʊ", "ou"],
  ["eə", "ea"],
  ["ɛə", "ea"],
  ["aɪ", "ai"],
  ["aʊ", "au"],
  ["iː", "i-long"],
  ["uː", "u-long"],
  ["ɜː", "er-long"],
  ["ɔː", "o-long"],
  ["ɑː", "a-long"],
  ["ʧ", "tsh"],
  ["ʤ", "dzh"],
  ["ɝ", "er-long"],
  ["ɪ", "i-short"],
  ["ʊ", "u-short"],
  ["e", "e-short"],
  ["ɛ", "e-short"],
  ["ə", "schwa"],
  ["æ", "ae"],
  ["ʌ", "uh"],
  ["ɒ", "o-short"],
  ["ɑ", "a-long"],
  ["ɔ", "o-long"],
  ["ɜ", "er-long"],
  // Unstressed word-final /i/ (happy, coffee, usually, opportunity) is short, never long /iː/.
  ["i", "i-short"],
  ["u", "u-short"],
  ["a", "a-long"],
  ["o", "o-short"],
  ["p", "p"],
  ["b", "b"],
  ["t", "t"],
  ["d", "d"],
  ["k", "k"],
  ["g", "g"],
  ["ɡ", "g"],
  ["f", "f"],
  ["v", "v"],
  ["θ", "th-voiceless"],
  ["ð", "th-voiced"],
  ["s", "s"],
  ["z", "z"],
  ["ʃ", "sh"],
  ["ʒ", "zh"],
  ["m", "m"],
  ["n", "n"],
  ["ɳ", "n"],
  ["ŋ", "ng"],
  ["h", "h"],
  ["l", "l"],
  ["ɫ", "l"],
  ["r", "r"],
  ["w", "w"],
  ["j", "j"],
];

/**
 * Parses an IPA transcription string (like `"/ˈθɔːtfl/"` or `"/əˈrɪdʒənəli/"`)
 * into its ordered sequence of matched `IpaPhoneme` items.
 */
export function parseIpaSymbols(ipa: string): IpaPhoneme[] {
  const normalized = ipa
    .replaceAll(":", "ː")
    .replaceAll("(", "")
    .replaceAll(")", "")
    .replace(/[/[\]ˈˌ.'\s-]/g, "");
  const result: IpaPhoneme[] = [];
  let cursor = 0;
  while (cursor < normalized.length) {
    let matched = false;
    for (const [token, id] of IPA_TOKEN_TABLE) {
      if (normalized.startsWith(token, cursor)) {
        const phoneme = BY_ID.get(id);
        if (phoneme) result.push(phoneme);
        cursor += token.length;
        matched = true;
        break;
      }
    }
    if (!matched) cursor += 1;
  }
  return result;
}

/**
 * Returns authored Mây vocabulary cards whose IPA transcription contains the
 * requested phoneme, so learners immediately connect each IPA symbol to real VSTEP words.
 */
export function vocabularyMatchingPhoneme(
  phonemeId: string,
  cards: readonly Vocabulary[],
  limit = 6,
): Vocabulary[] {
  const matched: Vocabulary[] = [];
  for (const card of cards) {
    if (!card.ipa) continue;
    const symbols = parseIpaSymbols(card.ipa);
    if (symbols.some((item) => item.id === phonemeId)) {
      matched.push(card);
      if (matched.length >= limit) break;
    }
  }
  return matched;
}

// ─────────────────── 12 MINIMAL PAIRS FOR VIETNAMESE LEARNERS ───────────────────

export const MINIMAL_PAIRS: readonly MinimalPairGroup[] = [
  {
    id: "i-long-vs-i-short",
    soundA: "i-long",
    soundB: "i-short",
    title: "/iː/ dài vs /ɪ/ ngắn",
    difference:
      "/iː/ kéo căng khóe miệng và ngân dài; /ɪ/ thả lỏng môi, đọc thật ngắn hơi ngả về “ê”.",
    viTip:
      "Cặp dễ nhầm nhất khi nói VSTEP: “I live here” (/lɪv/) khác hoàn toàn “I leave here” (/liːv/).",
    pairs: [
      {
        a: { word: "sheep", ipa: "/ʃiːp/", meaning: "con cừu" },
        b: { word: "ship", ipa: "/ʃɪp/", meaning: "con tàu" },
      },
      {
        a: { word: "leave", ipa: "/liːv/", meaning: "rời đi" },
        b: { word: "live", ipa: "/lɪv/", meaning: "sinh sống" },
      },
      {
        a: { word: "seat", ipa: "/siːt/", meaning: "chỗ ngồi" },
        b: { word: "sit", ipa: "/sɪt/", meaning: "ngồi xuống" },
      },
      {
        a: { word: "feel", ipa: "/fiːl/", meaning: "cảm thấy" },
        b: { word: "fill", ipa: "/fɪl/", meaning: "điền đầy" },
      },
    ],
  },
  {
    id: "u-long-vs-u-short",
    soundA: "u-long",
    soundB: "u-short",
    title: "/uː/ dài vs /ʊ/ ngắn",
    difference:
      "/uː/ chu môi nhỏ căng và kéo dài; /ʊ/ thả lỏng môi, ngắt âm gọn.",
    viTip:
      "Thử so “food” (/fuːd/) kéo dài với “good” (/ɡʊd/) gọn và mềm hơn hẳn.",
    pairs: [
      {
        a: { word: "fool", ipa: "/fuːl/", meaning: "kẻ ngốc" },
        b: { word: "full", ipa: "/fʊl/", meaning: "đầy đủ" },
      },
      {
        a: { word: "pool", ipa: "/puːl/", meaning: "hồ bơi" },
        b: { word: "pull", ipa: "/pʊl/", meaning: "kéo" },
      },
      {
        a: { word: "Luke", ipa: "/luːk/", meaning: "tên riêng Luke" },
        b: { word: "look", ipa: "/lʊk/", meaning: "nhìn" },
      },
      {
        a: { word: "suit", ipa: "/suːt/", meaning: "bộ vest" },
        b: { word: "soot", ipa: "/sʊt/", meaning: "muội than" },
      },
    ],
  },
  {
    id: "e-vs-ae",
    soundA: "e-short",
    soundB: "ae",
    title: "/e/ hẹp vs /æ/ e bẹt",
    difference:
      "/e/ mở hàm vừa; /æ/ hạ hàm mở rộng rõ và kéo nhẹ khóe miệng sang hai bên.",
    viTip:
      "Đừng đọc “bad” giống “bed” — hãy mở miệng rộng hơn thấy rõ khi gặp âm /æ/.",
    pairs: [
      {
        a: { word: "bed", ipa: "/bed/", meaning: "cái giường" },
        b: { word: "bad", ipa: "/bæd/", meaning: "tệ, xấu" },
      },
      {
        a: { word: "men", ipa: "/men/", meaning: "những người đàn ông" },
        b: { word: "man", ipa: "/mæn/", meaning: "một người đàn ông" },
      },
      {
        a: { word: "pen", ipa: "/pen/", meaning: "cây bút" },
        b: { word: "pan", ipa: "/pæn/", meaning: "cái chảo" },
      },
      {
        a: { word: "said", ipa: "/sed/", meaning: "đã nói" },
        b: { word: "sad", ipa: "/sæd/", meaning: "buồn" },
      },
    ],
  },
  {
    id: "uh-vs-a-long",
    soundA: "uh",
    soundB: "a-long",
    title: "/ʌ/ ngắn vs /ɑː/ dài",
    difference:
      "/ʌ/ đọc ngắn gọn như “ă”; /ɑː/ mở sâu cổ họng và kéo dài âm “a”.",
    viTip:
      "Nhớ kiểm tra độ dài khi nói “cut” (cắt) với “cart” (xe đẩy) hay “much” với “march”.",
    pairs: [
      {
        a: { word: "cut", ipa: "/kʌt/", meaning: "cắt" },
        b: { word: "cart", ipa: "/kɑːt/", meaning: "xe đẩy" },
      },
      {
        a: { word: "hut", ipa: "/hʌt/", meaning: "túp lều" },
        b: { word: "heart", ipa: "/hɑːt/", meaning: "trái tim" },
      },
      {
        a: { word: "much", ipa: "/mʌtʃ/", meaning: "nhiều" },
        b: { word: "march", ipa: "/mɑːtʃ/", meaning: "tháng Ba, diễu hành" },
      },
      {
        a: { word: "come", ipa: "/kʌm/", meaning: "đến" },
        b: { word: "calm", ipa: "/kɑːm/", meaning: "bình tĩnh" },
      },
    ],
  },
  {
    id: "er-vs-o-long",
    soundA: "er-long",
    soundB: "o-long",
    title: "/ɜː/ “ơ” dài vs /ɔː/ “o” dài",
    difference: "/ɜː/ môi thả lỏng đọc “ơ” dài; /ɔː/ môi tròn nhô đọc “o” sâu.",
    viTip:
      "Cặp “work” (/wɜːk/) và “walk” (/wɔːk/) xuất hiện gần như ở mọi bài thi Nói và Nghe VSTEP!",
    pairs: [
      {
        a: { word: "work", ipa: "/wɜːk/", meaning: "làm việc" },
        b: { word: "walk", ipa: "/wɔːk/", meaning: "đi bộ" },
      },
      {
        a: { word: "bird", ipa: "/bɜːd/", meaning: "con chim" },
        b: { word: "board", ipa: "/bɔːd/", meaning: "tấm bảng" },
      },
      {
        a: { word: "shirt", ipa: "/ʃɜːt/", meaning: "áo sơ mi" },
        b: { word: "short", ipa: "/ʃɔːt/", meaning: "ngắn" },
      },
      {
        a: { word: "turn", ipa: "/tɜːn/", meaning: "rẽ, xoay" },
        b: { word: "torn", ipa: "/tɔːn/", meaning: "bị rách" },
      },
    ],
  },
  {
    id: "th-vs-s",
    soundA: "th-voiceless",
    soundB: "s",
    title: "/θ/ lưỡi giữa răng vs /s/",
    difference:
      "/θ/ đặt nhẹ đầu lưỡi giữa hai hàm răng rồi thổi gió êm; /s/ giấu đầu lưỡi sau chân răng trên, tiếng xì sắc.",
    viTip:
      "Trong VSTEP Speaking, “I think” (/θɪŋk/) mà tụt lưỡi vào trong sẽ nghe thành “I sink” (tôi chìm!).",
    pairs: [
      {
        a: { word: "think", ipa: "/θɪŋk/", meaning: "suy nghĩ" },
        b: { word: "sink", ipa: "/sɪŋk/", meaning: "chìm, bồn rửa" },
      },
      {
        a: { word: "thank", ipa: "/θæŋk/", meaning: "cảm ơn" },
        b: { word: "sank", ipa: "/sæŋk/", meaning: "đã chìm" },
      },
      {
        a: { word: "mouth", ipa: "/maʊθ/", meaning: "cái miệng" },
        b: { word: "mouse", ipa: "/maʊs/", meaning: "con chuột" },
      },
      {
        a: { word: "path", ipa: "/pɑːθ/", meaning: "lối đi" },
        b: { word: "pass", ipa: "/pɑːs/", meaning: "vượt qua" },
      },
    ],
  },
  {
    id: "th-vs-t",
    soundA: "th-voiceless",
    soundB: "t",
    title: "/θ/ thổi gió vs /t/ bật hơi",
    difference:
      "/θ/ hơi thoát liên tục qua kẽ lưỡi-răng; /t/ chặn kín ở chân răng trên rồi bật nổ dứt khoát.",
    viTip:
      "Đừng đọc số “three” (/θriː/) thành “tree” (/triː/ — cái cây) khi nói về thời gian hay số lượng!",
    pairs: [
      {
        a: { word: "three", ipa: "/θriː/", meaning: "số ba" },
        b: { word: "tree", ipa: "/triː/", meaning: "cái cây" },
      },
      {
        a: { word: "thin", ipa: "/θɪn/", meaning: "mỏng, gầy" },
        b: { word: "tin", ipa: "/tɪn/", meaning: "hộp thiếc" },
      },
      {
        a: { word: "thank", ipa: "/θæŋk/", meaning: "cảm ơn" },
        b: { word: "tank", ipa: "/tæŋk/", meaning: "bể chứa" },
      },
      {
        a: { word: "bath", ipa: "/bɑːθ/", meaning: "bồn tắm" },
        b: { word: "bat", ipa: "/bæt/", meaning: "con dơi, gậy" },
      },
    ],
  },
  {
    id: "dh-vs-d",
    soundA: "th-voiced",
    soundB: "d",
    title: "/ð/ kẹp lưỡi rung vs /d/ bật sau răng",
    difference:
      "/ð/ đưa đầu lưỡi chạm nhẹ giữa 2 hàm răng cho hơi lướt qua; /d/ chặn kín trên chân răng trên rồi bật.",
    viTip:
      "Tập nói chậm cụm “they have a great day” để cảm nhận rõ đầu lưỡi bước ra ở “they” và rút vào ở “day”.",
    pairs: [
      {
        a: { word: "they", ipa: "/ðeɪ/", meaning: "họ" },
        b: { word: "day", ipa: "/deɪ/", meaning: "ngày" },
      },
      {
        a: { word: "there", ipa: "/ðeə/", meaning: "ở đó" },
        b: { word: "dare", ipa: "/deə/", meaning: "dám" },
      },
      {
        a: { word: "then", ipa: "/ðen/", meaning: "sau đó" },
        b: { word: "den", ipa: "/den/", meaning: "hang ổ" },
      },
      {
        a: { word: "those", ipa: "/ðəʊz/", meaning: "những cái kia" },
        b: { word: "doze", ipa: "/dəʊz/", meaning: "ngủ gật" },
      },
    ],
  },
  {
    id: "sh-vs-s",
    soundA: "sh",
    soundB: "s",
    title: "/ʃ/ chu môi vs /s/ kéo ngang",
    difference:
      "/ʃ/ chu môi tròn “suỵt!” tạo tiếng gió dày; /s/ kéo khóe miệng ngang tạo tiếng gió mảnh, sắc.",
    viTip:
      "Nhìn vào gương khi đọc “she sees”: môi phải chuyển nhịp từ chu tròn sang kéo ngang!",
    pairs: [
      {
        a: { word: "she", ipa: "/ʃiː/", meaning: "cô ấy" },
        b: { word: "see", ipa: "/siː/", meaning: "nhìn thấy" },
      },
      {
        a: { word: "short", ipa: "/ʃɔːt/", meaning: "ngắn" },
        b: { word: "sort", ipa: "/sɔːt/", meaning: "loại, phân loại" },
      },
      {
        a: { word: "show", ipa: "/ʃəʊ/", meaning: "chỉ ra" },
        b: { word: "so", ipa: "/səʊ/", meaning: "vì vậy" },
      },
      {
        a: { word: "wash", ipa: "/wɒʃ/", meaning: "rửa, giặt" },
        b: { word: "was", ipa: "/wɒz/", meaning: "đã là" },
      },
    ],
  },
  {
    id: "tsh-vs-sh",
    soundA: "tsh",
    soundB: "sh",
    title: "/tʃ/ bật xát vs /ʃ/ xát êm",
    difference:
      "/tʃ/ chặn kín hơi trước rồi bật nổ sắc; /ʃ/ không chặn, hơi trôi liên tục êm ái.",
    viTip:
      "Cả hai đều chu môi, nhưng /tʃ/ có bước chặn hơi sắc gọn ở đầu — khác hẳn “cheap” và “sheep”.",
    pairs: [
      {
        a: { word: "cheap", ipa: "/tʃiːp/", meaning: "rẻ" },
        b: { word: "sheep", ipa: "/ʃiːp/", meaning: "con cừu" },
      },
      {
        a: { word: "chair", ipa: "/tʃeə/", meaning: "cái ghế" },
        b: { word: "share", ipa: "/ʃeə/", meaning: "chia sẻ" },
      },
      {
        a: { word: "watch", ipa: "/wɒtʃ/", meaning: "xem" },
        b: { word: "wash", ipa: "/wɒʃ/", meaning: "rửa" },
      },
      {
        a: { word: "choose", ipa: "/tʃuːz/", meaning: "lựa chọn" },
        b: { word: "shoes", ipa: "/ʃuːz/", meaning: "đôi giày" },
      },
    ],
  },
  {
    id: "p-vs-b",
    soundA: "p",
    soundB: "b",
    title: "/p/ bật hơi vô thanh vs /b/ hữu thanh",
    difference:
      "/p/ không rung cổ, bật luồng hơi làm bay tờ giấy; /b/ rung dây thanh, hơi êm không đẩy giấy.",
    viTip:
      "Cầm mẩu giấy mỏng cách miệng 3 cm để tự chấm: “park” giấy phải bật mạnh, “bark” giấy đứng yên.",
    pairs: [
      {
        a: { word: "pea", ipa: "/piː/", meaning: "hạt đậu" },
        b: { word: "bee", ipa: "/biː/", meaning: "con ong" },
      },
      {
        a: { word: "pack", ipa: "/pæk/", meaning: "đóng gói" },
        b: { word: "back", ipa: "/bæk/", meaning: "quay lại" },
      },
      {
        a: { word: "park", ipa: "/pɑːk/", meaning: "công viên" },
        b: { word: "bark", ipa: "/bɑːk/", meaning: "tiếng sủa" },
      },
      {
        a: { word: "cup", ipa: "/kʌp/", meaning: "cái cốc" },
        b: { word: "cub", ipa: "/kʌb/", meaning: "thú con" },
      },
    ],
  },
  {
    id: "l-vs-r",
    soundA: "l",
    soundB: "r",
    title: "/l/ chạm lợi vs /r/ cong lưỡi lơ lửng",
    difference:
      "/l/ đầu lưỡi chạm hẳn chân răng trên; /r/ hơi chu môi, đầu lưỡi cong lùi lại và KHÔNG chạm vòm miệng.",
    viTip:
      "Luyện chậm cặp “light / right” và “collect / correct” — nghe khác biệt tức thì khi đầu lưỡi nhấc khỏi chân răng trên!",
    pairs: [
      {
        a: { word: "light", ipa: "/laɪt/", meaning: "ánh sáng" },
        b: { word: "right", ipa: "/raɪt/", meaning: "đúng, bên phải" },
      },
      {
        a: { word: "long", ipa: "/lɒŋ/", meaning: "dài" },
        b: { word: "wrong", ipa: "/rɒŋ/", meaning: "sai" },
      },
      {
        a: { word: "glass", ipa: "/ɡlɑːs/", meaning: "cái ly, kính" },
        b: { word: "grass", ipa: "/ɡrɑːs/", meaning: "bãi cỏ" },
      },
      {
        a: { word: "collect", ipa: "/kəˈlekt/", meaning: "sưu tầm" },
        b: { word: "correct", ipa: "/kəˈrekt/", meaning: "chính xác" },
      },
    ],
  },
];

// ─────────────────── 5 VSTEP SPEAKING PRONUNCIATION DRILLS ───────────────────

export const PRONUNCIATION_DRILLS: readonly PronunciationDrill[] = [
  {
    id: "vstep-routine",
    topic: "Speaking Part 1 · Thói quen buổi sáng",
    sentence:
      "I think I usually wake up early to walk to work and grab a fresh coffee.",
    focusIds: ["th-voiceless", "zh", "er-long", "o-long", "sh"],
    note: "Luyện bộ âm kinh điển: think (/θ/), usually (/ʒ/), early/work (/ɜː/) đối lập walk (/ɔː/), fresh (/ʃ/).",
  },
  {
    id: "vstep-reading",
    topic: "Speaking Part 1 · Đọc sách & thư giãn",
    sentence:
      "Reading short books in a quiet cafe helps me relax after a busy week.",
    focusIds: ["r", "o-long", "u-short", "ae", "i-short", "i-long"],
    note: "Chú ý cặp nguyên âm ngắn-dài: books (/ʊ/), relax (/æ/), busy (/ɪ/) vs week (/iː/).",
  },
  {
    id: "vstep-solution",
    topic: "Speaking Part 2 · Chọn giải pháp",
    sentence:
      "Although this option seems cheaper, I would choose the third plan for better health.",
    focusIds: ["th-voiced", "ou", "tsh", "th-voiceless", "er-long"],
    note: "Phân biệt mượt /ð/ (although, this, the) và /θ/ (third, health), cộng âm bật chu môi /tʃ/ (cheaper, choose).",
  },
  {
    id: "vstep-tech",
    topic: "Speaking Part 3 · Công nghệ & học tập",
    sentence:
      "Online tools allow students to share notes and practice pronunciation at home.",
    focusIds: ["au", "sh", "ou", "ae", "p"],
    note: "Tập bật hơi /p/ ở practice/pronunciation, chu môi /ʃ/ ở share và lướt môi /əʊ/ ở notes/home.",
  },
  {
    id: "vstep-travel",
    topic: "Speaking Part 3 · Du lịch & trải nghiệm",
    sentence:
      "Visiting another city gives young people a real chance to enjoy local food.",
    focusIds: ["v", "th-voiced", "tsh", "dzh", "u-long"],
    note: "Nhấn rõ /v/ (visiting, gives), /tʃ/ (chance), /dʒ/ (enjoy) và âm dài /uː/ (food).",
  },
];

// ─────────────────── MASTERED SOUND PROGRESS (localStorage) ───────────────────

export const IPA_MASTERED_STORAGE_KEY = "may-ipa-v1";

export function readMasteredPhonemes(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(IPA_MASTERED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (id): id is string => typeof id === "string" && BY_ID.has(id),
    );
  } catch {
    return [];
  }
}

export function writeMasteredPhonemes(ids: readonly string[]): void {
  if (typeof window === "undefined") return;
  try {
    const valid = [...new Set(ids.filter((id) => BY_ID.has(id)))];
    window.localStorage.setItem(
      IPA_MASTERED_STORAGE_KEY,
      JSON.stringify(valid),
    );
  } catch {
    // Private browsing or quota full: keep working cleanly in memory.
  }
}

// ─────────────────── MOUTH POSTURE SUMMARY BADGE ───────────────────

export function mouthPostureBadge(phoneme: IpaPhoneme): string {
  const { mouth } = phoneme;
  if (mouth.interdental) return "Đầu lưỡi giữa 2 răng";
  if (mouth.labiodental) return "Răng trên chạm môi dưới";
  if (mouth.lipClosed) return "Hai môi mím kín";
  if (mouth.lipRound >= 0.7) return "Môi: Chu tròn";
  if (mouth.lipRound <= 0.14) return "Môi: Kéo ngang";
  return "Môi: Thả lỏng";
}

// ─────────────────── BALANCED MINIMAL-PAIR QUIZ TURNS ───────────────────

export type MinimalPairTurnState = {
  pairIndex: number;
  target: "a" | "b";
  sameSideStreak: number;
  picked: "a" | "b" | null;
  correctCount: number;
  totalCount: number;
};

/**
 * Picks the next minimal-pair quiz question with genuine A/B balance and an
 * anti-streak cap (at most 2 consecutive identical sides) while cycling through
 * all word pairs in the active group.
 */
export function nextMinimalPairTurn(
  pairCount: number,
  prev: MinimalPairTurnState | null,
  randomValue = Math.random(),
): MinimalPairTurnState {
  const safeCount = Math.max(1, pairCount);
  const nextIdx = prev ? (prev.pairIndex + 1) % safeCount : 0;
  let target: "a" | "b" = randomValue < 0.5 ? "a" : "b";
  if (prev && prev.sameSideStreak >= 2 && target === prev.target) {
    target = prev.target === "a" ? "b" : "a";
  }
  const sameSideStreak =
    prev && prev.target === target ? prev.sameSideStreak + 1 : 1;
  return {
    pairIndex: nextIdx,
    target,
    sameSideStreak,
    picked: null,
    correctCount: prev?.correctCount ?? 0,
    totalCount: prev?.totalCount ?? 0,
  };
}

// ─────────────────── COMMON-WORD RP IPA & INFLECTION ENGINE ───────────────────

type CommonWordEntry = readonly [ipa: string, pos: string, meaning: string];

/**
 * Curated British RP IPA + clean modern Vietnamese meanings for ultra-frequent
 * function words, irregular forms, contractions, and dictionary homographs
 * (preventing pitfalls like `am/is -> /biː/`, `would -> missing`, `could -> archaic pot`,
 * `reading -> /ˈrɛdɪŋ/` city name, or `went -> /ɡəʊ/`).
 */
export const COMMON_WORD_IPA: Record<string, CommonWordEntry> = {
  i: ["/aɪ/", "pron.", "tôi"],
  a: ["/ə/", "art.", "một"],
  an: ["/ən/", "art.", "một (trước nguyên âm)"],
  the: ["/ðə/", "art.", "cái, người (xác định)"],
  am: ["/æm/", "v.", "là, ở (với I)"],
  is: ["/ɪz/", "v.", "là, ở (ngôi 3 số ít)"],
  are: ["/ɑː/", "v.", "là, ở (số nhiều / you)"],
  was: ["/wɒz/", "v.", "đã là, đã ở"],
  were: ["/wɜː/", "v.", "đã là, đã ở (số nhiều)"],
  be: ["/biː/", "v.", "thì, là, ở"],
  been: ["/biːn/", "v.", "đã từng là"],
  being: ["/ˈbiːɪŋ/", "v.", "đang là"],
  have: ["/hæv/", "v.", "có"],
  has: ["/hæz/", "v.", "có (ngôi 3 số ít)"],
  had: ["/hæd/", "v.", "đã có"],
  do: ["/duː/", "v.", "làm"],
  does: ["/dʌz/", "v.", "làm (ngôi 3 số ít)"],
  did: ["/dɪd/", "v.", "đã làm"],
  done: ["/dʌn/", "v.", "đã hoàn thành"],
  will: ["/wɪl/", "aux.", "sẽ"],
  would: ["/wʊd/", "aux.", "sẽ, muốn (lịch sự / giả định)"],
  can: ["/kæn/", "aux.", "có thể"],
  could: ["/kʊd/", "aux.", "có thể (quá khứ / lịch sự)"],
  shall: ["/ʃæl/", "aux.", "sẽ"],
  should: ["/ʃʊd/", "aux.", "nên"],
  may: ["/meɪ/", "aux.", "có thể, có lẽ"],
  might: ["/maɪt/", "aux.", "có thể, có lẽ"],
  must: ["/mʌst/", "aux.", "phải"],
  "i'm": ["/aɪm/", "phr.", "tôi là / đang"],
  "i've": ["/aɪv/", "phr.", "tôi đã"],
  "i'll": ["/aɪl/", "phr.", "tôi sẽ"],
  "i'd": ["/aɪd/", "phr.", "tôi sẽ / đã"],
  "you're": ["/jʊə/", "phr.", "bạn là / đang"],
  "we're": ["/wɪə/", "phr.", "chúng tôi là / đang"],
  "they're": ["/ðeə/", "phr.", "họ là / đang"],
  "it's": ["/ɪts/", "phr.", "nó là"],
  "that's": ["/ðæts/", "phr.", "điều đó là"],
  "there's": ["/ðeəz/", "phr.", "có (số ít)"],
  "he's": ["/hiːz/", "phr.", "anh ấy là"],
  "she's": ["/ʃiːz/", "phr.", "cô ấy là"],
  "don't": ["/dəʊnt/", "phr.", "không"],
  "doesn't": ["/ˈdʌznt/", "phr.", "không (ngôi 3 số ít)"],
  "didn't": ["/ˈdɪdnt/", "phr.", "đã không"],
  "can't": ["/kɑːnt/", "phr.", "không thể"],
  "couldn't": ["/ˈkʊdnt/", "phr.", "đã không thể"],
  "won't": ["/wəʊnt/", "phr.", "sẽ không"],
  "wouldn't": ["/ˈwʊdnt/", "phr.", "sẽ không"],
  "shouldn't": ["/ˈʃʊdnt/", "phr.", "không nên"],
  "isn't": ["/ˈɪznt/", "phr.", "không phải"],
  "aren't": ["/ɑːnt/", "phr.", "không phải"],
  "wasn't": ["/ˈwɒznt/", "phr.", "đã không"],
  "weren't": ["/wɜːnt/", "phr.", "đã không"],
  "haven't": ["/ˈhævnt/", "phr.", "chưa"],
  "hasn't": ["/ˈhæznt/", "phr.", "chưa"],
  this: ["/ðɪs/", "det.", "này, cái này"],
  that: ["/ðæt/", "det.", "đó, rằng"],
  these: ["/ðiːz/", "det.", "những cái này"],
  those: ["/ðəʊz/", "det.", "những cái kia"],
  they: ["/ðeɪ/", "pron.", "họ, chúng"],
  them: ["/ðem/", "pron.", "họ (tân ngữ)"],
  their: ["/ðeə/", "det.", "của họ"],
  there: ["/ðeə/", "adv.", "ở đó, có"],
  we: ["/wiː/", "pron.", "chúng tôi, chúng ta"],
  us: ["/ʌs/", "pron.", "chúng tôi (tân ngữ)"],
  our: ["/aʊə/", "det.", "của chúng tôi"],
  you: ["/juː/", "pron.", "bạn"],
  your: ["/jɔː/", "det.", "của bạn"],
  he: ["/hiː/", "pron.", "anh ấy"],
  him: ["/hɪm/", "pron.", "anh ấy (tân ngữ)"],
  his: ["/hɪz/", "det.", "của anh ấy"],
  she: ["/ʃiː/", "pron.", "cô ấy"],
  her: ["/hɜː/", "det.", "của cô ấy"],
  it: ["/ɪt/", "pron.", "nó"],
  its: ["/ɪts/", "det.", "của nó"],
  my: ["/maɪ/", "det.", "của tôi"],
  me: ["/miː/", "pron.", "tôi (tân ngữ)"],
  and: ["/ænd/", "conj.", "và"],
  or: ["/ɔː/", "conj.", "hoặc"],
  but: ["/bʌt/", "conj.", "nhưng"],
  because: ["/bɪˈkɒz/", "conj.", "bởi vì"],
  although: ["/ɔːlˈðəʊ/", "conj.", "mặc dù"],
  though: ["/ðəʊ/", "conj.", "mặc dù, tuy nhiên"],
  for: ["/fɔː/", "prep.", "cho, vì"],
  from: ["/frɒm/", "prep.", "từ"],
  to: ["/tuː/", "prep.", "đến, để"],
  of: ["/ɒv/", "prep.", "của"],
  in: ["/ɪn/", "prep.", "trong, ở"],
  on: ["/ɒn/", "prep.", "trên, vào"],
  at: ["/æt/", "prep.", "tại, lúc"],
  with: ["/wɪð/", "prep.", "với, cùng"],
  without: ["/wɪˈðaʊt/", "prep.", "không có"],
  about: ["/əˈbaʊt/", "prep.", "về, khoảng"],
  after: ["/ˈɑːftə/", "prep.", "sau khi"],
  before: ["/bɪˈfɔː/", "prep.", "trước khi"],
  through: ["/θruː/", "prep.", "xuyên qua, thông qua"],
  // Irregular verbs & plurals commonly used in VSTEP Speaking
  went: ["/went/", "v.", "đã đi"],
  gone: ["/ɡɒn/", "v.", "đã đi"],
  came: ["/keɪm/", "v.", "đã đến"],
  said: ["/sed/", "v.", "đã nói"],
  made: ["/meɪd/", "v.", "đã làm, tạo ra"],
  took: ["/tʊk/", "v.", "đã lấy, mất (thời gian)"],
  taken: ["/ˈteɪkən/", "v.", "được lấy"],
  gave: ["/ɡeɪv/", "v.", "đã đưa, tặng"],
  given: ["/ˈɡɪvn/", "v.", "được cho"],
  saw: ["/sɔː/", "v.", "đã thấy"],
  seen: ["/siːn/", "v.", "đã nhìn thấy"],
  knew: ["/njuː/", "v.", "đã biết"],
  known: ["/nəʊn/", "v.", "được biết đến"],
  thought: ["/θɔːt/", "v. · n.", "đã nghĩ; suy nghĩ"],
  bought: ["/bɔːt/", "v.", "đã mua"],
  brought: ["/brɔːt/", "v.", "đã mang đến"],
  taught: ["/tɔːt/", "v.", "đã dạy"],
  caught: ["/kɔːt/", "v.", "đã bắt, kịp"],
  felt: ["/felt/", "v.", "đã cảm thấy"],
  kept: ["/kept/", "v.", "đã giữ"],
  left: ["/left/", "v.", "đã rời đi; bên trái"],
  found: ["/faʊnd/", "v.", "đã tìm thấy"],
  heard: ["/hɜːd/", "v.", "đã nghe"],
  met: ["/met/", "v.", "đã gặp"],
  spent: ["/spent/", "v.", "đã dành (thời gian, tiền)"],
  wrote: ["/rəʊt/", "v.", "đã viết"],
  written: ["/ˈrɪtn/", "v.", "được viết"],
  spoke: ["/spəʊk/", "v.", "đã nói"],
  spoken: ["/ˈspəʊkən/", "v.", "được nói"],
  began: ["/bɪˈɡæn/", "v.", "đã bắt đầu"],
  children: ["/ˈtʃɪldrən/", "n.", "trẻ em"],
  people: ["/ˈpiːpl/", "n.", "mọi người"],
  men: ["/men/", "n.", "những người đàn ông"],
  women: ["/ˈwɪmɪn/", "n.", "những người phụ nữ"],
  teeth: ["/tiːθ/", "n.", "hàm răng"],
  feet: ["/fiːt/", "n.", "đôi bàn chân"],
  better: ["/ˈbetə/", "adj.", "tốt hơn"],
  best: ["/best/", "adj.", "tốt nhất"],
  worse: ["/wɜːs/", "adj.", "tệ hơn"],
  worst: ["/wɜːst/", "adj.", "tệ nhất"],
  // Frequent VSTEP words & StarDict homograph fixes
  reading: ["/ˈriːdɪŋ/", "n. · v.", "việc đọc; đang đọc"],
  live: ["/lɪv/", "v.", "sinh sống"],
  use: ["/juːz/", "v.", "sử dụng"],
  usually: ["/ˈjuːʒuəli/", "adv.", "thường xuyên"],
  often: ["/ˈɒfn/", "adv.", "thường hay"],
  always: ["/ˈɔːlweɪz/", "adv.", "luôn luôn"],
  sometimes: ["/ˈsʌmtaɪmz/", "adv.", "thỉnh thoảng"],
  work: ["/wɜːk/", "v. · n.", "làm việc; công việc"],
  walk: ["/wɔːk/", "v. · n.", "đi bộ"],
  world: ["/wɜːld/", "n.", "thế giới"],
  word: ["/wɜːd/", "n.", "từ vựng"],
  water: ["/ˈwɔːtə/", "n.", "nước"],
  clothes: ["/kləʊðz/", "n.", "quần áo"],
  months: ["/mʌnθs/", "n.", "những tháng"],
  comfortable: ["/ˈkʌmftəbl/", "adj.", "thoải mái"],
  interesting: ["/ˈɪntrəstɪŋ/", "adj.", "thú vị"],
  different: ["/ˈdɪfrənt/", "adj.", "khác biệt"],
  vegetable: ["/ˈvedʒtəbl/", "n.", "rau củ"],
  wednesday: ["/ˈwenzdeɪ/", "n.", "thứ Tư"],
  february: ["/ˈfebruəri/", "n.", "tháng Hai"],
  cafe: ["/ˈkæfeɪ/", "n.", "quán cà phê"],
  café: ["/ˈkæfeɪ/", "n.", "quán cà phê"],
  online: ["/ˌɒnˈlaɪn/", "adj. · adv.", "trực tuyến"],
  wake: ["/weɪk/", "v.", "thức dậy"],
  up: ["/ʌp/", "adv. · prep.", "lên, dậy"],
  well: ["/wel/", "adv. · adj.", "tốt, giỏi, khoẻ"],
  grab: ["/ɡræb/", "v.", "lấy nhanh, nắm lấy"],
  think: ["/θɪŋk/", "v.", "nghĩ, suy nghĩ"],
  fresh: ["/freʃ/", "adj.", "tươi, mới mẻ"],
  coffee: ["/ˈkɒfi/", "n.", "cà phê"],
  early: ["/ˈɜːli/", "adv. · adj.", "sớm"],
  beach: ["/biːtʃ/", "n.", "bãi biển"],
  book: ["/bʊk/", "n. · v.", "quyển sách; đặt chỗ"],
  visit: ["/ˈvɪzɪt/", "v. · n.", "thăm, ghé thăm"],
  play: ["/pleɪ/", "v. · n.", "chơi; vở kịch"],
  sheep: ["/ʃiːp/", "n.", "con cừu"],
  give: ["/ɡɪv/", "v.", "đưa, cho, mang lại"],
  real: ["/rɪəl/", "adj.", "thật, thực tế"],
  enjoy: ["/ɪnˈdʒɔɪ/", "v.", "thích thú, tận hưởng"],
  job: ["/dʒɒb/", "n.", "công việc, nghề nghiệp"],
  part: ["/pɑːt/", "n.", "phần, bộ phận"],
  time: ["/taɪm/", "n.", "thời gian, lần"],
  "part-time": ["/ˌpɑːt ˈtaɪm/", "adj. · adv.", "bán thời gian"],
  "full-time": ["/ˌfʊl ˈtaɪm/", "adj. · adv.", "toàn thời gian"],
  chance: ["/tʃɑːns/", "n.", "cơ hội"],
  local: ["/ˈləʊkl/", "adj.", "địa phương"],
  food: ["/fuːd/", "n.", "đồ ăn, thực phẩm"],
  practice: ["/ˈpræktɪs/", "n. · v.", "sự luyện tập; luyện tập"],
  practise: ["/ˈpræktɪs/", "v.", "luyện tập, thực hành"],
  pronunciation: ["/prəˌnʌnsiˈeɪʃn/", "n.", "cách phát âm"],
  allow: ["/əˈlaʊ/", "v.", "cho phép"],
  share: ["/ʃeə/", "v.", "chia sẻ"],
  home: ["/həʊm/", "n. · adv.", "nhà; ở nhà"],
  young: ["/jʌŋ/", "adj.", "trẻ, trẻ tuổi"],
  another: ["/əˈnʌðə/", "det. · pron.", "một ... khác"],
  city: ["/ˈsɪti/", "n.", "thành phố"],
  student: ["/ˈstjuːdnt/", "n.", "học sinh, sinh viên"],
  tool: ["/tuːl/", "n.", "công cụ"],
  today: ["/təˈdeɪ/", "adv. · n.", "hôm nay"],
  yesterday: ["/ˈjestədeɪ/", "adv. · n.", "hôm qua"],
  tomorrow: ["/təˈmɒrəʊ/", "adv. · n.", "ngày mai"],
  note: ["/nəʊt/", "n. · v.", "ghi chú; lưu ý"],
  game: ["/ɡeɪm/", "n.", "trò chơi"],
  bus: ["/bʌs/", "n.", "xe buýt"],
  take: ["/teɪk/", "v.", "lấy, đi (xe), mất (thời gian)"],
};

const SIBILANT_IDS = new Set(["s", "z", "sh", "zh", "tsh", "dzh"]);
const VOICELESS_S_IDS = new Set(["p", "t", "k", "f", "th-voiceless"]);
const VOICELESS_ED_IDS = new Set([
  "p",
  "k",
  "f",
  "s",
  "sh",
  "tsh",
  "th-voiceless",
]);

function stripSlashes(ipa: string): string {
  return ipa.trim().replace(/^\/+|\/+$/g, "");
}

/**
 * Normalizes raw StarDict/dictionary IPA strings into crisp Oxford/Cambridge RP
 * matching our 44 chart tiles:
 * - maps `ɛ` -> `e`, `:` -> `ː`, `ʤ` -> `dʒ`, `ʧ` -> `tʃ`, `ɫ` -> `l`, `ɝ` -> `ɜː`, `oʊ` -> `əʊ`
 * - repositions StarDict's pre-vowel stress mark (`θˈɪŋk`, `kˈɒfi`, `rɪlˈæks`)
 *   before the syllable onset (`ˈθɪŋk`, `ˈkɒfi`, `rɪˈlæks`)
 * - drops redundant primary stress marks on single-syllable words (`ˈθɪŋk` -> `θɪŋk`).
 */
export function normalizeRpIpa(rawIpa: string): string {
  let core = stripSlashes(rawIpa);
  if (!core) return "";

  core = core
    .replaceAll(":", "ː")
    .replaceAll("ʤ", "dʒ")
    .replaceAll("ʧ", "tʃ")
    .replaceAll("ɫ", "l")
    .replaceAll("ɝ", "ɜː")
    .replaceAll("oʊ", "əʊ")
    .replaceAll("iə", "ɪə")
    .replaceAll("ɛə", "eə")
    .replaceAll("ɛ", "e")
    .replaceAll("g", "ɡ")
    // Convert StarDict American post-vocalic rhotic sequences to British RP
    .replace(/ɑr(?=[pbtdkɡfvθðszʃʒmnŋhlwjˈˌ]|$)/g, "ɑː")
    .replace(/ɔr(?=[pbtdkɡfvθðszʃʒmnŋhlwjˈˌ]|$)/g, "ɔː")
    .replace(/ɜr(?=[pbtdkɡfvθðszʃʒmnŋhlwjˈˌ]|$)/g, "ɜː");

  // Fix StarDict stress placed right before the vowel instead of the syllable onset:
  // 1) Word-initial cluster: `frˈeʃ` -> `ˈfreʃ`, `kˈɒfi` -> `ˈkɒfi`
  core = core.replace(/^([^aeiouæɑɒɔəɜɪʊʌˈˌ]+)([ˈˌ])/, "$2$1");
  // 2) Intervocalic affricate or single onset consonant: `endʒˈɔɪ` -> `enˈdʒɔɪ`, `rɪlˈæks` -> `rɪˈlæks`
  core = core.replace(
    /([aeiouæɑɒɔəɜɪʊʌːmnŋlr])(tʃ|dʒ|[pbtdkɡfvθðszʃʒmnŋhlrwj])([ˈˌ])(?=[aeiouæɑɒɔəɜɪʊʌ])/g,
    "$1$3$2",
  );

  // Drop redundant primary stress on true monosyllables (preserving syllabic l/n words like `ˈlɪtl`)
  const vowelNuclei = parseIpaSymbols(core).filter(
    (item) => item.group !== "consonant",
  ).length;
  const endsWithSyllabicConsonant =
    /[pbtdkɡfvθðszʃʒmnŋ][ln]$/.test(core) &&
    !/[aeiouæɑɒɔəɜɪʊʌ][ln]$/.test(core);
  if (vowelNuclei <= 1 && !endsWithSyllabicConsonant) {
    core = core.replace(/^ˈ/, "");
  }

  return `/${core}/`;
}

/**
 * Adjusts a lemmatized base-word IPA to match the surface inflected form
 * (`books`, `gives`, `watches`, `worked`, `played`, `wanted`, `studying`,
 * `cheaper`, `fastest`) following standard British RP phonological rules.
 */
export function inflectWordIpa(
  surfaceWord: string,
  baseWord: string,
  baseIpa: string,
): { ipa: string; endingHint?: string } {
  const s = surfaceWord.toLowerCase();
  const b = baseWord.toLowerCase();
  const core = stripSlashes(baseIpa);
  if (!core || s === b) return { ipa: baseIpa };

  const parsed = parseIpaSymbols(core);
  const last = parsed.at(-1);
  if (!last) return { ipa: baseIpa };

  // Plural / 3rd-person singular `-s` / `-es` (including bases ending in `-s` like `bus -> buses`)
  if (
    s.endsWith("s") &&
    (s === `${b}s` ||
      s === `${b}es` ||
      (b.endsWith("y") && s === `${b.slice(0, -1)}ies`))
  ) {
    if (SIBILANT_IDS.has(last.id)) {
      return { ipa: `/${core}ɪz/`, endingHint: "Đuôi -s/-es đọc /ɪz/" };
    }
    if (VOICELESS_S_IDS.has(last.id)) {
      return { ipa: `/${core}s/`, endingHint: "Đuôi -s đọc /s/" };
    }
    return { ipa: `/${core}z/`, endingHint: "Đuôi -s đọc /z/" };
  }

  // Regular past tense / participle `-ed`
  if (
    s.endsWith("ed") &&
    !b.endsWith("ed") &&
    (s === `${b}ed` ||
      s === `${b}d` ||
      (b.endsWith("y") && s === `${b.slice(0, -1)}ied`) ||
      (s.length === b.length + 3 && s.startsWith(b)))
  ) {
    if (last.id === "t" || last.id === "d") {
      return { ipa: `/${core}ɪd/`, endingHint: "Đuôi -ed đọc /ɪd/" };
    }
    if (VOICELESS_ED_IDS.has(last.id)) {
      return { ipa: `/${core}t/`, endingHint: "Đuôi -ed đọc /t/" };
    }
    return { ipa: `/${core}d/`, endingHint: "Đuôi -ed đọc /d/" };
  }

  // Present participle / gerund `-ing`
  if (s.endsWith("ing") && !b.endsWith("ing") && !core.endsWith("ɪŋ")) {
    return { ipa: `/${core}ɪŋ/` };
  }

  // Comparative `-er` and superlative `-est`
  if (
    s.endsWith("er") &&
    !b.endsWith("er") &&
    (s === `${b}er` ||
      s === `${b}r` ||
      (b.endsWith("y") && s === `${b.slice(0, -1)}ier`))
  ) {
    return { ipa: `/${core}ə/` };
  }
  if (
    s.endsWith("est") &&
    !b.endsWith("est") &&
    (s === `${b}est` ||
      s === `${b}st` ||
      (b.endsWith("y") && s === `${b.slice(0, -1)}iest`))
  ) {
    return { ipa: `/${core}ɪst/` };
  }

  return { ipa: baseIpa };
}

export type ResolvedPronunciationToken = {
  raw: string;
  clean: string;
  entry: DictionaryEntry | null;
  ipa: string;
  meaning: string;
  endingHint?: string;
  phonemes: IpaPhoneme[];
};

function cleanConciseMeaning(rawMeaning: string): string {
  if (!rawMeaning) return "";
  const stripped = rawMeaning
    .replace(/\(\((?:[^()]|\([^()]*\))*\)\)/g, "")
    .replace(/\(\+[^)]*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  const parts = stripped
    .split(/[;；]/)
    .map((part) => part.trim())
    .filter(Boolean);
  const compact = parts.slice(0, 2).join("; ");
  if (compact.length <= 68) return compact;
  return `${compact.slice(0, 65).replace(/[,;\s]+$/, "")}…`;
}

const SPOKEN_NUMBER_IPA: Record<number, readonly [string, string]> = {
  0: ["ˈzɪərəʊ", "số 0"],
  1: ["wʌn", "số 1"],
  2: ["tuː", "số 2"],
  3: ["θriː", "số 3"],
  4: ["fɔː", "số 4"],
  5: ["faɪv", "số 5"],
  6: ["sɪks", "số 6"],
  7: ["ˈsevn", "số 7"],
  8: ["eɪt", "số 8"],
  9: ["naɪn", "số 9"],
  10: ["ten", "số 10"],
  11: ["ɪˈlevn", "số 11"],
  12: ["twelv", "số 12"],
  13: ["ˌθɜːˈtiːn", "số 13"],
  14: ["ˌfɔːˈtiːn", "số 14"],
  15: ["ˌfɪfˈtiːn", "số 15"],
  16: ["ˌsɪksˈtiːn", "số 16"],
  17: ["ˌsevnˈtiːn", "số 17"],
  18: ["ˌeɪˈtiːn", "số 18"],
  19: ["ˌnaɪnˈtiːn", "số 19"],
  20: ["ˈtwenti", "số 20"],
  30: ["ˈθɜːti", "số 30"],
  40: ["ˈfɔːti", "số 40"],
  50: ["ˈfɪfti", "số 50"],
  60: ["ˈsɪksti", "số 60"],
  70: ["ˈsevnti", "số 70"],
  80: ["ˈeɪti", "số 80"],
  90: ["ˈnaɪnti", "số 90"],
  100: ["ˈhʌndrəd", "một trăm"],
};

function numberToRpIpa(n: number): string | null {
  if (!Number.isInteger(n) || n < 0 || n > 100) return null;
  if (SPOKEN_NUMBER_IPA[n]) return SPOKEN_NUMBER_IPA[n][0];
  const tens = Math.floor(n / 10) * 10;
  const ones = n % 10;
  const tensIpa = SPOKEN_NUMBER_IPA[tens]?.[0];
  const onesIpa = SPOKEN_NUMBER_IPA[ones]?.[0];
  return tensIpa && onesIpa ? `${tensIpa} ${onesIpa}` : null;
}

function resolveNumericToken(raw: string): ResolvedPronunciationToken | null {
  const clean = raw.replace(/^[^0-9:]+|[^0-9:]+$/g, "");
  if (!clean) return null;
  const timeMatch = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (timeMatch) {
    const h = Number(timeMatch[1]);
    const m = Number(timeMatch[2]);
    if (h >= 0 && h <= 24 && m >= 0 && m <= 59) {
      const hIpa = numberToRpIpa(h);
      const mIpa =
        m === 0
          ? "əˈklɒk"
          : m < 10
            ? `əʊ ${numberToRpIpa(m) ?? ""}`.trim()
            : numberToRpIpa(m);
      if (hIpa && mIpa) {
        const ipa = `/${hIpa} ${mIpa}/`;
        return {
          raw,
          clean,
          entry: null,
          ipa,
          meaning: `${h} giờ ${m === 0 ? "đúng" : `${m} phút`}`,
          phonemes: parseIpaSymbols(ipa),
        };
      }
    }
  }
  if (/^\d{1,3}$/.test(clean)) {
    const n = Number(clean);
    const numIpa = numberToRpIpa(n);
    if (numIpa) {
      const ipa = `/${numIpa}/`;
      return {
        raw,
        clean,
        entry: null,
        ipa,
        meaning: `số ${n}`,
        phonemes: parseIpaSymbols(ipa),
      };
    }
  }
  return null;
}

/**
 * Resolves a single surface word from an English sentence to accurate British RP
 * IPA, Vietnamese meaning, optional `-s/-ed` ending rule hint, and clickable
 * phoneme sequence. Handles common numbers/times and hyphenated words, and
 * returns `null` for standalone punctuation tokens.
 */
export async function resolveWordPronunciation(
  raw: string,
  lookupFn: (query: string) => Promise<DictionaryEntry | null>,
): Promise<ResolvedPronunciationToken | null> {
  const numeric = resolveNumericToken(raw);
  if (numeric) return numeric;

  const clean = raw
    .replace(/[’‘`]/g, "'")
    .replace(/^[^A-Za-zÀ-ÿ]+|[^A-Za-zÀ-ÿ]+$/g, "");
  if (!clean || !/[A-Za-z]/.test(clean)) return null;

  const lower = clean.toLowerCase();
  if (Object.hasOwn(COMMON_WORD_IPA, lower)) {
    const [ipa, pos, meaning] = COMMON_WORD_IPA[lower];
    return {
      raw,
      clean,
      entry: { word: lower, matchedForm: clean, ipa, pos, meaning },
      ipa,
      meaning,
      phonemes: parseIpaSymbols(ipa),
    };
  }

  const entry = await lookupFn(clean);
  if (!entry) {
    // Try splitting hyphenated compounds like `well-known` or `self-study`
    if (clean.includes("-")) {
      const pieces = await Promise.all(
        clean
          .split("-")
          .filter(Boolean)
          .map((part) => resolveWordPronunciation(part, lookupFn)),
      );
      const valid = pieces.filter((item): item is ResolvedPronunciationToken =>
        Boolean(item && item.ipa),
      );
      if (valid.length > 0) {
        const joinedIpa = `/${valid.map((v) => stripSlashes(v.ipa)).join(" ")}/`;
        return {
          raw,
          clean,
          entry: null,
          ipa: joinedIpa,
          meaning: valid
            .map((v) => v.meaning)
            .filter(Boolean)
            .slice(0, 2)
            .join(" · "),
          phonemes: parseIpaSymbols(joinedIpa),
        };
      }
    }
    return {
      raw,
      clean,
      entry: null,
      ipa: "",
      meaning: "",
      phonemes: [],
    };
  }

  const baseLower = entry.word.toLowerCase();
  const baseOverride = Object.hasOwn(COMMON_WORD_IPA, baseLower)
    ? COMMON_WORD_IPA[baseLower]
    : null;
  const baseIpa = baseOverride
    ? baseOverride[0]
    : entry.ipa
      ? normalizeRpIpa(entry.ipa)
      : "";
  const adjusted = baseIpa
    ? inflectWordIpa(clean, entry.word, baseIpa)
    : { ipa: "" };
  const finalIpa = adjusted.ipa ? normalizeRpIpa(adjusted.ipa) : "";
  const conciseMeaning = baseOverride
    ? baseOverride[2]
    : cleanConciseMeaning(entry.meaning);

  return {
    raw,
    clean,
    entry,
    ipa: finalIpa,
    meaning: conciseMeaning,
    endingHint: adjusted.endingHint,
    phonemes: finalIpa ? parseIpaSymbols(finalIpa) : [],
  };
}
