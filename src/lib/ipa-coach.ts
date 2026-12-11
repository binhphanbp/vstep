import {
  IPA_PHONEMES,
  MINIMAL_PAIRS,
  TRICKY_VI_PHONEMES,
  type IpaPhoneme,
  type MinimalPairGroup,
  type MinimalPairItem,
  type ResolvedPronunciationToken,
} from "./ipa";

export type HandCheckKind = "mirror" | "palm" | "throat" | "nose";

export type PhonemeCoach = {
  /** Plain, jargon-free Vietnamese analogy answering "nghe gần giống gì?". */
  viBridge: string;
  /** 3-second tactile self-check using mirror, hand, throat, or nose. */
  handCheck: {
    kind: HandCheckKind;
    label: string;
    cue: string;
  };
  /** Short everyday VSTEP sentence practicing the sound in natural rhythm. */
  miniSentence: {
    text: string;
    vi: string;
    focusWords: readonly string[];
  };
  /** Common English words recognized when a Vietnamese learner mispronounces this sound. */
  confusionTraps: readonly string[];
  /** Kind, concrete physical mouth fix when a trap word is heard. */
  trapFix: string;
  /** Acceptable exact homophones for the anchor word in SpeechRecognition. */
  homophones?: readonly string[];
};

export type IpaRoadmapStage = {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  minutes: number;
  phonemeIds: readonly string[];
};

export const IPA_ROADMAP_STAGES: readonly IpaRoadmapStage[] = [
  {
    id: "stage-1",
    order: 1,
    title: "Chặng 1 · Âm gió & lưỡi",
    shortTitle: "Âm gió & lưỡi",
    subtitle:
      "4 âm dễ ‘lột xác’ giọng nói nhất: hết nhầm think/sink, this/dít, she/see, cheap/sheep.",
    minutes: 5,
    phonemeIds: ["th-voiceless", "th-voiced", "sh", "tsh"],
  },
  {
    id: "stage-2",
    order: 2,
    title: "Chặng 2 · Nguyên âm dài – ngắn",
    shortTitle: "Dài – ngắn",
    subtitle:
      "Tách gọn cặp nguyên âm hay nhầm nghĩa nhất: sheep/ship, pool/pull, bad/bed.",
    minutes: 5,
    phonemeIds: ["i-long", "i-short", "u-long", "u-short", "ae"],
  },
  {
    id: "stage-3",
    order: 3,
    title: "Chặng 3 · Bật hơi & rung cổ",
    shortTitle: "Bật hơi & rung",
    subtitle:
      "Chạm tay lên cổ và trước miệng để làm chủ âm bật gió /p, t, k/ và âm rung /dʒ, ʒ/.",
    minutes: 5,
    phonemeIds: ["p", "t", "k", "dzh", "zh"],
  },
  {
    id: "stage-4",
    order: 4,
    title: "Chặng 4 · Lưỡi cong & âm cuối VSTEP",
    shortTitle: "Âm cuối VSTEP",
    subtitle:
      "Giữ rõ âm cuối và phân biệt light/right, work/walk, thin/thing khi nói VSTEP.",
    minutes: 5,
    phonemeIds: ["r", "l", "z", "ng", "er-long"],
  },
  {
    id: "stage-5",
    order: 5,
    title: "Chặng 5 · Nguyên âm đôi & trọn bộ 44 âm",
    shortTitle: "Hoàn thiện 44 âm",
    subtitle:
      "Lướt mượt 8 nguyên âm đôi và củng cố các âm quen thuộc để đọc tự nhiên cả câu.",
    minutes: 6,
    phonemeIds: [
      "ei",
      "ai",
      "ou",
      "au",
      "oi",
      "ia",
      "ea",
      "ua",
      "e-short",
      "schwa",
      "uh",
      "a-long",
      "o-long",
      "o-short",
      "b",
      "d",
      "g",
      "f",
      "v",
      "s",
      "h",
      "m",
      "n",
      "w",
      "j",
    ],
  },
];

export const PHONEME_COACH: Record<string, PhonemeCoach> = {
  "i-long": {
    viBridge:
      "Giống chữ “i” tiếng Việt nhưng cười kéo khoé miệng ngang và kéo dài gấp đôi.",
    handCheck: {
      kind: "mirror",
      label: "Nhìn gương",
      cue: "Thấy hai khoé miệng kéo căng sang hai bên như đang cười tươi.",
    },
    miniSentence: {
      text: "Please keep your seat clean.",
      vi: "Xin hãy giữ chỗ ngồi sạch sẽ.",
      focusWords: ["Please", "keep", "seat", "clean"],
    },
    confusionTraps: ["ship", "chip", "sip", "sit", "fit", "it", "live"],
    trapFix:
      "Âm đang hơi ngắn nên nghe gần sang /ɪ/. Gùa cười kéo khoé miệng sang hai bên và giữ dài hơn một nhịp nhé!",
    homophones: ["sheep"],
  },
  "i-short": {
    viBridge:
      "Nửa “i” nửa “ê”, đọc thật ngắn và dứt khoát (không kéo dài như “i” tiếng Việt).",
    handCheck: {
      kind: "mirror",
      label: "Thả lỏng môi",
      cue: "Môi thả lỏng tự nhiên, không cười căng khoé miệng, đọc gọn trong nửa giây.",
    },
    miniSentence: {
      text: "This little trip is quick.",
      vi: "Chuyến đi nhỏ này rất nhanh.",
      focusWords: ["This", "little", "trip", "is", "quick"],
    },
    confusionTraps: ["sheep", "seat", "cheap", "eat", "leave", "feet"],
    trapFix:
      "Âm đang hơi dài và căng nên thành /iː/. Gùa thả lỏng môi, hơi ngả sang “ê” và đọc thật gọn nhé!",
    homophones: ["ship"],
  },
  "u-short": {
    viBridge: "Giống “u” pha chút “ư”, đọc rất ngắn gọn, môi chỉ hơi nhô nhẹ.",
    handCheck: {
      kind: "mirror",
      label: "Thả lỏng môi",
      cue: "Môi hơi tròn nhẹ và thả lỏng — không chu nhọn ra phía trước.",
    },
    miniSentence: {
      text: "Look at this good book.",
      vi: "Hãy nhìn quyển sách hay này.",
      focusWords: ["Look", "good", "book"],
    },
    confusionTraps: ["food", "fool", "pool", "shoot", "boot"],
    trapFix:
      "Môi đang hơi chu dài thành /uː/. Gùa thả lỏng môi hơn và ngắt hơi thật gọn nhé!",
  },
  "u-long": {
    viBridge:
      "Giống chữ “u” tiếng Việt nhưng chu môi thật tròn nhỏ và kéo dài hơi.",
    handCheck: {
      kind: "mirror",
      label: "Chu môi tròn",
      cue: "Môi chu nhỏ ra phía trước như đang thổi nến và giữ đều hơi.",
    },
    miniSentence: {
      text: "We will choose blue shoes soon.",
      vi: "Chúng mình sẽ sớm chọn đôi giày xanh.",
      focusWords: ["choose", "blue", "shoes", "soon"],
    },
    confusionTraps: ["should", "foot", "wood", "good", "shot", "shut"],
    trapFix:
      "Gùa chu môi tròn nhỏ ra trước rõ hơn và kéo dài luồng hơi thêm nửa nhịp nhé!",
    homophones: ["shoot", "chute"],
  },
  "e-short": {
    viBridge:
      "Giống chữ “e” tiếng Việt nhưng đọc gọn, dứt khoát và mở miệng vừa phải.",
    handCheck: {
      kind: "mirror",
      label: "Mở hàm vừa",
      cue: "Miệng mở vừa như nói chữ “e” gọn, cằm không hạ quá sâu.",
    },
    miniSentence: {
      text: "My best friend sent ten letters.",
      vi: "Bạn thân mình đã gửi mười lá thư.",
      focusWords: ["best", "friend", "sent", "ten", "letters"],
    },
    confusionTraps: ["bad", "bat", "mat", "man", "pan", "sad"],
    trapFix:
      "Hàm đang mở hơi rộng sang /æ/. Gùa khép hàm lại một chút cho âm gọn đúng chữ “e” nhé!",
  },
  schwa: {
    viBridge:
      "Âm “ơ” cực nhẹ, lướt thoáng như tiếng thở ra — là âm xuất hiện nhiều nhất tiếng Anh!",
    handCheck: {
      kind: "throat",
      label: "Thả lỏng toàn bộ",
      cue: "Môi, hàm và lưỡi hoàn toàn thả lỏng, đọc thật nhẹ không nhấn mạnh.",
    },
    miniSentence: {
      text: "My teacher has a camera.",
      vi: "Cô giáo mình có một chiếc máy ảnh.",
      focusWords: ["teacher", "a", "camera"],
    },
    confusionTraps: ["teach", "tea", "chair"],
    trapFix:
      "Gùa lướt thật nhẹ âm tiết cuối, đừng đọc nặng như “ơ” có dấu tiếng Việt nhé!",
  },
  "er-long": {
    viBridge:
      "Giống “ơ” kéo dài nhưng hơi nâng giữa lưỡi, tạo độ ấm và sâu hơn tiếng Việt.",
    handCheck: {
      kind: "throat",
      label: "Rung cổ đều",
      cue: "Đặt tay lên cổ: nghe cổ rung dài, êm và không tròn môi thành “o”.",
    },
    miniSentence: {
      text: "She works early every Thursday.",
      vi: "Cô ấy làm việc sớm vào mỗi thứ Năm.",
      focusWords: ["works", "early", "Thursday"],
    },
    confusionTraps: ["walk", "bed", "bad", "board", "bored", "bud"],
    trapFix:
      "Môi đang hơi tròn sang /ɔː/ hoặc ngắn sang /e/. Gùa giữ môi thư giãn, hơi mở hẹp và kéo dài âm “ơ” ấm nhé!",
  },
  "o-long": {
    viBridge:
      "Giống chữ “o” tròn sâu kiểu “ò”, chu môi tròn rõ và kéo dài hơi.",
    handCheck: {
      kind: "mirror",
      label: "Môi tròn sâu",
      cue: "Môi tròn gọn thành chữ O nhỏ và giữ dài hơn âm “o” thường.",
    },
    miniSentence: {
      text: "We walked past a tall wall.",
      vi: "Chúng mình đi bộ ngang qua bức tường cao.",
      focusWords: ["walked", "tall", "wall"],
    },
    confusionTraps: ["work", "word", "dot", "dog", "hot"],
    trapFix:
      "Gùa chu môi tròn hơn một chút và kéo dài hơi để tách hẳn khỏi /ɜː/ hay /ɒ/ nhé!",
    homophones: ["door", "dore"],
  },
  ae: {
    viBridge:
      "Âm “e bẹt”: mở miệng rộng như chữ “a” nhưng phát âm ra chữ “e” (nửa a nửa e).",
    handCheck: {
      kind: "mirror",
      label: "Hạ cằm sâu",
      cue: "Nhìn gương thấy cằm hạ sâu (nhét lọt 2 ngón tay), khoé miệng hơi kéo ngang.",
    },
    miniSentence: {
      text: "That happy cat has a black bag.",
      vi: "Chú mèo vui vẻ kia có chiếc túi đen.",
      focusWords: ["That", "happy", "cat", "black", "bag"],
    },
    confusionTraps: ["bed", "bet", "cut", "ket", "get", "set", "men"],
    trapFix:
      "Miệng mở chưa đủ rộng nên âm nghe thành /e/. Gùa hạ cằm sâu hơn như sắp đọc “a” rồi bật ra “e” nhé!",
  },
  uh: {
    viBridge:
      "Giống chữ “â” gọn gàng trong “cân, sân” tiếng Việt, đọc nhanh và dứt khoát.",
    handCheck: {
      kind: "throat",
      label: "Gọn một nhịp",
      cue: "Hàm mở vừa, thả lỏng lưỡi giữa miệng và đọc gọn một tiếng “â”.",
    },
    miniSentence: {
      text: "My lovely cousin runs in the sun.",
      vi: "Anh họ dễ thương của mình chạy dưới nắng.",
      focusWords: ["lovely", "cousin", "runs", "sun"],
    },
    confusionTraps: ["app", "cap", "cat", "car", "are", "heart"],
    trapFix:
      "Đừng kéo dài thành /ɑː/ hay mở rộng thành /æ/ — đọc thật gọn giống “â” tiếng Việt nhé!",
  },
  "a-long": {
    viBridge:
      "Giống chữ “a” mở sâu trong cổ họng như lúc bác sĩ bảo há miệng nói “Aaa…”.",
    handCheck: {
      kind: "mirror",
      label: "Há sâu và dài",
      cue: "Miệng mở rộng tự nhiên, lưỡi hạ thấp và kéo dài hơi ấm từ cổ họng.",
    },
    miniSentence: {
      text: "Her smart father parked near the park.",
      vi: "Bố thông minh của cô ấy đỗ xe gần công viên.",
      focusWords: ["smart", "father", "parked", "park"],
    },
    confusionTraps: ["for", "four", "fur", "fat", "fun"],
    trapFix:
      "Gùa mở họng sâu hơn (không tròn môi thành /ɔː/) và kéo dài âm “a” thêm một nhịp nhé!",
  },
  "o-short": {
    viBridge:
      "Giống chữ “o” tiếng Việt đọc thật ngắn, dứt khoát, mở hàm hơi rộng.",
    handCheck: {
      kind: "mirror",
      label: "Mở hàm, ngắt gọn",
      cue: "Hàm hạ nhẹ, môi chỉ hơi tròn và ngắt hơi thật nhanh.",
    },
    miniSentence: {
      text: "This hot coffee shop is popular.",
      vi: "Quán cà phê nóng này rất được ưa thích.",
      focusWords: ["hot", "coffee", "shop", "popular"],
    },
    confusionTraps: ["own", "or", "all", "an", "un"],
    trapFix:
      "Gùa mở hàm thoáng hơn và đọc ngắn gọn 1 nhịp (không kéo dài thành /ɔː/ hay /əʊ/) nhé!",
  },
  ia: {
    viBridge: "Lướt mượt từ “i” ngắn sang “ơ” nhẹ (nghe gần giống “ia” êm ái).",
    handCheck: {
      kind: "mirror",
      label: "Lướt 2 khẩu hình",
      cue: "Bắt đầu ở khẩu hình “i” gọn rồi thả lỏng môi dần về “ơ”.",
    },
    miniSentence: {
      text: "Come near here to hear clearly.",
      vi: "Lại gần đây để nghe thật rõ nhé.",
      focusWords: ["near", "here", "hear", "clearly"],
    },
    confusionTraps: ["hair", "her", "he", "hi"],
    trapFix:
      "Gùa bắt đầu rõ bằng /ɪ/ rồi mới lướt êm xuống /ə/ — đừng dừng ở một âm đơn nhé!",
    homophones: ["here", "hear"],
  },
  ei: {
    viBridge:
      "Lướt mượt từ “e” sang “i” (nghe gần “ây” nhưng mở đầu bằng “e” rõ hơn).",
    handCheck: {
      kind: "mirror",
      label: "Khép dần khoé môi",
      cue: "Mở miệng nói “e” rồi kéo nhẹ khoé miệng lên “i” trong 1 hơi liền.",
    },
    miniSentence: {
      text: "Please wait at the train station today.",
      vi: "Xin hãy đợi ở nhà ga hôm nay.",
      focusWords: ["wait", "train", "station", "today"],
    },
    confusionTraps: ["wet", "white", "what", "wheat"],
    trapFix:
      "Âm đang bị ngắn thành /e/. Gùa lướt trọn sang âm /ɪ/ ở cuối từ nhé!",
    homophones: ["wait", "weight"],
  },
  ua: {
    viBridge: "Lướt êm từ “u” ngắn sang “ơ” nhẹ (nghe gần “ua” mềm mại).",
    handCheck: {
      kind: "mirror",
      label: "Mở dần từ tròn môi",
      cue: "Hơi tròn môi ở đầu âm rồi thả lỏng dần sang “ơ”.",
    },
    miniSentence: {
      text: "I am sure this city tour is pure fun.",
      vi: "Mình chắc chắn chuyến tham quan thành phố này rất vui.",
      focusWords: ["sure", "tour", "pure"],
    },
    confusionTraps: ["too", "two", "toe", "tall"],
    trapFix: "Gùa bắt đầu nhẹ ở /ʊ/ rồi thả lỏng hàm lướt êm xuống /ə/ nhé!",
    homophones: ["tour", "tore"],
  },
  oi: {
    viBridge:
      "Gần giống vần “oi” tiếng Việt, bắt đầu tròn môi rõ ở /ɔ/ rồi lướt lên /ɪ/.",
    handCheck: {
      kind: "mirror",
      label: "Tròn sang ngang",
      cue: "Môi tròn gọn ở đầu rồi mở ngang nhẹ về cuối âm.",
    },
    miniSentence: {
      text: "The young boy enjoys his noisy toy.",
      vi: "Cậu bé thích thú với món đồ chơi ồn ào.",
      focusWords: ["boy", "enjoys", "noisy", "toy"],
    },
    confusionTraps: ["buy", "by", "bay", "bow"],
    trapFix: "Gùa tròn môi rõ ngay từ đầu âm “o” trước khi lướt lên “i” nhé!",
  },
  ou: {
    viBridge:
      "Lướt từ “ơ” thả lỏng sang “u” tròn môi (khác “ô” cứng của tiếng Việt).",
    handCheck: {
      kind: "mirror",
      label: "Khép tròn môi ở cuối",
      cue: "Nhìn gương thấy môi bắt đầu thả lỏng rồi dần chu tròn nhỏ lại ở cuối.",
    },
    miniSentence: {
      text: "Go home slowly on the cold road.",
      vi: "Về nhà chậm rãi trên con đường lạnh nhé.",
      focusWords: ["Go", "home", "slowly", "cold", "road"],
    },
    confusionTraps: ["so", "saw", "shoe", "shop"],
    trapFix:
      "Đừng đọc cứng thành chữ “ô” tiếng Việt — bắt đầu nhẹ bằng /ə/ rồi mới chu tròn môi sang /ʊ/ nhé!",
  },
  ea: {
    viBridge: "Lướt êm từ “e” hơi mở sang “ơ” nhẹ (nghe gần “e-ơ” mềm mại).",
    handCheck: {
      kind: "mirror",
      label: "Mở hàm rồi thả lỏng",
      cue: "Mở miệng nói “e” rồi hạ nhẹ hơi thành “ơ” mà không khép miệng.",
    },
    miniSentence: {
      text: "She brushed her fair hair over there.",
      vi: "Cô ấy chải mái tóc sáng màu ở đằng kia.",
      focusWords: ["fair", "hair", "there"],
    },
    confusionTraps: ["here", "hear", "her", "hat"],
    trapFix:
      "Gùa mở hàm rõ hơn ở đầu âm /e/ (tránh khép thành /ɪə/ như “here”) nhé!",
    homophones: ["hair", "hare"],
  },
  ai: {
    viBridge:
      "Gần giống vần “ai” tiếng Việt, mở miệng rộng ở “a” rồi khép gọn sang “i”.",
    handCheck: {
      kind: "mirror",
      label: "Mở rộng rồi khép",
      cue: "Hàm mở rõ lúc bắt đầu rồi nâng nhẹ về cuối âm.",
    },
    miniSentence: {
      text: "My kind guide drives nicely at night.",
      vi: "Người hướng dẫn tử tế của mình lái xe êm vào buổi tối.",
      focusWords: ["My", "kind", "guide", "drives", "night"],
    },
    confusionTraps: ["may", "me", "more", "man"],
    trapFix:
      "Gùa mở rõ chữ “a” rồi kéo liền mạch lên “i” đừng cắt mất đuôi nhé!",
  },
  au: {
    viBridge:
      "Gần giống vần “ao” tiếng Việt nhưng cuối âm chu môi tròn rõ hơn về “u”.",
    handCheck: {
      kind: "mirror",
      label: "Mở to rồi chu tròn",
      cue: "Há miệng rõ ở “a” rồi chu môi tròn gọn ở cuối âm.",
    },
    miniSentence: {
      text: "We found a quiet house outside town.",
      vi: "Chúng mình tìm được ngôi nhà yên tĩnh ngoài thị trấn.",
      focusWords: ["found", "house", "outside", "town"],
    },
    confusionTraps: ["car", "call", "coat", "cat"],
    trapFix:
      "Gùa nhớ chu môi tròn rõ về /ʊ/ ở cuối từ thay vì dừng ở /ɑː/ nhé!",
  },
  p: {
    viBridge:
      "Giống “p” nhưng phải BẬT GIÓ MẠNH ra ngoài (mạnh hơn “p” tiếng Việt rất nhiều).",
    handCheck: {
      kind: "palm",
      label: "Tay trước miệng",
      cue: "Đưa lòng bàn tay cách miệng 5cm: cảm thấy một làn gió mát bật mạnh vào tay!",
    },
    miniSentence: {
      text: "Please pack a pink pen and paper.",
      vi: "Hãy bỏ một cây bút hồng và giấy vào túi nhé.",
      focusWords: ["Please", "pack", "pink", "pen", "paper"],
    },
    confusionTraps: ["bee", "be", "b", "bay", "pay"],
    trapFix:
      "Luồng gió bật còn hơi nhẹ nên máy nghe thành /b/. Gùa mím chặt 2 môi, không rung cổ rồi bật mạnh hơi vào lòng bàn tay nhé!",
    homophones: ["pea", "pee", "p"],
  },
  b: {
    viBridge:
      "Giống chữ “b” tiếng Việt, mím 2 môi và RUNG cổ họng, không bật gió mạnh.",
    handCheck: {
      kind: "throat",
      label: "Chạm cổ họng",
      cue: "Đặt 2 ngón tay lên cổ họng: thấy cổ rung rõ, lòng bàn tay trước miệng hầu như không thấy gió.",
    },
    miniSentence: {
      text: "My brother bought a big blue boat.",
      vi: "Anh trai mình đã mua một chiếc thuyền xanh lớn.",
      focusWords: ["brother", "bought", "big", "blue", "boat"],
    },
    confusionTraps: ["coat", "port", "pot", "pote"],
    trapFix:
      "Gùa thả nhẹ gió và đặt tay lên cổ cho dây thanh rung rõ khi mở 2 môi nhé!",
  },
  t: {
    viBridge:
      "Đầu lưỡi chạm chân răng trên rồi BẬT GIÓ SẮC (không giống “t” bẹt tiếng Việt).",
    handCheck: {
      kind: "palm",
      label: "Tay trước miệng",
      cue: "Đưa tay trước miệng: cảm nhận luồng gió bật sắc khi hạ đầu lưỡi, cổ họng đứng yên.",
    },
    miniSentence: {
      text: "Take time to drink two cups of tea.",
      vi: "Dành thời gian uống hai tách trà nhé.",
      focusWords: ["Take", "time", "two", "tea"],
    },
    confusionTraps: ["d", "dee", "day", "sea", "see", "key"],
    trapFix:
      "Gùa đặt đầu lưỡi chạm chân răng cửa trên và bật một luồng gió rõ ra tay nhé!",
    homophones: ["tea", "tee", "t"],
  },
  d: {
    viBridge:
      "Đặt lưỡi y hệt /t/ (sau chân răng trên) nhưng RUNG cổ họng, không bật gió.",
    handCheck: {
      kind: "throat",
      label: "Chạm cổ họng",
      cue: "Đặt tay lên cổ họng: cảm nhận độ rung rõ ngay lúc đầu lưỡi tách khỏi chân răng trên.",
    },
    miniSentence: {
      text: "Dad walked the dog down the garden.",
      vi: "Bố dắt chú cún đi dạo xuống khu vườn.",
      focusWords: ["Dad", "dog", "down", "garden"],
    },
    confusionTraps: ["talk", "tog", "dock", "log"],
    trapFix:
      "Gùa đặt tay lên cổ cho rung rõ và bật nhẹ lưỡi khỏi chân răng trên (đặc biệt nhớ đọc nhẹ /d/ cuối từ) nhé!",
  },
  tsh: {
    viBridge:
      "Giống “ch” tiếng Việt nhưng CHU MÔI TRÒN và BẬT HƠI SẮC mạnh hơn hẳn.",
    handCheck: {
      kind: "palm",
      label: "Chu môi + bật gió",
      cue: "Chu tròn 2 môi, đặt tay trước miệng thấy luồng gió sắc bật dứt khoát.",
    },
    miniSentence: {
      text: "Choose cheap cheese at the kitchen table.",
      vi: "Chọn phô mai giá mềm ở bàn bếp nhé.",
      focusWords: ["Choose", "cheap", "cheese", "kitchen"],
    },
    confusionTraps: ["she's", "sheep", "seas", "keys", "tease", "jeep"],
    trapFix:
      "Đừng đọc bẹt môi như “ch” tiếng Việt hay thổi dài thành /ʃ/. Chu môi tròn, chặn hơi nhẹ rồi bật dứt khoát nhé!",
  },
  dzh: {
    viBridge:
      "Khẩu hình y hệt /tʃ/ (chu môi tròn) nhưng RUNG CỔ HỌNG dày và vang.",
    handCheck: {
      kind: "throat",
      label: "Chu môi + rung cổ",
      cue: "Chu môi tròn như /tʃ/ và đặt tay lên cổ thấy dây thanh rung mạnh ngay lúc bật.",
    },
    miniSentence: {
      text: "June is a joyful month for my new job.",
      vi: "Tháng Sáu là tháng vui vẻ cho công việc mới của mình.",
      focusWords: ["June", "joyful", "job"],
    },
    confusionTraps: ["tune", "soon", "dune", "choon", "chew"],
    trapFix:
      "Đừng đọc thành “d” hay “gi” tiếng Việt. Gùa chu môi tròn giống /tʃ/ rồi rung cổ thật dày nhé!",
  },
  k: {
    viBridge:
      "Giống “c/k” tiếng Việt nhưng bật gió mạnh từ cuống lưỡi, nhất là đầu từ.",
    handCheck: {
      kind: "palm",
      label: "Tay trước miệng",
      cue: "Cổ họng không rung, thấy luồng hơi bật sắc từ phía sau miệng ra lòng bàn tay.",
    },
    miniSentence: {
      text: "Keep your calm car key in the pocket.",
      vi: "Giữ chìa khoá xe trong túi áo nhé.",
      focusWords: ["Keep", "calm", "car", "key", "pocket"],
    },
    confusionTraps: ["gar", "bar", "far", "star"],
    trapFix:
      "Gùa nâng cuống lưỡi chặn kín phía sau vòm miệng rồi bật mạnh một làn hơi rõ nhé!",
  },
  g: {
    viBridge:
      "Đặt cuống lưỡi y hệt /k/ nhưng bật êm và RUNG cổ họng (khác “g” xát tiếng Việt).",
    handCheck: {
      kind: "throat",
      label: "Chạm cổ họng",
      cue: "Đặt tay lên cổ: cảm thấy rung rõ ngay lúc cuống lưỡi hạ xuống.",
    },
    miniSentence: {
      text: "Let's go to the green garden together.",
      vi: "Cùng đi tới khu vườn xanh mát nhé.",
      focusWords: ["go", "green", "garden", "together"],
    },
    confusionTraps: ["co", "coat", "so", "no"],
    trapFix:
      "Gùa chặn nhẹ cuống lưỡi rồi bật êm có rung cổ (không để bật gió mạnh thành /k/) nhé!",
  },
  f: {
    viBridge:
      "Răng cửa trên chạm nhẹ môi dưới rồi thổi gió êm (giống “ph” nhưng rõ hơi xát hơn).",
    handCheck: {
      kind: "mirror",
      label: "Răng chạm môi dưới",
      cue: "Nhìn gương thấy răng cửa trên đặt nhẹ lên mép trong môi dưới, cổ họng không rung.",
    },
    miniSentence: {
      text: "Five friendly friends flew very far.",
      vi: "Năm người bạn thân thiện đã bay rất xa.",
      focusWords: ["Five", "friendly", "friends", "flew", "far"],
    },
    confusionTraps: ["ply", "buy", "by", "lie", "high", "fry"],
    trapFix:
      "Gùa đặt răng cửa trên chạm nhẹ môi dưới rồi thổi gió dài (không mím 2 môi như /p/) nhé!",
  },
  v: {
    viBridge:
      "Đặt răng trên chạm môi dưới y hệt /f/ nhưng RUNG cổ họng rõ rệt.",
    handCheck: {
      kind: "throat",
      label: "Răng môi + rung cổ",
      cue: "Răng trên chạm môi dưới, đặt tay lên cổ thấy rung rì rầm như tiếng ong nhỏ.",
    },
    miniSentence: {
      text: "We visited a very lovely village.",
      vi: "Chúng mình đã thăm một ngôi làng rất đáng yêu.",
      focusWords: ["visited", "very", "lovely", "village"],
    },
    confusionTraps: ["fideo", "bideo", "will", "feel", "fine"],
    trapFix:
      "Gùa đặt răng trên chạm môi dưới (đừng đọc như “v” lỏng tiếng Việt) và rung cổ thật rõ nhé!",
  },
  "th-voiceless": {
    viBridge:
      "Không giống “th” hay “x” tiếng Việt — chỉ cần thè nhẹ đầu lưỡi giữa 2 răng rồi thổi gió êm.",
    handCheck: {
      kind: "mirror",
      label: "Nhìn gương",
      cue: "Thấy đầu lưỡi ló nhẹ 2mm giữa 2 hàm răng, đặt tay trước miệng thấy luồng gió mát, cổ không rung.",
    },
    miniSentence: {
      text: "I think this Thursday is healthy.",
      vi: "Mình nghĩ thứ Năm này thật lành mạnh.",
      focusWords: ["think", "Thursday", "healthy"],
    },
    confusionTraps: [
      "sin",
      "tin",
      "fin",
      "sing",
      "sink",
      "thing",
      "seen",
      "teen",
    ],
    trapFix:
      "Máy nghe hơi giống chữ “s/t” vì đầu lưỡi còn tụt sau răng. Gùa thè nhẹ đầu lưỡi ló ra giữa 2 răng rồi thổi gió êm lại nhé!",
  },
  "th-voiced": {
    viBridge:
      "Cũng thè nhẹ đầu lưỡi giữa 2 răng y hệt /θ/, nhưng RUNG cổ họng thật rõ (không đọc thành “dít/đít”).",
    handCheck: {
      kind: "throat",
      label: "Lưỡi giữa răng + rung cổ",
      cue: "Đầu lưỡi kẹp nhẹ giữa 2 răng, đặt tay lên cổ thấy cổ rung rì rầm rõ rệt.",
    },
    miniSentence: {
      text: "This weather is better than that.",
      vi: "Thời tiết này dễ chịu hơn hôm đó.",
      focusWords: ["This", "weather", "than", "that"],
    },
    confusionTraps: ["dis", "zis", "is", "his", "dish", "dit", "kiss"],
    trapFix:
      "Đừng bật lưỡi sau răng thành chữ “d/đ”. Gùa kẹp nhẹ đầu lưỡi giữa 2 răng và giữ cổ họng rung êm nhé!",
  },
  s: {
    viBridge:
      "Giống chữ “x” tiếng Việt, kéo khoé miệng nhẹ và thổi luồng gió mảnh qua kẽ răng.",
    handCheck: {
      kind: "palm",
      label: "Gió mảnh, không rung",
      cue: "Đầu lưỡi gần sau răng cửa, thổi tiếng “xì” mảnh và cổ họng hoàn toàn đứng yên.",
    },
    miniSentence: {
      text: "Six students sit in a sunny space.",
      vi: "Sáu sinh viên ngồi trong một không gian ngập nắng.",
      focusWords: ["Six", "students", "sit", "sunny", "space"],
    },
    confusionTraps: ["she", "tea", "key", "zee"],
    trapFix:
      "Gùa kéo nhẹ môi sang hai bên (không chu môi sang /ʃ/) và thổi gió mảnh nhé!",
    homophones: ["see", "sea", "c"],
  },
  z: {
    viBridge:
      "Đặt miệng y hệt /s/ nhưng RUNG cổ họng thành tiếng ong vo ve “zzzz” (nhất là ở cuối từ).",
    handCheck: {
      kind: "throat",
      label: "Rung cổ tiếng ong",
      cue: "Đặt 2 ngón tay lên cổ họng: thấy cổ rung mạnh “zzzz” liên tục.",
    },
    miniSentence: {
      text: "My cozy zoo always plays jazz music.",
      vi: "Sở thú ấm cúng luôn bật nhạc jazz.",
      focusWords: ["cozy", "zoo", "always", "plays", "music"],
    },
    confusionTraps: ["sue", "shoe", "do", "you", "two"],
    trapFix:
      "Âm đang thiếu độ rung nên nghe giống /s/. Gùa giữ nguyên khẩu hình /s/ và đặt tay lên cổ để rung rõ nhé!",
  },
  sh: {
    viBridge:
      "Y hệt tiếng “suỵt!” khi bảo ai đó giữ yên lặng — CHU MÔI TRÒN và thổi gió dày.",
    handCheck: {
      kind: "mirror",
      label: "Chu môi “suỵt!”",
      cue: "Nhìn gương thấy 2 môi chu tròn ra trước rõ rệt, cổ họng không rung.",
    },
    miniSentence: {
      text: "She bought fresh fish at the corner shop.",
      vi: "Cô ấy mua cá tươi ở cửa hàng góc phố.",
      focusWords: ["She", "fresh", "fish", "shop"],
    },
    confusionTraps: ["sal", "sell", "cell", "see", "sea", "saw"],
    trapFix:
      "Môi đang hơi dẹt nên âm trôi sang /s/. Gùa chu môi tròn ra trước như lúc ra hiệu “suỵt!” nhé!",
  },
  zh: {
    viBridge:
      "Chu môi tròn y hệt /ʃ/ (“suỵt!”) nhưng RUNG cổ họng êm ái (như trong usually, vision).",
    handCheck: {
      kind: "throat",
      label: "Chu môi + rung cổ",
      cue: "Chu môi tròn như /ʃ/, chạm tay lên cổ thấy rung đều và mềm.",
    },
    miniSentence: {
      text: "I usually watch television for pleasure.",
      vi: "Mình thường xem tivi để thư giãn.",
      focusWords: ["usually", "television", "pleasure"],
    },
    confusionTraps: ["mission", "fishing", "visit", "version"],
    trapFix:
      "Gùa chu môi tròn và rung cổ họng nhẹ, êm (không đọc thành “d” hay “s” cứng) nhé!",
  },
  m: {
    viBridge:
      "Y hệt chữ “m” tiếng Việt — nhớ khép 2 môi lại rõ cả khi /m/ đứng cuối từ như time, home!",
    handCheck: {
      kind: "nose",
      label: "Chạm cánh mũi",
      cue: "Mím 2 môi, đặt nhẹ ngón tay lên cánh mũi thấy mũi rung êm.",
    },
    miniSentence: {
      text: "My warm mum makes time for me.",
      vi: "Mẹ ấm áp của mình luôn dành thời gian cho mình.",
      focusWords: ["My", "warm", "mum", "makes", "time", "me"],
    },
    confusionTraps: ["men", "pan", "fan", "van", "nan"],
    trapFix: "Gùa khép kín 2 môi và để hơi ngân nhẹ qua mũi nhé!",
  },
  n: {
    viBridge:
      "Y hệt chữ “n” tiếng Việt — đặt đầu lưỡi chạm chân răng trên để hơi thoát lên mũi.",
    handCheck: {
      kind: "nose",
      label: "Chạm cánh mũi",
      cue: "Đầu lưỡi chạm sau răng cửa trên, sờ cánh mũi thấy rung nhẹ.",
    },
    miniSentence: {
      text: "Nine nice neighbours live near now.",
      vi: "Chín người hàng xóm tốt bụng giờ sống ở gần đây.",
      focusWords: ["Nine", "nice", "neighbours", "near", "now"],
    },
    confusionTraps: ["how", "cow", "allow", "low"],
    trapFix:
      "Gùa chạm chắc đầu lưỡi lên chân răng trên và ngân nhẹ qua mũi nhé!",
  },
  ng: {
    viBridge:
      "Y hệt âm “ng” cuối trong “sáng, vàng” tiếng Việt — KHÔNG đọc tách thêm chữ “g” ở cuối.",
    handCheck: {
      kind: "nose",
      label: "Chạm cánh mũi",
      cue: "Nâng cuống lưỡi chạm cuối vòm miệng, chạm cánh mũi thấy rung êm (bịt mũi lại âm sẽ tắt).",
    },
    miniSentence: {
      text: "She loves singing long morning songs.",
      vi: "Cô ấy thích hát những bài hát buổi sáng dài.",
      focusWords: ["singing", "long", "morning", "songs"],
    },
    confusionTraps: ["sin", "thin", "seen", "sink", "thing"],
    trapFix:
      "Đầu lưỡi đang chạm răng trước thành /n/. Gùa hạ đầu lưỡi, nâng cuống lưỡi phía sau để hơi ngân lên mũi nhé!",
  },
  h: {
    viBridge:
      "Giống chữ “h” tiếng Việt nhưng nhẹ và thoáng hơn, như đang hà hơi làm mờ mặt kính.",
    handCheck: {
      kind: "palm",
      label: "Hà hơi ấm",
      cue: "Đưa lòng bàn tay trước miệng: thấy làn hơi ấm nhẹ phả ra, cổ họng không rung.",
    },
    miniSentence: {
      text: "Her happy habit helps her feel healthy.",
      vi: "Thói quen vui vẻ giúp cô ấy thấy khoẻ mạnh.",
      focusWords: ["Her", "happy", "habit", "helps", "healthy"],
    },
    confusionTraps: ["at", "cat", "bat", "rat", "hot"],
    trapFix:
      "Gùa thả lỏng cổ họng và hà một làn hơi ấm rõ trước khi vào nguyên âm nhé!",
  },
  l: {
    viBridge:
      "Đầu lưỡi chạm chắc chân răng trên (cả ở cuối từ như feel, school cũng phải chạm lưỡi lên!).",
    handCheck: {
      kind: "mirror",
      label: "Đầu lưỡi chạm lợi",
      cue: "Mở nhẹ miệng thấy đầu lưỡi chạm ngay sau răng cửa trên, hơi đi vòng 2 bên lưỡi.",
    },
    miniSentence: {
      text: "I really love little clear lakes.",
      vi: "Mình thật sự yêu những hồ nước nhỏ trong xanh.",
      focusWords: ["really", "love", "little", "clear", "lakes"],
    },
    confusionTraps: ["rough", "dove", "glove", "rub", "of"],
    trapFix: "Gùa chạm rõ đầu lưỡi vào chân răng cửa trên rồi mới thả âm nhé!",
  },
  r: {
    viBridge:
      "KHÔNG rung bần bật như “r” tiếng Việt — chỉ chu nhẹ môi và cuộn đầu lưỡi lơ lửng không chạm răng.",
    handCheck: {
      kind: "mirror",
      label: "Chu môi + lưỡi lơ lửng",
      cue: "Môi hơi chu ra trước, đầu lưỡi cong nhẹ hướng lên nhưng KHÔNG chạm vào bất cứ đâu.",
    },
    miniSentence: {
      text: "I read really great stories in a red room.",
      vi: "Mình đọc những câu chuyện rất hay trong căn phòng đỏ.",
      focusWords: ["read", "really", "great", "red", "room"],
    },
    confusionTraps: ["led", "bed", "wed", "head", "said"],
    trapFix:
      "Đầu lưỡi đang chạm răng thành /l/ hoặc thiếu chu môi. Gùa chu nhẹ môi và cuộn đầu lưỡi lơ lửng không chạm lợi nhé!",
    homophones: ["red", "read"],
  },
  w: {
    viBridge:
      "Chu môi tròn nhỏ như sắp nói chữ “u” rồi mở nhanh sang nguyên âm sau (không đọc thành “v”!).",
    handCheck: {
      kind: "mirror",
      label: "Chu môi hình chữ O nhỏ",
      cue: "Hai môi chu tròn nhỏ (răng KHÔNG chạm môi dưới) rồi bật mở nhanh.",
    },
    miniSentence: {
      text: "We walk in warm weather every week.",
      vi: "Chúng mình đi bộ trong tiết trời ấm áp mỗi tuần.",
      focusWords: ["We", "walk", "warm", "weather", "week"],
    },
    confusionTraps: ["vet", "bet", "get", "met", "pet"],
    trapFix:
      "Răng đang chạm môi thành /v/. Gùa giữ 2 môi tròn nhỏ không chạm răng rồi bật mở nhẹ sang nguyên âm nhé!",
  },
  j: {
    viBridge:
      "Giống âm “i” lướt nhanh sang nguyên âm sau (nghe gần “dơ/da” rất mềm, không xát mạnh).",
    handCheck: {
      kind: "throat",
      label: "Lướt mềm từ “i”",
      cue: "Nâng giữa lưỡi như chuẩn bị nói “i” rồi trượt thật nhanh sang nguyên âm kế tiếp.",
    },
    miniSentence: {
      text: "Yes, young learners improve every year.",
      vi: "Đúng rồi, người học trẻ tiến bộ mỗi năm.",
      focusWords: ["Yes", "young", "year"],
    },
    confusionTraps: ["guess", "less", "chess", "dress", "jest"],
    trapFix:
      "Đừng đọc cứng thành “gi/d” bật mạnh. Bắt đầu mềm như chữ “i” rồi trượt liền sang nguyên âm nhé!",
  },
};

export function getPhonemeCoach(phoneme: IpaPhoneme): PhonemeCoach {
  return PHONEME_COACH[phoneme.id] ?? PHONEME_COACH["th-voiceless"];
}

export type StageProgress = {
  stage: IpaRoadmapStage;
  done: number;
  total: number;
  completed: boolean;
  nextPhonemeId: string;
};

export function computeRoadmapProgress(
  masteredIds: readonly string[],
): StageProgress[] {
  const mastered = new Set(masteredIds);
  return IPA_ROADMAP_STAGES.map((stage) => {
    const done = stage.phonemeIds.filter((id) => mastered.has(id)).length;
    const nextPhonemeId =
      stage.phonemeIds.find((id) => !mastered.has(id)) ?? stage.phonemeIds[0];
    return {
      stage,
      done,
      total: stage.phonemeIds.length,
      completed: done === stage.phonemeIds.length,
      nextPhonemeId,
    };
  });
}

/**
 * Selects a bite-sized 3-sound daily warm-up from the earliest unfinished roadmap
 * stage so beginners never face a wall of 44 sounds. Optional `excludeIds`
 * rotates away from sounds just practiced in the current session.
 */
export function pickDailyWarmup(
  masteredIds: readonly string[],
  count = 3,
  excludeIds: readonly string[] = [],
): string[] {
  const mastered = new Set(masteredIds);
  const excluded = new Set(excludeIds);
  const picked: string[] = [];

  // Pass 1: unmastered sounds not just practiced in the current session
  for (const stage of IPA_ROADMAP_STAGES) {
    for (const id of stage.phonemeIds) {
      if (!mastered.has(id) && !excluded.has(id) && !picked.includes(id)) {
        picked.push(id);
        if (picked.length >= count) return picked;
      }
    }
  }

  // Pass 2: remaining unmastered sounds if fewer than `count` unseen remain
  for (const stage of IPA_ROADMAP_STAGES) {
    for (const id of stage.phonemeIds) {
      if (!mastered.has(id) && !picked.includes(id)) {
        picked.push(id);
        if (picked.length >= count) return picked;
      }
    }
  }

  // Pass 3: all 44 mastered -> light refresher from high-impact Vietnamese sounds
  for (const item of TRICKY_VI_PHONEMES) {
    if (!excluded.has(item.id) && !picked.includes(item.id)) {
      picked.push(item.id);
      if (picked.length >= count) return picked;
    }
  }
  for (const item of TRICKY_VI_PHONEMES) {
    if (!picked.includes(item.id)) {
      picked.push(item.id);
      if (picked.length >= count) break;
    }
  }
  return picked.slice(0, count);
}

export type FeedbackErrorKind =
  | "exact"
  | "final-drop"
  | "consonant-sub"
  | "vowel-shift"
  | "stress-or-pace"
  | "quiet";

export type VoiceCheckOutcome = {
  status: "matched" | "trap" | "retry";
  heard: string;
  headline: string;
  guidance: string;
  /** Short coach badge naming the exact root cause (e.g. "Rớt âm cuối"). */
  diagnosisTag?: string;
  /** Structured category for session coaching analytics. */
  errorKind?: FeedbackErrorKind;
  /** Target word/phrase for clear side-by-side comparison. */
  targetWord?: string;
  /** Warm specific praise for what the learner already did right. */
  praise?: string;
  /** Single concrete 10-second physical mouth adjustment to try next. */
  mouthStep?: string;
};

const SPOKEN_DIGIT_WORDS: Record<string, string> = {
  "0": "zero",
  "1": "one",
  "2": "two",
  "3": "three",
  "4": "four",
  "5": "five",
  "6": "six",
  "7": "seven",
  "8": "eight",
  "9": "nine",
  "10": "ten",
  "11": "eleven",
  "12": "twelve",
  "13": "thirteen",
  "14": "fourteen",
  "15": "fifteen",
  "16": "sixteen",
  "17": "seventeen",
  "18": "eighteen",
  "19": "nineteen",
  "20": "twenty",
};

/**
 * Exact British RP homophones & UK/US spelling equivalents so SpeechRecognition
 * transcriptions like `"no"` for `"know"`, `"right"` for `"write"`, or `"their"`
 * for `"there"` are rewarded honestly instead of falsely rejected.
 */
const ENGLISH_HOMOPHONES: Record<string, readonly string[]> = {
  see: ["sea", "c"],
  sea: ["see"],
  pea: ["pee", "p"],
  tea: ["tee", "t"],
  be: ["bee", "b"],
  bee: ["be"],
  wait: ["weight"],
  hair: ["hare"],
  here: ["hear"],
  hear: ["here"],
  wear: ["where"],
  where: ["wear"],
  know: ["no"],
  no: ["know"],
  right: ["write"],
  write: ["right"],
  red: ["read"],
  read: ["red"],
  would: ["wood"],
  wood: ["would"],
  there: ["their", "they're"],
  their: ["there", "they're"],
  weather: ["whether"],
  whole: ["hole"],
  week: ["weak"],
  boy: ["buoy"],
  shoot: ["chute"],
  tour: ["tore"],
  poor: ["pour"],
  sun: ["son"],
  buy: ["by", "bye"],
  blue: ["blew"],
  new: ["knew"],
  hour: ["our"],
  flower: ["flour"],
  meet: ["meat"],
  peace: ["piece"],
  pair: ["pear"],
  road: ["rode"],
  great: ["grate"],
  mail: ["male"],
  sail: ["sale"],
  tail: ["tale"],
  die: ["dye"],
  high: ["hi"],
  not: ["knot"],
  dear: ["deer"],
  fair: ["fare"],
  bear: ["bare"],
  some: ["sum"],
  way: ["weigh"],
  plane: ["plain"],
  rain: ["reign"],
  night: ["knight"],
  so: ["sew"],
  two: ["to", "too"],
  to: ["two", "too"],
  too: ["two", "to"],
  four: ["for"],
  for: ["four"],
  eight: ["ate"],
  one: ["won"],
  caught: ["court"],
  board: ["bored"],
  hall: ["haul"],
  you: ["u"],
  air: ["heir"],
  key: ["quay"],
  cozy: ["cosy"],
  cosy: ["cozy"],
  mom: ["mum"],
  mum: ["mom"],
  neighbours: ["neighbors"],
  neighbors: ["neighbours"],
};

function normalizeSpeechToken(text: string): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  return cleaned
    .split(" ")
    .map((tok) => SPOKEN_DIGIT_WORDS[tok] ?? tok)
    .join(" ");
}

function stripApostrophe(token: string): string {
  return token.replaceAll("'", "");
}

function sentenceTokenMatches(
  targetWord: string,
  altWords: ReadonlySet<string>,
  altWordsNoApos: ReadonlySet<string>,
): boolean {
  if (
    altWords.has(targetWord) ||
    altWordsNoApos.has(stripApostrophe(targetWord))
  ) {
    return true;
  }
  const homos = ENGLISH_HOMOPHONES[targetWord];
  if (!homos) return false;
  return homos.some(
    (h) => altWords.has(h) || altWordsNoApos.has(stripApostrophe(h)),
  );
}

const DROPPABLE_ENDINGS: readonly {
  suffix: string;
  label: string;
  cue: string;
}[] = [
  {
    suffix: "th",
    label: "âm cuối /θ/ (th)",
    cue: "Giữ thêm nửa nhịp ở cuối từ rồi thè nhẹ đầu lưỡi giữa 2 răng thổi gió êm.",
  },
  {
    suffix: "sh",
    label: "âm cuối /ʃ/ (sh)",
    cue: "Chốt cuối từ bằng nhịp chu môi thổi gió êm thay vì ngắt ngang nguyên âm.",
  },
  {
    suffix: "ch",
    label: "âm cuối /tʃ/ (ch)",
    cue: "Chu môi bật gọn nhịp /tʃ/ ở cuối từ để nghe rõ nét.",
  },
  {
    suffix: "ed",
    label: "đuôi quá khứ -ed",
    cue: "Nhớ bật nhẹ /t/, /d/ hoặc thêm /ɪd/ ở cuối từ — đây là chỗ dễ mất điểm nhất khi thi VSTEP.",
  },
  {
    suffix: "es",
    label: "đuôi -es",
    cue: "Nhớ phát rõ vần cuối /ɪz/ hoặc /z/ ở cuối từ thay vì bỏ rơi âm cuối.",
  },
  {
    suffix: "ng",
    label: "âm mũi cuối /ŋ/ (ng)",
    cue: "Nâng cuống lưỡi để hơi vang lên mũi ở cuối từ thay vì ngắt sớm.",
  },
  {
    suffix: "s",
    label: "đuôi -s (/s/ hoặc /z/)",
    cue: "Thêm 1 tiếng xì nhẹ /s/ hoặc rung /z/ ở cuối từ để câu nói chuẩn ngữ pháp và tự nhiên hơn.",
  },
  {
    suffix: "t",
    label: "âm cuối /t/",
    cue: "Chạm nhẹ đầu lưỡi lên chân răng trên và bật gọn 1 hơi /t/ ở cuối từ.",
  },
  {
    suffix: "d",
    label: "âm cuối /d/",
    cue: "Chạm nhẹ đầu lưỡi sau răng trên và rung nhẹ cổ họng chốt cuối từ.",
  },
  {
    suffix: "k",
    label: "âm cuối /k/",
    cue: "Nâng cuống lưỡi bật nhẹ tiếng /k/ ở cuối từ thay vì bỏ lửng.",
  },
  {
    suffix: "p",
    label: "âm cuối /p/",
    cue: "Khép nhẹ 2 môi chốt âm /p/ ở cuối từ để tách hẳn khỏi các từ mở.",
  },
  {
    suffix: "v",
    label: "âm cuối /v/",
    cue: "Chạm nhẹ răng trên lên môi dưới và rung cổ chốt cuối từ.",
  },
  {
    suffix: "f",
    label: "âm cuối /f/",
    cue: "Chạm nhẹ răng trên lên môi dưới và thổi nhẹ 1 làn hơi gió chốt cuối từ.",
  },
];

/**
 * Detects whether the learner pronounced the word stem cleanly but dropped the
 * final English consonant or `-s/-ed` inflection (e.g. `health -> hell`,
 * `worked -> work`, `books -> book`, `seat -> see`).
 */
export function detectDroppedEnding(
  targetClean: string,
  heardClean: string,
): { label: string; cue: string } | null {
  if (!targetClean || !heardClean || targetClean === heardClean) return null;
  if (targetClean.length < 3 || heardClean.length < 2) return null;
  // Special high-frequency VSTEP stems where dropping the ending changes spelling slightly
  if (
    targetClean === "health" &&
    (heardClean === "hell" || heardClean === "help")
  ) {
    return DROPPABLE_ENDINGS[0];
  }
  if (targetClean === "gives" && heardClean === "give") {
    return DROPPABLE_ENDINGS[6];
  }
  if (
    targetClean.endsWith("ed") &&
    (heardClean === targetClean.slice(0, -2) ||
      heardClean === targetClean.slice(0, -1))
  ) {
    return DROPPABLE_ENDINGS[3];
  }
  for (const rule of DROPPABLE_ENDINGS) {
    if (
      targetClean.endsWith(rule.suffix) &&
      targetClean.length - rule.suffix.length >= 2
    ) {
      const stem = targetClean.slice(0, -rule.suffix.length);
      if (heardClean === stem || heardClean === `${stem}e`) {
        return { label: rule.label, cue: rule.cue };
      }
    }
  }
  return null;
}

/**
 * Dynamic Vietnamese L1 substitution classifier across all 44 phonemes and
 * all 4 example words (not just the single anchor word).
 */
function detectDynamicSubstitution(
  phoneme: IpaPhoneme,
  targetClean: string,
  heardClean: string,
  coach: PhonemeCoach,
): {
  errorKind: FeedbackErrorKind;
  diagnosisTag: string;
  praise: string;
  mouthStep: string;
} | null {
  if (!heardClean || heardClean === targetClean) return null;

  // Dynamic onset / core checks for any example word of this phoneme
  const id = phoneme.id;
  if (id === "th-voiceless") {
    const rest = targetClean.startsWith("th") ? targetClean.slice(2) : "";
    if (
      (rest &&
        ["s", "t", "f", "p", "d"].some((p) => heardClean === `${p}${rest}`)) ||
      (targetClean === "think" &&
        ["sink", "tink", "thing", "pink", "fink"].includes(heardClean)) ||
      (targetClean === "thank" &&
        ["sank", "tank", "bank", "fang"].includes(heardClean))
    ) {
      return {
        errorKind: "consonant-sub",
        diagnosisTag: "Lệch đầu lưỡi (/θ/ → /s, t/)",
        praise:
          "Phần vần và nhịp từ đã đúng — chỉ cần đổi vị trí đầu lưỡi ở âm /θ/!",
        mouthStep: coach.trapFix,
      };
    }
  }
  if (id === "th-voiced") {
    const rest = targetClean.startsWith("th") ? targetClean.slice(2) : "";
    if (rest && ["d", "z", "t"].some((p) => heardClean === `${p}${rest}`)) {
      return {
        errorKind: "consonant-sub",
        diagnosisTag: "Bật cứng /d/ thay vì kẹp lưỡi /ð/",
        praise:
          "Gùa đã giữ được độ rung cổ — giờ chỉ cần đưa đầu lưỡi ra nhẹ giữa 2 răng!",
        mouthStep: coach.trapFix,
      };
    }
  }
  if (id === "sh") {
    const rest = targetClean.startsWith("sh") ? targetClean.slice(2) : "";
    if (rest && (heardClean === `s${rest}` || heardClean === `ch${rest}`)) {
      return {
        errorKind: "consonant-sub",
        diagnosisTag: "Chưa chu môi tròn (/ʃ/ → /s/)",
        praise:
          "Luồng hơi gió đã rất êm — chỉ cần chu tròn 2 môi ra trước rõ hơn!",
        mouthStep: coach.trapFix,
      };
    }
  }
  if (id === "tsh") {
    const rest = targetClean.startsWith("ch") ? targetClean.slice(2) : "";
    if (rest && (heardClean === `sh${rest}` || heardClean === `s${rest}`)) {
      return {
        errorKind: "consonant-sub",
        diagnosisTag: "Thiếu nhịp bật sắc (/tʃ/ → /ʃ/)",
        praise:
          "Khẩu hình chu môi đã đúng hướng — thêm 1 nhịp chặn hơi rồi bật gọn là chuẩn!",
        mouthStep: coach.trapFix,
      };
    }
  }
  if (id === "p" || id === "t" || id === "k") {
    const pairs: Record<string, string> = { p: "b", t: "d", k: "g" };
    const voicedChar = pairs[id];
    if (
      targetClean.startsWith(id) &&
      heardClean === `${voicedChar}${targetClean.slice(1)}`
    ) {
      return {
        errorKind: "consonant-sub",
        diagnosisTag: `Bật hơi còn nhẹ (/${phoneme.symbol}/ → /${voicedChar}/)`,
        praise:
          "Vị trí đặt môi/lưỡi đã chuẩn — chỉ cần tăng lực hơi gió và không rung cổ!",
        mouthStep: coach.trapFix,
      };
    }
  }
  if (id === "l" || id === "r") {
    const swapped =
      id === "l"
        ? targetClean.replace(/^l/, "r")
        : targetClean.replace(/^r/, "l");
    if (swapped !== targetClean && heardClean === swapped) {
      return {
        errorKind: "consonant-sub",
        diagnosisTag: "Lẫn đầu lưỡi /l/ ↔ /r/",
        praise:
          "Phần vần đằng sau rất rõ — chỉ cần chỉnh đúng đầu lưỡi ở đầu từ!",
        mouthStep: coach.trapFix,
      };
    }
  }
  if (
    id === "ng" &&
    targetClean.endsWith("ng") &&
    heardClean === targetClean.slice(0, -1)
  ) {
    return {
      errorKind: "consonant-sub",
      diagnosisTag: "Chưa đẩy hơi lên mũi (/ŋ/ → /n/)",
      praise:
        "Âm đầu và nguyên âm rất rõ — chỉ cần hạ nắp mũi để âm cuối vang nhẹ lên mũi!",
      mouthStep: coach.trapFix,
    };
  }
  if (phoneme.group === "monophthong" || phoneme.group === "diphthong") {
    // Same consonant frame, different vowel core (e.g. sheep/ship, bad/bed, work/walk, pool/pull)
    if (
      targetClean.length >= 3 &&
      heardClean.length >= 3 &&
      targetClean[0] === heardClean[0] &&
      targetClean[targetClean.length - 1] === heardClean[heardClean.length - 1]
    ) {
      return {
        errorKind: "vowel-shift",
        diagnosisTag: "Lệch độ dài / độ mở nguyên âm",
        praise:
          "Phụ âm đầu và phụ âm cuối đều rõ ràng — chỉ cần chỉnh lại khẩu hình nguyên âm ở giữa!",
        mouthStep: coach.trapFix,
      };
    }
  }
  return null;
}

/**
 * Evaluates live SpeechRecognition alternatives for either a single target word
 * or a short shadowing sentence, returning structured 3-part encouraging mouth feedback
 * (praise -> exact root-cause diagnosis -> concrete 10-second fix).
 */
export function evaluateSpokenAttempt(
  phoneme: IpaPhoneme,
  targetText: string,
  alternatives: readonly string[],
  mode: "word" | "sentence" = "word",
): VoiceCheckOutcome {
  const coach = getPhonemeCoach(phoneme);
  const cleanedAlts = alternatives
    .map((item) => normalizeSpeechToken(item))
    .filter(Boolean);
  const heard = cleanedAlts[0] ?? "";
  const targetClean = normalizeSpeechToken(targetText);

  if (!heard) {
    return {
      status: "retry",
      heard: "",
      targetWord: targetText,
      errorKind: "quiet",
      diagnosisTag: "Chưa bắt được tiếng rõ",
      headline: "Mây chưa nghe rõ tiếng — thử nói gần micro hơn chút nhé!",
      praise:
        "Không sao cả — chỉ cần đặt micro gần hơn một chút là Mây nghe ngay.",
      mouthStep: `${coach.handCheck.label}: ${coach.handCheck.cue}`,
      guidance: `${coach.handCheck.label}: ${coach.handCheck.cue}`,
    };
  }

  if (mode === "sentence") {
    const targetWords = targetClean.split(" ").filter(Boolean);
    const focusSet = new Set(
      coach.miniSentence.focusWords.map((w) => normalizeSpeechToken(w)),
    );
    let bestOverlap = 0;
    let bestFocusHits = 0;
    let bestAlt = heard;
    let bestAltWords = new Set<string>();
    let bestAltWordsNoApos = new Set<string>();
    for (const alt of cleanedAlts) {
      const tokens = alt.split(" ").filter(Boolean);
      const altWords = new Set(tokens);
      const altWordsNoApos = new Set(tokens.map(stripApostrophe));
      const overlap = targetWords.filter((w) =>
        sentenceTokenMatches(w, altWords, altWordsNoApos),
      ).length;
      const focusHits = [...focusSet].filter((w) =>
        sentenceTokenMatches(w, altWords, altWordsNoApos),
      ).length;
      if (
        focusHits > bestFocusHits ||
        (focusHits === bestFocusHits && overlap > bestOverlap)
      ) {
        bestFocusHits = focusHits;
        bestOverlap = overlap;
        bestAlt = alt;
        bestAltWords = altWords;
        bestAltWordsNoApos = altWordsNoApos;
      }
    }
    const missedFocus = coach.miniSentence.focusWords.filter(
      (fw) =>
        !sentenceTokenMatches(
          normalizeSpeechToken(fw),
          bestAltWords,
          bestAltWordsNoApos,
        ),
    );
    const ratio = targetWords.length > 0 ? bestOverlap / targetWords.length : 0;
    if (
      ratio >= 0.65 ||
      (focusSet.size > 0 && bestFocusHits >= Math.ceil(focusSet.size * 0.65))
    ) {
      return {
        status: "matched",
        heard: bestAlt,
        targetWord: targetText,
        errorKind: "exact",
        diagnosisTag: `Nghe rõ ${bestOverlap}/${targetWords.length} từ`,
        headline: "Rất mượt rồi Gùa ơi! Nhịp câu và âm mục tiêu đều rõ!",
        praise: `Mây nghe rõ ${bestOverlap}/${targetWords.length} từ (“${bestAlt}”) — nhịp nói tự nhiên, rất dễ hiểu!`,
        mouthStep:
          missedFocus.length > 0
            ? `Nếu muốn hoàn hảo hơn nữa, nhấn nhẹ thêm từ “${missedFocus[0]}” ở lần đọc sau nhé.`
            : `Giữ đúng cảm giác âm /${phoneme.symbol}/ này khi vào phòng thi Speaking VSTEP nhé!`,
        guidance: `Mây nghe rõ: “${bestAlt}”. Giữ nhịp tự nhiên này khi nói VSTEP nhé!`,
      };
    }
    return {
      status: "retry",
      heard: bestAlt,
      targetWord: targetText,
      errorKind: "stress-or-pace",
      diagnosisTag: `Nghe rõ ${bestOverlap}/${targetWords.length} từ`,
      headline: `Mây nghe được “${bestAlt}” — mình chậm lại một chút nhé!`,
      praise:
        bestOverlap > 0
          ? `Gùa đã đọc rõ ${bestOverlap}/${targetWords.length} từ trong câu — có nền nhịp tốt rồi!`
          : "Gùa đã mạnh dạn đọc trọn câu rồi — chỉ cần chậm lại một nhịp là sáng giọng ngay!",
      mouthStep:
        missedFocus.length > 0
          ? `Chú ý rõ âm /${phoneme.symbol}/ ở từ “${missedFocus.slice(0, 2).join("”, “")}” · ${coach.handCheck.cue}`
          : `Nghe lại bản chậm 0.7x và nhớ mẹo: ${coach.handCheck.cue}`,
      guidance: `Nghe lại bản chậm 0.7x, chú ý các từ nổi bật màu hồng và nhớ mẹo: ${coach.handCheck.cue}`,
    };
  }

  // Single-word check: allow exact match, global/phoneme homophones, or word contained in short phrase
  const accepted = new Set<string>([targetClean, stripApostrophe(targetClean)]);
  for (const homo of ENGLISH_HOMOPHONES[targetClean] ?? []) {
    const norm = normalizeSpeechToken(homo);
    accepted.add(norm);
    accepted.add(stripApostrophe(norm));
  }
  if (targetClean === normalizeSpeechToken(phoneme.anchor.word)) {
    for (const homo of coach.homophones ?? []) {
      const norm = normalizeSpeechToken(homo);
      accepted.add(norm);
      accepted.add(stripApostrophe(norm));
    }
  }

  for (const alt of cleanedAlts) {
    const tokens = alt.split(" ");
    if (
      accepted.has(alt) ||
      (tokens.length <= 3 && tokens.some((tok) => accepted.has(tok)))
    ) {
      return {
        status: "matched",
        heard: targetText,
        targetWord: targetText,
        errorKind: "exact",
        diagnosisTag: "Rõ chuẩn âm mục tiêu",
        headline: `Chuẩn rồi! Mây nghe rõ từ “${targetText}”`,
        praise: `Khẩu hình âm /${phoneme.symbol}/ và âm cuối của “${targetText}” rất rõ nét!`,
        mouthStep:
          "Giữ đúng cảm giác môi và lưỡi vừa rồi — thử ghép vào câu VSTEP ngắn ngay bên dưới để nhớ lâu nhé!",
        guidance:
          "Giữ đúng cảm giác môi và lưỡi vừa rồi nhé — Gùa có thể bấm “Đánh dấu đã vững” hoặc thử đọc câu ngắn bên dưới!",
      };
    }
  }

  // 1) Check final-consonant / ending drop across ANY example word (e.g. health -> hell, worked -> work)
  for (const alt of cleanedAlts) {
    const firstWord = alt.split(" ")[0] ?? "";
    const dropped = detectDroppedEnding(targetClean, firstWord);
    if (dropped) {
      return {
        status: "trap",
        heard: firstWord,
        targetWord: targetText,
        errorKind: "final-drop",
        diagnosisTag: `Rớt ${dropped.label}`,
        headline: `Gần được rồi! Gùa hơi rớt ${dropped.label} nên nghe thành “${firstWord}”`,
        praise: `Phần đầu từ “${targetText}” đã đọc rất rõ ràng!`,
        mouthStep: dropped.cue,
        guidance: dropped.cue,
      };
    }
  }

  // 2) Check dynamic Vietnamese L1 substitution across all 4 example words (sharp phoneme-level diagnosis)
  for (const alt of cleanedAlts) {
    const firstWord = alt.split(" ")[0] ?? "";
    const sub = detectDynamicSubstitution(
      phoneme,
      targetClean,
      firstWord,
      coach,
    );
    if (sub) {
      return {
        status: "trap",
        heard: firstWord,
        targetWord: targetText,
        errorKind: sub.errorKind,
        diagnosisTag: sub.diagnosisTag,
        headline: `Gần được rồi! Mây nghe hơi giống “${firstWord}”`,
        praise: sub.praise,
        mouthStep: sub.mouthStep,
        guidance: sub.mouthStep,
      };
    }
  }

  // 3) Check explicit Vietnamese confusion traps for this phoneme (catches irregular vowel & consonant twins)
  const trapSet = new Set(
    coach.confusionTraps.map((t) => normalizeSpeechToken(t)),
  );
  for (const alt of cleanedAlts) {
    const tokens = alt.split(" ");
    const hitTrap = tokens.find((tok) => trapSet.has(tok));
    if (hitTrap) {
      const kind: FeedbackErrorKind =
        phoneme.group === "consonant" ? "consonant-sub" : "vowel-shift";
      return {
        status: "trap",
        heard: hitTrap,
        targetWord: targetText,
        errorKind: kind,
        diagnosisTag:
          kind === "vowel-shift"
            ? "Lệch độ dài / độ mở nguyên âm"
            : `Nhầm sang âm gần giống (“${hitTrap}”)`,
        headline: `Gần được rồi! Mây nghe hơi giống “${hitTrap}”`,
        praise: `Nhịp và phần còn lại của từ đã ổn — chỉ cần chỉnh nhẹ âm /${phoneme.symbol}/ thôi!`,
        mouthStep: coach.trapFix,
        guidance: coach.trapFix,
      };
    }
  }

  return {
    status: "retry",
    heard,
    targetWord: targetText,
    errorKind: phoneme.group === "consonant" ? "consonant-sub" : "vowel-shift",
    diagnosisTag: "Cần chỉnh nhẹ khẩu hình",
    headline: `Mây nghe thành “${heard}” — thử lại chậm hơn một nhịp nhé!`,
    praise:
      "Gùa đã bật giọng rất tự tin — thử chậm lại nửa giây theo sơ đồ miệng nhé!",
    mouthStep: `${coach.handCheck.label}: ${coach.handCheck.cue}`,
    guidance: `${coach.handCheck.label}: ${coach.handCheck.cue}`,
  };
}

export function allCoachIdsValid(): boolean {
  return IPA_PHONEMES.every((item) => Boolean(PHONEME_COACH[item.id]));
}

export type EndingRuleGroup = {
  id: "s-es" | "ed";
  title: string;
  memoryTrick: string;
  rules: readonly {
    sound: string;
    soundId: string;
    when: string;
    tactile: string;
    examples: readonly { word: string; ipa: string; meaning: string }[];
  }[];
};

/**
 * High-impact 60-second cheat sheet for the #1 VSTEP Speaking pronunciation
 * pitfall among Vietnamese learners: final `-s/-es` and `-ed` endings.
 */
export const VSTEP_ENDING_RULES: readonly EndingRuleGroup[] = [
  {
    id: "s-es",
    title: "Đuôi -s / -es (3 cách đọc chuẩn)",
    memoryTrick:
      "Đặt tay lên cổ ở âm cuối từ gốc: cổ KHÔNG rung → đọc /s/; cổ RUNG → đọc /z/; âm xì/chu môi → thêm vần /ɪz/.",
    rules: [
      {
        sound: "/s/",
        soundId: "s",
        when: "Sau âm vô thanh /p, t, k, f, θ/",
        tactile: "Cổ đứng yên · gió mảnh",
        examples: [
          { word: "books", ipa: "/bʊks/", meaning: "những quyển sách" },
          { word: "stops", ipa: "/stɒps/", meaning: "dừng lại" },
          { word: "months", ipa: "/mʌnθs/", meaning: "những tháng" },
          { word: "laughs", ipa: "/lɑːfs/", meaning: "cười" },
        ],
      },
      {
        sound: "/ɪz/",
        soundId: "z",
        when: "Sau âm xì/chu môi /s, z, ʃ, ʒ, tʃ, dʒ/",
        tactile: "Thêm 1 âm tiết nhẹ “iz”",
        examples: [
          { word: "watches", ipa: "/ˈwɒtʃɪz/", meaning: "xem" },
          { word: "buses", ipa: "/ˈbʌsɪz/", meaning: "những xe buýt" },
          { word: "changes", ipa: "/ˈtʃeɪndʒɪz/", meaning: "thay đổi" },
          { word: "dishes", ipa: "/ˈdɪʃɪz/", meaning: "chén đĩa" },
        ],
      },
      {
        sound: "/z/",
        soundId: "z",
        when: "Sau các âm hữu thanh & nguyên âm còn lại",
        tactile: "Cổ rung nhẹ tiếng ong",
        examples: [
          { word: "plays", ipa: "/pleɪz/", meaning: "chơi" },
          { word: "gives", ipa: "/ɡɪvz/", meaning: "đưa, cho" },
          { word: "friends", ipa: "/frendz/", meaning: "bạn bè" },
          { word: "bags", ipa: "/bæɡz/", meaning: "túi xách" },
        ],
      },
    ],
  },
  {
    id: "ed",
    title: "Đuôi quá khứ -ed (3 cách đọc chuẩn)",
    memoryTrick:
      "Nhớ quy tắc sờ cổ giống hệt -s/-es: chỉ đọc thêm vần /ɪd/ sau /t, d/; còn lại không rung → /t/, có rung → /d/.",
    rules: [
      {
        sound: "/ɪd/",
        soundId: "d",
        when: "Sau /t/ hoặc /d/",
        tactile: "Thêm 1 âm tiết “id” rõ ràng",
        examples: [
          { word: "wanted", ipa: "/ˈwɒntɪd/", meaning: "đã muốn" },
          { word: "decided", ipa: "/dɪˈsaɪdɪd/", meaning: "đã quyết định" },
          { word: "needed", ipa: "/ˈniːdɪd/", meaning: "đã cần" },
          { word: "visited", ipa: "/ˈvɪzɪtɪd/", meaning: "đã ghé thăm" },
        ],
      },
      {
        sound: "/t/",
        soundId: "t",
        when: "Sau âm vô thanh /p, k, f, s, ʃ, tʃ/",
        tactile: "Cổ đứng yên · bật /t/ gọn",
        examples: [
          { word: "worked", ipa: "/wɜːkt/", meaning: "đã làm việc" },
          { word: "watched", ipa: "/wɒtʃt/", meaning: "đã xem" },
          { word: "helped", ipa: "/helpt/", meaning: "đã giúp đỡ" },
          { word: "cooked", ipa: "/kʊkt/", meaning: "đã nấu ăn" },
        ],
      },
      {
        sound: "/d/",
        soundId: "d",
        when: "Sau các âm hữu thanh & nguyên âm còn lại",
        tactile: "Cổ rung · chạm lưỡi /d/ êm",
        examples: [
          { word: "played", ipa: "/pleɪd/", meaning: "đã chơi" },
          { word: "lived", ipa: "/lɪvd/", meaning: "đã sống" },
          { word: "learned", ipa: "/lɜːnd/", meaning: "đã học" },
          { word: "enjoyed", ipa: "/ɪnˈdʒɔɪd/", meaning: "đã tận hưởng" },
        ],
      },
    ],
  },
];

/**
 * Warm, zero-pressure encouragement shown on the IPA roadmap as learners
 * build confidence sound by sound.
 */
export function confidenceMessageForMastered(masteredCount: number): string {
  if (masteredCount <= 0) {
    return "Chỉ cần thử 1 âm đầu tiên — chưa cần hoàn hảo ngay đâu!";
  }
  if (masteredCount < 4) {
    return `Khởi đầu rất êm (${masteredCount}/44 âm) — miệng đang quen dần rồi!`;
  }
  if (masteredCount < 16) {
    return `Tuyệt vời (${masteredCount}/44 âm)! Gùa đang nắm gọn nhóm âm giúp giọng nói tiếng Anh rõ nét hơn hẳn.`;
  }
  if (masteredCount < 44) {
    return `Tự tin lên rõ rệt rồi (${masteredCount}/44 âm)! Gùa thử ghép câu Speaking ở Tab 3 để nói tự nhiên luôn nhé.`;
  }
  return "Trọn vẹn 44/44 âm IPA! Gùa đã có nền phát âm cực vững cho phòng thi Speaking VSTEP rồi!";
}

/**
 * Evaluates a live spoken attempt on Tab 2 ("Cặp âm dễ nhầm") to tell the
 * learner whether Mây clearly heard the target word or heard its opposite twin.
 */
export function evaluateMinimalPairSpeech(
  group: MinimalPairGroup,
  pair: MinimalPairItem,
  targetSide: "a" | "b",
  alternatives: readonly string[],
): VoiceCheckOutcome {
  const targetItem = targetSide === "a" ? pair.a : pair.b;
  const twinItem = targetSide === "a" ? pair.b : pair.a;
  const targetClean = normalizeSpeechToken(targetItem.word);
  const twinClean = normalizeSpeechToken(twinItem.word);
  const cleanedAlts = alternatives
    .map((item) => normalizeSpeechToken(item))
    .filter(Boolean);
  const heard = cleanedAlts[0] ?? "";

  if (!heard) {
    return {
      status: "retry",
      heard: "",
      targetWord: targetItem.word,
      errorKind: "quiet",
      diagnosisTag: "Chưa bắt được tiếng rõ",
      headline: "Mây chưa nghe rõ tiếng — Gùa đọc lại gần micro hơn chút nhé!",
      praise:
        "Không sao đâu — đặt micro gần hơn một chút rồi đọc rõ 1 nhịp nhé.",
      mouthStep: group.difference,
      guidance: group.difference,
    };
  }

  const targetAccepted = new Set<string>([
    targetClean,
    ...(ENGLISH_HOMOPHONES[targetClean] ?? []).map(normalizeSpeechToken),
  ]);
  for (const alt of cleanedAlts) {
    const words = alt.split(" ");
    if (
      targetAccepted.has(alt) ||
      (words.length <= 3 && words.some((w) => targetAccepted.has(w)))
    ) {
      return {
        status: "matched",
        heard: targetItem.word,
        targetWord: targetItem.word,
        errorKind: "exact",
        diagnosisTag: "Phân biệt chuẩn cặp âm",
        headline: `Chuẩn rồi! Mây nghe đúng “${targetItem.word}” (${targetItem.ipa}), không hề lẫn sang “${twinItem.word}”!`,
        praise: `Miệng Gùa tách rất rõ “${targetItem.word}” khỏi từ đối diện “${twinItem.word}”!`,
        mouthStep: `Thử đổi sang nói “${twinItem.word}” ngay bên cạnh để cảm nhận rõ 2 khẩu hình đối lập nhé!`,
        guidance: `Giữ đúng cảm giác miệng vừa rồi — thử đổi sang nói “${twinItem.word}” để cảm nhận rõ 2 khẩu hình khác nhau nhé!`,
      };
    }
  }

  const twinAccepted = new Set<string>([
    twinClean,
    ...(ENGLISH_HOMOPHONES[twinClean] ?? []).map(normalizeSpeechToken),
  ]);
  for (const alt of cleanedAlts) {
    const words = alt.split(" ");
    if (
      twinAccepted.has(alt) ||
      (words.length <= 3 && words.some((w) => twinAccepted.has(w)))
    ) {
      return {
        status: "trap",
        heard: twinItem.word,
        targetWord: targetItem.word,
        errorKind: "consonant-sub",
        diagnosisTag: `Đang lẫn sang “${twinItem.word}”`,
        headline: `Gần được rồi! Mây đang nghe hơi giống từ đối diện “${twinItem.word}” (${twinItem.ipa})`,
        praise: `Rất dễ sửa vì Gùa chỉ lệch đúng 1 chi tiết giữa “${targetItem.word}” và “${twinItem.word}” thôi!`,
        mouthStep: `${group.difference} Bấm “Nghe cặp” 1 lần rồi đọc lại “${targetItem.word}” nhé!`,
        guidance: `${group.difference} Thử nghe lại cặp này một lần rồi nói lại “${targetItem.word}” nhé!`,
      };
    }
  }

  return {
    status: "retry",
    heard,
    targetWord: targetItem.word,
    errorKind: "consonant-sub",
    diagnosisTag: "Cần chỉnh nhẹ khẩu hình",
    headline: `Mây nghe thành “${heard}” — thử chậm lại một nhịp rồi nói “${targetItem.word}” nhé!`,
    praise:
      "Gùa đã đọc rõ tiếng — giờ bấm “Nghe cặp” để bắt lại khẩu hình chuẩn nhé.",
    mouthStep: group.difference,
    guidance: group.difference,
  };
}

export type SentenceSpeechReview = {
  status: "matched" | "retry";
  heard: string;
  matchedIndices: number[];
  missedTokens: ResolvedPronunciationToken[];
  matchedCount: number;
  totalCount: number;
  headline: string;
  guidance: string;
  /** Words where the learner pronounced the base stem but dropped `-s/-es/-ed` or final consonant. */
  droppedEndingWords: string[];
  /** Warm specific strength summary for anti-discouraging coaching. */
  strengthNote: string;
  /** 1–2 concrete prioritized tips based on what actually went missing in this sentence. */
  fixChecklist: string[];
};

/**
 * Evaluates a live spoken reading of any custom VSTEP sentence on Tab 3,
 * highlighting every word Mây already heard clearly, detecting dropped endings,
 * and returning warm, actionable teacher-style coaching.
 */
export function evaluateCustomSentenceSpeech(
  tokens: readonly ResolvedPronunciationToken[],
  alternatives: readonly string[],
): SentenceSpeechReview {
  const cleanedAlts = alternatives
    .map((item) => normalizeSpeechToken(item))
    .filter(Boolean);
  const heard = cleanedAlts[0] ?? "";
  const spokenTokens = tokens.filter((t) => /[A-Za-z]/.test(t.clean));

  if (!heard || spokenTokens.length === 0) {
    return {
      status: "retry",
      heard: "",
      matchedIndices: [],
      missedTokens: spokenTokens.slice(0, 3),
      matchedCount: 0,
      totalCount: spokenTokens.length,
      headline:
        "Mây chưa nghe rõ tiếng — Gùa bấm nút và đọc thong thả từng cụm 3–4 từ nhé!",
      guidance:
        "Không cần đọc nhanh: chỉ cần rõ từng âm hồng nổi bật là bài nói đã nghe rất tự tin rồi.",
      droppedEndingWords: [],
      strengthNote:
        "Micro đã sẵn sàng — đặt gần miệng hơn chút rồi thử lại nhé!",
      fixChecklist: [
        "Bấm “Đọc tách từng từ” 1 lượt trước để miệng quen nhịp từng từ rồi mới đọc cả câu.",
      ],
    };
  }

  let bestMatched: number[] = [];
  let bestAlt = heard;
  let bestAltWords = new Set<string>();
  for (const alt of cleanedAlts) {
    const altWords = new Set(
      alt
        .split(" ")
        .filter(Boolean)
        .flatMap((w) => [w, stripApostrophe(w)]),
    );
    const matchedIdx: number[] = [];
    tokens.forEach((tok, idx) => {
      if (!/[A-Za-z]/.test(tok.clean)) return;
      const norm = normalizeSpeechToken(tok.clean);
      const candidates = [
        norm,
        stripApostrophe(norm),
        ...(ENGLISH_HOMOPHONES[norm] ?? []).map(normalizeSpeechToken),
      ];
      if (candidates.some((c) => c && altWords.has(c))) {
        matchedIdx.push(idx);
      }
    });
    if (matchedIdx.length > bestMatched.length) {
      bestMatched = matchedIdx;
      bestAlt = alt;
      bestAltWords = altWords;
    }
  }

  const matchedSet = new Set(bestMatched);
  const missedTokens = tokens.filter(
    (tok, idx) => /[A-Za-z]/.test(tok.clean) && !matchedSet.has(idx),
  );

  // Detect specifically which missed words were spoken without their final consonant / -s / -ed ending
  const droppedEndingWords: string[] = [];
  for (const tok of missedTokens) {
    const clean = normalizeSpeechToken(tok.clean);
    const matchedDrop = [...bestAltWords].some((heardWord) =>
      Boolean(detectDroppedEnding(clean, heardWord)),
    );
    if (matchedDrop && !droppedEndingWords.includes(tok.clean)) {
      droppedEndingWords.push(tok.clean);
    }
  }

  const prioritizedMissed = [...missedTokens]
    .sort((a, b) => {
      const aDrop = Number(droppedEndingWords.includes(a.clean));
      const bDrop = Number(droppedEndingWords.includes(b.clean));
      if (aDrop !== bDrop) return bDrop - aDrop;
      return (
        Number(b.phonemes.some((p) => p.trickyForVi)) -
        Number(a.phonemes.some((p) => p.trickyForVi))
      );
    })
    .slice(0, 3);

  const heardLongWords = tokens
    .filter((tok, idx) => matchedSet.has(idx) && tok.clean.length >= 6)
    .map((tok) => tok.clean);

  const strengthNote =
    heardLongWords.length > 0
      ? `Làm tốt: Đọc rõ ${bestMatched.length}/${spokenTokens.length} từ — nổi bật ở từ dài “${heardLongWords.slice(0, 2).join("”, “")}”!`
      : bestMatched.length > 0
        ? `Làm tốt: Mây đã nghe rõ ${bestMatched.length}/${spokenTokens.length} từ trong câu!`
        : "Làm tốt: Gùa đã mạnh dạn đọc trọn câu — chỉ cần giảm nhẹ tốc độ là giọng sáng lên ngay!";

  const fixChecklist: string[] = [];
  if (droppedEndingWords.length > 0) {
    fixChecklist.push(
      `Giữ rõ âm cuối (-s/-ed/phụ âm cuối) ở: ${droppedEndingWords.slice(0, 3).join(", ")}.`,
    );
  }
  const missedTrickyNames = [
    ...new Set(
      prioritizedMissed
        .flatMap((t) => t.phonemes.filter((p) => p.trickyForVi))
        .map((p) => `/${p.symbol}/`),
    ),
  ].slice(0, 3);
  if (missedTrickyNames.length > 0) {
    fixChecklist.push(
      `Chậm lại nửa giây ở nhóm âm khó: ${missedTrickyNames.join(", ")} (chạm thẻ từ bên dưới để nghe mẫu).`,
    );
  }

  const ratio =
    spokenTokens.length > 0 ? bestMatched.length / spokenTokens.length : 0;
  if (ratio >= 0.72) {
    return {
      status: "matched",
      heard: bestAlt,
      matchedIndices: bestMatched,
      missedTokens: prioritizedMissed,
      matchedCount: bestMatched.length,
      totalCount: spokenTokens.length,
      headline: `Rất tự tin rồi Gùa ơi! Mây nghe rõ ${bestMatched.length}/${spokenTokens.length} từ!`,
      guidance:
        prioritizedMissed.length > 0
          ? `Chỉ cần chạm nhẹ lại ${prioritizedMissed.length} từ bên dưới nữa là câu nói sẽ mượt 100% luôn.`
          : "Cả câu rõ ràng và tự nhiên lắm — Gùa có thể áp dụng thẳng nhịp này vào bài Speaking VSTEP!",
      droppedEndingWords,
      strengthNote,
      fixChecklist,
    };
  }

  return {
    status: "retry",
    heard: bestAlt,
    matchedIndices: bestMatched,
    missedTokens: prioritizedMissed,
    matchedCount: bestMatched.length,
    totalCount: spokenTokens.length,
    headline: `Khởi đầu tốt lắm! Mây đã nghe rõ ${bestMatched.length}/${spokenTokens.length} từ.`,
    guidance:
      "Đừng đọc vội cả câu dài — bấm nghe chậm 0.75x rồi luyện riêng từng từ gợi ý bên dưới, lần sau sẽ sáng giọng hơn hẳn nhé!",
    droppedEndingWords,
    strengthNote,
    fixChecklist,
  };
}

export type WrongVsRightContrast = {
  wrongWord: string;
  wrongIpa: string;
  rightWord: string;
  rightIpa: string;
  tip: string;
};

/**
 * Real-word acoustic contrasts between the typical Vietnamese pronunciation habit
 * and the target British RP sound so beginners hear *why* a word sounds different.
 */
export const WRONG_VS_RIGHT_CONTRASTS: Record<string, WrongVsRightContrast> = {
  "th-voiceless": {
    wrongWord: "sin",
    wrongIpa: "/sɪn/",
    rightWord: "thin",
    rightIpa: "/θɪn/",
    tip: "Thè nhẹ đầu lưỡi giữa 2 răng thay vì kéo ngang thành /s/.",
  },
  "th-voiced": {
    wrongWord: "den",
    wrongIpa: "/den/",
    rightWord: "then",
    rightIpa: "/ðen/",
    tip: "Kẹp nhẹ đầu lưỡi giữa 2 răng và rung cổ thay vì bật cứng /d/.",
  },
  "i-long": {
    wrongWord: "ship",
    wrongIpa: "/ʃɪp/",
    rightWord: "sheep",
    rightIpa: "/ʃiːp/",
    tip: "Cười kéo khoé miệng ngang và giữ hơi dài gấp đôi.",
  },
  "i-short": {
    wrongWord: "sheep",
    wrongIpa: "/ʃiːp/",
    rightWord: "ship",
    rightIpa: "/ʃɪp/",
    tip: "Thả lỏng môi, ngả nhẹ sang “ê” và ngắt thật gọn.",
  },
  "u-long": {
    wrongWord: "full",
    wrongIpa: "/fʊl/",
    rightWord: "fool",
    rightIpa: "/fuːl/",
    tip: "Chu môi tròn nhỏ ra trước và kéo dài luồng hơi.",
  },
  "u-short": {
    wrongWord: "fool",
    wrongIpa: "/fuːl/",
    rightWord: "full",
    rightIpa: "/fʊl/",
    tip: "Thả lỏng môi (không chu nhọn) và ngắt âm thật gọn.",
  },
  ae: {
    wrongWord: "bed",
    wrongIpa: "/bed/",
    rightWord: "bad",
    rightIpa: "/bæd/",
    tip: "Hạ cằm sâu gấp đôi như sắp đọc “a” rồi bật ra “e”.",
  },
  "e-short": {
    wrongWord: "bad",
    wrongIpa: "/bæd/",
    rightWord: "bed",
    rightIpa: "/bed/",
    tip: "Khép hàm gọn hơn, đọc dứt khoát đúng âm “e”.",
  },
  "er-long": {
    wrongWord: "walk",
    wrongIpa: "/wɔːk/",
    rightWord: "work",
    rightIpa: "/wɜːk/",
    tip: "Không tròn môi thành “o” — giữ môi thư giãn và kéo âm “ơ” ấm.",
  },
  "o-long": {
    wrongWord: "work",
    wrongIpa: "/wɜːk/",
    rightWord: "walk",
    rightIpa: "/wɔːk/",
    tip: "Chu môi tròn gọn thành chữ O nhỏ và kéo dài hơi.",
  },
  uh: {
    wrongWord: "cart",
    wrongIpa: "/kɑːt/",
    rightWord: "cut",
    rightIpa: "/kʌt/",
    tip: "Ngắt thật gọn 1 nhịp giống âm “â” tiếng Việt.",
  },
  "a-long": {
    wrongWord: "cut",
    wrongIpa: "/kʌt/",
    rightWord: "cart",
    rightIpa: "/kɑːt/",
    tip: "Mở sâu cổ họng và kéo dài âm “a” ấm hơn.",
  },
  sh: {
    wrongWord: "see",
    wrongIpa: "/siː/",
    rightWord: "she",
    rightIpa: "/ʃiː/",
    tip: "Chu tròn 2 môi ra trước khi thổi gió êm.",
  },
  s: {
    wrongWord: "she",
    wrongIpa: "/ʃiː/",
    rightWord: "see",
    rightIpa: "/siː/",
    tip: "Kéo nhẹ khoé miệng ngang thay vì chu môi.",
  },
  tsh: {
    wrongWord: "sheep",
    wrongIpa: "/ʃiːp/",
    rightWord: "cheap",
    rightIpa: "/tʃiːp/",
    tip: "Chặn hơi 1 nhịp bằng đầu lưỡi rồi bật sắc dứt khoát.",
  },
  dzh: {
    wrongWord: "tune",
    wrongIpa: "/tjuːn/",
    rightWord: "June",
    rightIpa: "/dʒuːn/",
    tip: "Chu môi tròn như /tʃ/ và rung cổ họng dày.",
  },
  zh: {
    wrongWord: "mission",
    wrongIpa: "/ˈmɪʃn/",
    rightWord: "vision",
    rightIpa: "/ˈvɪʒn/",
    tip: "Giữ khẩu hình chu môi như /ʃ/ nhưng thêm độ rung cổ họng.",
  },
  p: {
    wrongWord: "bee",
    wrongIpa: "/biː/",
    rightWord: "pea",
    rightIpa: "/piː/",
    tip: "Không rung cổ — bật làn gió mạnh ra lòng bàn tay.",
  },
  t: {
    wrongWord: "day",
    wrongIpa: "/deɪ/",
    rightWord: "tea",
    rightIpa: "/tiː/",
    tip: "Đặt lưỡi sau chân răng trên và bật gió sắc.",
  },
  k: {
    wrongWord: "goal",
    wrongIpa: "/ɡəʊl/",
    rightWord: "coal",
    rightIpa: "/kəʊl/",
    tip: "Bật hơi mạnh từ cuống lưỡi, cổ họng đứng yên.",
  },
  l: {
    wrongWord: "right",
    wrongIpa: "/raɪt/",
    rightWord: "light",
    rightIpa: "/laɪt/",
    tip: "Đầu lưỡi chạm chắc lên chân răng trên.",
  },
  r: {
    wrongWord: "light",
    wrongIpa: "/laɪt/",
    rightWord: "right",
    rightIpa: "/raɪt/",
    tip: "Cong nhẹ đầu lưỡi lơ lửng, KHÔNG chạm vòm miệng.",
  },
  ng: {
    wrongWord: "sin",
    wrongIpa: "/sɪn/",
    rightWord: "sing",
    rightIpa: "/sɪŋ/",
    tip: "Nâng cuống lưỡi và để hơi vang lên mũi thay vì chạm đầu lưỡi.",
  },
  v: {
    wrongWord: "fine",
    wrongIpa: "/faɪn/",
    rightWord: "vine",
    rightIpa: "/vaɪn/",
    tip: "Đặt răng cửa trên chạm môi dưới và rung cổ rõ.",
  },
  z: {
    wrongWord: "sip",
    wrongIpa: "/sɪp/",
    rightWord: "zip",
    rightIpa: "/zɪp/",
    tip: "Giữ nguyên khẩu hình /s/ nhưng rung cổ thành tiếng ong.",
  },
  ei: {
    wrongWord: "wet",
    wrongIpa: "/wet/",
    rightWord: "wait",
    rightIpa: "/weɪt/",
    tip: "Lướt trọn từ “e” sang “i” thay vì dừng ngắn ở /e/.",
  },
  ou: {
    wrongWord: "saw",
    wrongIpa: "/sɔː/",
    rightWord: "so",
    rightIpa: "/səʊ/",
    tip: "Bắt đầu nhẹ từ /ə/ rồi khép tròn môi về /ʊ/ ở cuối.",
  },
};

export function getWrongVsRightContrast(
  phoneme: IpaPhoneme,
): WrongVsRightContrast | null {
  return WRONG_VS_RIGHT_CONTRASTS[phoneme.id] ?? null;
}

/**
 * Plain-Vietnamese 1-line sound feel for weak learners (no phonetics jargon like
 * "Phụ âm xát răng" on the main header).
 */
export function plainSoundFeel(phoneme: IpaPhoneme): string {
  if (phoneme.group === "monophthong") {
    return phoneme.symbol.includes("ː")
      ? "Nguyên âm dài · Rung cổ"
      : "Nguyên âm ngắn · Gọn hơi";
  }
  if (phoneme.group === "diphthong") {
    return "Lướt mượt 2 khẩu hình · Rung cổ";
  }
  if (phoneme.mouth.velumOpen) {
    return "Âm mũi · Hơi lên mũi & rung cổ";
  }
  if (phoneme.mouth.airflow === "plosive") {
    return phoneme.voiced ? "Bật êm · Rung cổ" : "Bật gió mạnh · Không rung cổ";
  }
  if (phoneme.mouth.airflow === "affricate") {
    return phoneme.voiced
      ? "Chu môi bật rung · Rung cổ"
      : "Chu môi bật sắc · Không rung cổ";
  }
  if (phoneme.mouth.airflow === "fricative") {
    return phoneme.voiced
      ? "Thổi gió rung · Rung cổ"
      : "Thổi gió êm · Không rung cổ";
  }
  return "Lướt mềm · Rung cổ";
}

export type QuickDiagnosticItem = {
  id: string;
  soundId: string;
  soundLabel: string;
  target: { word: string; ipa: string; meaning: string };
  distractor: { word: string; ipa: string; meaning: string };
  /** Which visual slot holds the target word so left/right positions vary predictably. */
  targetSide: "a" | "b";
  hint: string;
};

/**
 * Zero-pressure 60-second ear check covering the 5 highest-impact Vietnamese
 * pronunciation blind spots — requires zero microphone so shy learners can start anywhere.
 */
export const QUICK_DIAGNOSTIC_ITEMS: readonly QuickDiagnosticItem[] = [
  {
    id: "diag-th",
    soundId: "th-voiceless",
    soundLabel: "/θ/",
    target: { word: "think", ipa: "/θɪŋk/", meaning: "suy nghĩ" },
    distractor: { word: "sink", ipa: "/sɪŋk/", meaning: "bồn rửa" },
    targetSide: "a",
    hint: "/θ/ có hơi gió êm từ đầu lưỡi giữa 2 răng, mềm hơn /s/ sắc.",
  },
  {
    id: "diag-i-long",
    soundId: "i-long",
    soundLabel: "/iː/",
    target: { word: "sheep", ipa: "/ʃiːp/", meaning: "con cừu" },
    distractor: { word: "ship", ipa: "/ʃɪp/", meaning: "con tàu" },
    targetSide: "b",
    hint: "/iː/ kéo dài gần gấp đôi và căng khoé miệng hơn /ɪ/ ngắn.",
  },
  {
    id: "diag-sh",
    soundId: "sh",
    soundLabel: "/ʃ/",
    target: { word: "she", ipa: "/ʃiː/", meaning: "cô ấy" },
    distractor: { word: "see", ipa: "/siː/", meaning: "nhìn thấy" },
    targetSide: "a",
    hint: "/ʃ/ chu môi tròn nên tiếng gió trầm và dày hơn /s/.",
  },
  {
    id: "diag-tsh",
    soundId: "tsh",
    soundLabel: "/tʃ/",
    target: { word: "cheap", ipa: "/tʃiːp/", meaning: "giá rẻ" },
    distractor: { word: "sheep", ipa: "/ʃiːp/", meaning: "con cừu" },
    targetSide: "b",
    hint: "/tʃ/ mở đầu bằng nhịp bật sắc gọn, khác với /ʃ/ thổi êm dài.",
  },
  {
    id: "diag-er",
    soundId: "er-long",
    soundLabel: "/ɜː/",
    target: { word: "work", ipa: "/wɜːk/", meaning: "làm việc" },
    distractor: { word: "walk", ipa: "/wɔːk/", meaning: "đi bộ" },
    targetSide: "a",
    hint: "/ɜː/ nghe giống “ơ” ấm và thư giãn, khác “o” tròn môi của /ɔː/.",
  },
];

export type QuickDiagnosticSummary = {
  correctCount: number;
  totalCount: number;
  missedSoundIds: string[];
  recommendedSoundIds: string[];
  headline: string;
  guidance: string;
};

export function summarizeQuickDiagnostic(
  results: readonly boolean[],
): QuickDiagnosticSummary {
  const totalCount = QUICK_DIAGNOSTIC_ITEMS.length;
  const correctCount = results.filter(Boolean).length;
  const missedSoundIds = QUICK_DIAGNOSTIC_ITEMS.filter(
    (_, idx) => results[idx] === false,
  ).map((item) => item.soundId);

  if (missedSoundIds.length === 0) {
    return {
      correctCount,
      totalCount,
      missedSoundIds: [],
      recommendedSoundIds: ["th-voiceless", "i-long", "er-long"],
      headline: `Tai Gùa rất tinh (${correctCount}/${totalCount} câu đúng hết)!`,
      guidance:
        "Tai đã phân biệt chuẩn cả 5 cặp dễ nhầm nhất rồi — giờ chỉ cần luyện khẩu hình 3 âm vàng để miệng nói mượt theo tai nhé!",
    };
  }

  const focusIds = missedSoundIds.slice(0, 3);
  return {
    correctCount,
    totalCount,
    missedSoundIds,
    recommendedSoundIds: focusIds,
    headline:
      correctCount >= 3
        ? `Rất tốt (${correctCount}/${totalCount})! Mây đã khoanh gọn ${missedSoundIds.length} âm cần ưu tiên nhất cho Gùa.`
        : `Tuyệt vời — Gùa vừa tìm đúng ${missedSoundIds.length} âm hay làm mình lúng túng nhất!`,
    guidance:
      "Thay vì ôm cả 44 âm, chỉ cần bấm nút bên dưới luyện đúng nhóm âm ưu tiên này trong 3 phút là giọng nói nghe rõ nét hơn hẳn luôn!",
  };
}

const VOWEL_NUCLEUS_RE =
  /(ɪə|eə|ʊə|eɪ|aɪ|ɔɪ|əʊ|aʊ|iː|uː|ɜː|ɔː|ɑː|[ɪeæʌɒʊəiu])/g;

/**
 * Identifies which syllable carries primary word stress (`ˈ`) for multi-syllable
 * British RP transcriptions (e.g. `/əˈnʌðə/` -> syllable 2 of 3).
 */
export function detectPrimaryStressSyllable(
  ipa: string,
): { syllableCount: number; stressedIndex: number } | null {
  const clean = ipa.replace(/^\/+|\/+$/g, "").trim();
  if (!clean || !clean.includes("ˈ")) return null;
  const stressPos = clean.indexOf("ˈ");
  const allNuclei = clean.match(VOWEL_NUCLEUS_RE) ?? [];
  // British RP syllabic final /l/ or /n/ after a consonant (e.g. /ˈpiːpl/, /ˈləʊkl/, /ˈlɪsn/)
  const hasSyllabicTail =
    /[pbtdkɡfvθðszʃʒmŋ][ln](?:[szd])?$/.test(clean) &&
    !/(ɪə|eə|ʊə|eɪ|aɪ|ɔɪ|əʊ|aʊ|iː|uː|ɜː|ɔː|ɑː|[ɪeæʌɒʊəiu])[ln](?:[szd])?$/.test(
      clean,
    );
  const syllableCount = allNuclei.length + (hasSyllabicTail ? 1 : 0);
  if (syllableCount < 2) return null;

  const beforeStress = clean.slice(0, stressPos);
  const beforeCount = (beforeStress.match(VOWEL_NUCLEUS_RE) ?? []).length;
  const stressedIndex = Math.min(syllableCount, beforeCount + 1);
  return { syllableCount, stressedIndex };
}

/**
 * Formats a visual stress beat string (e.g. `● ·` for 2-syllable word stressed on 1st,
 * `· ● ·` for 3-syllable word stressed on 2nd) so weak learners feel word rhythm instantly.
 */
export function formatStressPattern(
  syllableCount: number,
  stressedIndex: number,
): string {
  if (syllableCount < 2) return "●";
  return Array.from({ length: syllableCount }, (_, idx) =>
    idx + 1 === stressedIndex ? "●" : "·",
  ).join(" ");
}

export type TrapWordKind = "silent" | "swallow" | "stress";

export type VstepTrapWord = {
  word: string;
  ipa: string;
  rhythm: string;
  meaning: string;
  kind: TrapWordKind;
  wrongHabit: string;
  rightCue: string;
  focusPhonemeId: string;
  /** Optional accepted homophones in browser SpeechRecognition. */
  accepted?: readonly string[];
};

/**
 * 20 high-frequency VSTEP & everyday English words Vietnamese learners most often
 * mispronounce due to silent letters, swallowed syllables, or shifted stress.
 */
export const VSTEP_MISPRONOUNCED_WORDS: readonly VstepTrapWord[] = [
  // ── Âm câm (7 từ) ──
  {
    word: "Wednesday",
    ipa: "/ˈwenzdeɪ/",
    rhythm: "● ·",
    meaning: "thứ Tư",
    kind: "silent",
    wrongHabit: "Wét-nét-đây (3 nhịp, bật chữ d)",
    rightCue: "Câm chữ d — đọc gọn 2 nhịp: WENZ-đây",
    focusPhonemeId: "z",
  },
  {
    word: "island",
    ipa: "/ˈaɪlənd/",
    rhythm: "● ·",
    meaning: "hòn đảo",
    kind: "silent",
    wrongHabit: "Ai-xơ-lần (đọc bật chữ s)",
    rightCue: "Câm chữ s — đọc mượt 2 nhịp: AI-lần",
    focusPhonemeId: "ai",
  },
  {
    word: "clothes",
    ipa: "/kləʊðz/",
    rhythm: "●",
    meaning: "quần áo",
    kind: "silent",
    wrongHabit: "Cờ-lâu-dít (tách thành 2 âm tiết)",
    rightCue: "Chỉ 1 âm tiết gọn — lướt mềm /kləʊðz/ (hoặc /kləʊz/)",
    focusPhonemeId: "th-voiced",
    accepted: ["close"],
  },
  {
    word: "receipt",
    ipa: "/rɪˈsiːt/",
    rhythm: "· ●",
    meaning: "hóa đơn",
    kind: "silent",
    wrongHabit: "Rì-xíp (đọc chữ p ở cuối)",
    rightCue: "Câm chữ p — nhấn âm 2 dài /iː/: rì-XÍT",
    focusPhonemeId: "i-long",
  },
  {
    word: "salmon",
    ipa: "/ˈsæmən/",
    rhythm: "● ·",
    meaning: "cá hồi",
    kind: "silent",
    wrongHabit: "San-mần (đọc rõ chữ l)",
    rightCue: "Câm chữ l — mở hàm e bẹt: XÁM-ần",
    focusPhonemeId: "ae",
  },
  {
    word: "often",
    ipa: "/ˈɒfn/",
    rhythm: "● ·",
    meaning: "thường xuyên",
    kind: "silent",
    wrongHabit: "Ọp-tần (bật t cứng quá mức)",
    rightCue: "Anh-Anh lướt êm câm nhẹ t: ÓF-ần",
    focusPhonemeId: "o-short",
  },
  {
    word: "colleague",
    ipa: "/ˈkɒliːɡ/",
    rhythm: "● ·",
    meaning: "đồng nghiệp",
    kind: "silent",
    wrongHabit: "Cơ-lít / lẫn sang college (đại học)",
    rightCue: "Nhấn âm 1, đuôi dài /iːɡ/: KÓ-liig",
    focusPhonemeId: "i-long",
  },

  // ── Nuốt âm tiết (7 từ) ──
  {
    word: "comfortable",
    ipa: "/ˈkʌmftəbl/",
    rhythm: "● · ·",
    meaning: "thoải mái",
    kind: "swallow",
    wrongHabit: "Căm-pho-tây-bồ (4 nhịp rời rạc)",
    rightCue: "Gọn 3 nhịp (lướt bỏ -or-): CĂMF-tơ-bồ",
    focusPhonemeId: "uh",
  },
  {
    word: "vegetable",
    ipa: "/ˈvedʒtəbl/",
    rhythm: "● · ·",
    meaning: "rau củ",
    kind: "swallow",
    wrongHabit: "Ve-ghê-tây-bồ (4 nhịp sai âm g)",
    rightCue: "Chỉ 3 nhịp, chu môi rung /dʒ/: VÉJ-tơ-bồ",
    focusPhonemeId: "dzh",
  },
  {
    word: "chocolate",
    ipa: "/ˈtʃɒklət/",
    rhythm: "● ·",
    meaning: "sô-cô-la",
    kind: "swallow",
    wrongHabit: "Chô-cô-lết (3 nhịp đều nhau)",
    rightCue: "Gọn 2 nhịp (bỏ o giữa): CHÓK-lợt",
    focusPhonemeId: "tsh",
  },
  {
    word: "restaurant",
    ipa: "/ˈrestrɒnt/",
    rhythm: "● ·",
    meaning: "nhà hàng",
    kind: "swallow",
    wrongHabit: "Rét-to-rần (3 nhịp đọc rời)",
    rightCue: "Gọn 2 nhịp (lướt bỏ -au-): RÉST-rọnt",
    focusPhonemeId: "r",
  },
  {
    word: "interesting",
    ipa: "/ˈɪntrəstɪŋ/",
    rhythm: "● · ·",
    meaning: "thú vị",
    kind: "swallow",
    wrongHabit: "In-tơ-rét-ting (4 nhịp, nhấn sai âm 3)",
    rightCue: "Nhấn âm 1, gọn 3 nhịp: ÍN-trớt-tinh",
    focusPhonemeId: "i-short",
  },
  {
    word: "different",
    ipa: "/ˈdɪfrənt/",
    rhythm: "● ·",
    meaning: "khác biệt",
    kind: "swallow",
    wrongHabit: "Đíp-phơ-rần (3 nhịp đều)",
    rightCue: "Gọn 2 nhịp (lướt nhẹ âm giữa): ĐÍF-rần",
    focusPhonemeId: "f",
  },
  {
    word: "usually",
    ipa: "/ˈjuːʒuəli/",
    rhythm: "● · ·",
    meaning: "thường thường",
    kind: "swallow",
    wrongHabit: "Du-sồ-ly (đọc thành /s/ thay vì /ʒ/)",
    rightCue: "Nhấn âm 1, giữa từ chu môi rung cổ /ʒ/: DÚ-zhu-ə-li",
    focusPhonemeId: "zh",
  },

  // ── Sai trọng âm & âm lạ (6 từ) ──
  {
    word: "environment",
    ipa: "/ɪnˈvaɪrənmənt/",
    rhythm: "· ● · ·",
    meaning: "môi trường",
    kind: "stress",
    wrongHabit: "En-vi-ron-mần (quên chữ n giữa)",
    rightCue: "Nhấn âm 2 /vaɪ/, giữ n nhẹ: in-VAI-rần-mần",
    focusPhonemeId: "ai",
  },
  {
    word: "pronunciation",
    ipa: "/prəˌnʌnsiˈeɪʃn/",
    rhythm: "· · · ● ·",
    meaning: "phát âm",
    kind: "stress",
    wrongHabit: "Pờ-rô-nao-xi-ây-sần (đọc thành /aʊ/)",
    rightCue: "Giữa từ là /nʌn/ (KHÔNG phải noun), nhấn âm 4 /eɪ/",
    focusPhonemeId: "sh",
  },
  {
    word: "develop",
    ipa: "/dɪˈveləp/",
    rhythm: "· ● ·",
    meaning: "phát triển",
    kind: "stress",
    wrongHabit: "Đi-vi-lốp (nhấn âm 1 hoặc 3)",
    rightCue: "Nhấn âm 2 rõ ràng: đì-VÉ-lợp",
    focusPhonemeId: "v",
  },
  {
    word: "determine",
    ipa: "/dɪˈtɜːmɪn/",
    rhythm: "· ● ·",
    meaning: "xác định",
    kind: "stress",
    wrongHabit: "Đi-tơ-mai (đọc đuôi thành /aɪ/)",
    rightCue: "Nhấn âm 2 dài /ɜː/, đuôi gọn /mɪn/ (không phải mine)",
    focusPhonemeId: "er-long",
  },
  {
    word: "schedule",
    ipa: "/ˈʃedjuːl/",
    rhythm: "● ·",
    meaning: "lịch trình",
    kind: "stress",
    wrongHabit: "Xì-ke-đun (nhấn sai hoặc tách 3 nhịp)",
    rightCue: "Nhấn âm 1 — Anh-Anh chu môi /ʃ/: SHÉ-dyul",
    focusPhonemeId: "sh",
  },
  {
    word: "queue",
    ipa: "/kjuː/",
    rhythm: "●",
    meaning: "hàng xếp",
    kind: "stress",
    wrongHabit: "Que-u / kiu-e (đọc dư 2 âm tiết)",
    rightCue: "Đọc y hệt tên chữ Q: bật /k/ + /juː/ (1 nhịp gọn)",
    focusPhonemeId: "u-long",
    accepted: ["cue", "q"],
  },
];

export function evaluateTrapWordSpeech(
  item: VstepTrapWord,
  alternatives: readonly string[],
): VoiceCheckOutcome {
  const cleaned = alternatives.map(normalizeSpeechToken).filter(Boolean);
  const heard = cleaned[0] ?? "";
  if (!heard) {
    return {
      status: "retry",
      heard: "",
      targetWord: item.word,
      errorKind: "quiet",
      diagnosisTag: "Chưa bắt được tiếng rõ",
      headline: "Mây chưa nghe rõ tiếng — Gùa nói lại gần micro hơn chút nhé!",
      praise: "Đặt micro gần hơn một chút rồi đọc theo nhịp chậm nhé.",
      mouthStep: item.rightCue,
      guidance: item.rightCue,
    };
  }
  const target = normalizeSpeechToken(item.word);
  const accepted = new Set<string>([
    target,
    ...(item.accepted ?? []).map(normalizeSpeechToken),
    ...(ENGLISH_HOMOPHONES[target] ?? []).map(normalizeSpeechToken),
  ]);
  for (const alt of cleaned) {
    const words = alt.split(" ");
    if (
      accepted.has(alt) ||
      (words.length <= 3 && words.some((w) => accepted.has(w)))
    ) {
      return {
        status: "matched",
        heard: item.word,
        targetWord: item.word,
        errorKind: "exact",
        diagnosisTag: "Vượt qua bẫy mặt chữ",
        headline: `Chuẩn lắm Gùa ơi! Mây nghe đúng “${item.word}” (${item.ipa})!`,
        praise: `Gùa đã đọc đúng nhịp ${item.rhythm} và né gọn bẫy mặt chữ của “${item.word}”!`,
        mouthStep: `Từ bẫy “${item.word}” đã được tự đánh dấu “Đã nhớ” — dùng tự tin khi nói VSTEP nhé!`,
        guidance: `Tuyệt vời — từ bẫy “${item.word}” giờ không còn làm khó Gùa nữa rồi!`,
      };
    }
  }
  return {
    status: "retry",
    heard,
    targetWord: item.word,
    errorKind: item.kind === "stress" ? "stress-or-pace" : "consonant-sub",
    diagnosisTag:
      item.kind === "silent"
        ? "Cẩn thận âm câm"
        : item.kind === "swallow"
          ? "Chú ý nuốt gọn âm tiết"
          : "Chỉnh đúng trọng âm",
    headline: `Gần được rồi! Mây nghe thành “${heard}”`,
    praise:
      "Gùa đã đọc rất rõ tiếng — chỉ cần sửa nhẹ đúng điểm bẫy của từ này!",
    mouthStep: `${item.rightCue} (nhịp ${item.rhythm}).`,
    guidance: `${item.rightCue}. Bấm nghe lại 0.75x rồi thử đọc lại theo nhịp ${item.rhythm} nhé!`,
  };
}

export type SessionPracticeEvent = {
  label: string;
  ok: boolean;
  errorKind?: FeedbackErrorKind;
  soundId?: string;
};

export type SessionCoachReport = {
  totalAttempts: number;
  clearCount: number;
  headline: string;
  strengths: string[];
  focusAdvice: string[];
  nextAction: {
    label: string;
    tab: "chart" | "pairs" | "transcribe";
    soundId?: string;
  };
};

/**
 * Synthesizes a warm, specific Vietnamese pronunciation teacher report from
 * the learner's real spoken/listening attempts during the current `/ipa` session.
 */
export function buildSessionCoachReport(
  events: readonly SessionPracticeEvent[],
): SessionCoachReport | null {
  if (events.length < 2) return null;
  const totalAttempts = events.length;
  const clearEvents = events.filter((e) => e.ok);
  const clearCount = clearEvents.length;
  const ratio = clearCount / totalAttempts;

  const strengths = [...new Set(clearEvents.map((e) => e.label))].slice(0, 4);
  const errorCounts: Partial<Record<FeedbackErrorKind, number>> = {};
  const missedSoundIds: string[] = [];
  for (const ev of events) {
    if (!ev.ok) {
      if (
        ev.errorKind &&
        ev.errorKind !== "exact" &&
        ev.errorKind !== "quiet"
      ) {
        errorCounts[ev.errorKind] = (errorCounts[ev.errorKind] ?? 0) + 1;
      }
      if (ev.soundId && !missedSoundIds.includes(ev.soundId)) {
        missedSoundIds.push(ev.soundId);
      }
    }
  }

  const focusAdvice: string[] = [];
  if ((errorCounts["final-drop"] ?? 0) >= 1) {
    focusAdvice.push(
      `Có ${errorCounts["final-drop"]} lượt hơi rớt âm cuối (-s/-ed/phụ âm chốt) — khi nói VSTEP hãy chậm lại nửa nhịp ở cuối từ nhé!`,
    );
  }
  if ((errorCounts["consonant-sub"] ?? 0) >= 1) {
    focusAdvice.push(
      "Chú ý thêm vị trí đặt đầu lưỡi / chu môi ở các phụ âm gió — thử bấm “Nghe sai → chuẩn” để tai phân biệt rõ trước khi nói.",
    );
  }
  if ((errorCounts["vowel-shift"] ?? 0) >= 1) {
    focusAdvice.push(
      "Có lượt nguyên âm dài/ngắn hơi gần nhau — nhìn gương kiểm tra độ căng khoé môi hoặc độ hạ cằm sẽ tách rõ ngay.",
    );
  }
  if ((errorCounts["stress-or-pace"] ?? 0) >= 1) {
    focusAdvice.push(
      "Khi đọc câu dài hoặc từ nhiều âm tiết, đọc tách chậm từng cụm 3–4 từ rồi mới tăng nhịp sẽ rõ ràng hơn nhiều.",
    );
  }
  if (focusAdvice.length === 0) {
    focusAdvice.push(
      "Khẩu hình và độ rõ trong phiên này rất ổn định — Gùa đã sẵn sàng ghép vào câu nói VSTEP dài hơn ở Tab 3!",
    );
  }

  const headline =
    ratio >= 0.75
      ? `Phiên luyện cực kỳ tự tin! Gùa đạt rõ chuẩn ${clearCount}/${totalAttempts} lượt.`
      : ratio >= 0.45
        ? `Tiến bộ rõ rệt! Gùa đã làm chủ ${clearCount}/${totalAttempts} lượt và tìm ra đúng điểm cần chỉnh.`
        : `Khởi động rất dũng cảm (${totalAttempts} lượt luyện)! Miệng đang quen dần khẩu hình mới rồi đó.`;

  const missedSound = missedSoundIds[0]
    ? IPA_PHONEMES.find((p) => p.id === missedSoundIds[0])
    : undefined;

  const nextAction: SessionCoachReport["nextAction"] =
    missedSoundIds.length > 0
      ? {
          label: missedSound
            ? `Luyện lại âm /${missedSound.symbol}/`
            : "Ôn lại âm vừa vấp",
          tab: "chart",
          soundId: missedSoundIds[0],
        }
      : (errorCounts["final-drop"] ?? 0) >= 1
        ? {
            label: "Luyện phản xạ đuôi -s/-ed ở Tab 2",
            tab: "pairs",
          }
        : {
            label: "Ghép nói câu VSTEP ở Tab 3",
            tab: "transcribe",
          };

  return {
    totalAttempts,
    clearCount,
    headline,
    strengths,
    focusAdvice: focusAdvice.slice(0, 2),
    nextAction,
  };
}

export type EndingQuizItem = {
  word: string;
  ipa: string;
  answer: "/s/" | "/ɪz/" | "/z/" | "/t/" | "/ɪd/" | "/d/";
  reason: string;
};

export const ENDING_QUIZ_BANK: Record<
  "s-es" | "ed",
  readonly EndingQuizItem[]
> = {
  "s-es": [
    {
      word: "books",
      ipa: "/bʊks/",
      answer: "/s/",
      reason: "Gốc “book” kết thúc bằng /k/ (cổ KHÔNG rung) → đuôi đọc /s/.",
    },
    {
      word: "watches",
      ipa: "/ˈwɒtʃɪz/",
      answer: "/ɪz/",
      reason: "Gốc “watch” kết thúc bằng âm chu môi /tʃ/ → thêm vần /ɪz/.",
    },
    {
      word: "gives",
      ipa: "/ɡɪvz/",
      answer: "/z/",
      reason: "Gốc “give” kết thúc bằng /v/ (cổ RUNG) → đuôi rung /z/.",
    },
    {
      word: "buses",
      ipa: "/ˈbʌsɪz/",
      answer: "/ɪz/",
      reason: "Gốc “bus” kết thúc bằng âm xì /s/ → thêm vần /ɪz/.",
    },
    {
      word: "friends",
      ipa: "/frendz/",
      answer: "/z/",
      reason: "Gốc “friend” kết thúc bằng /d/ (cổ RUNG) → đuôi rung /z/.",
    },
    {
      word: "stops",
      ipa: "/stɒps/",
      answer: "/s/",
      reason: "Gốc “stop” kết thúc bằng /p/ (cổ KHÔNG rung) → đuôi đọc /s/.",
    },
    {
      word: "changes",
      ipa: "/ˈtʃeɪndʒɪz/",
      answer: "/ɪz/",
      reason: "Gốc “change” kết thúc bằng /dʒ/ → thêm vần /ɪz/.",
    },
    {
      word: "plays",
      ipa: "/pleɪz/",
      answer: "/z/",
      reason: "Gốc “play” kết thúc bằng nguyên âm (luôn RUNG) → đọc /z/.",
    },
  ],
  ed: [
    {
      word: "worked",
      ipa: "/wɜːkt/",
      answer: "/t/",
      reason: "Gốc “work” kết thúc bằng /k/ (cổ KHÔNG rung) → đọc gọn /t/.",
    },
    {
      word: "needed",
      ipa: "/ˈniːdɪd/",
      answer: "/ɪd/",
      reason: "Gốc “need” kết thúc bằng /d/ → thêm 1 âm tiết nhẹ /ɪd/.",
    },
    {
      word: "played",
      ipa: "/pleɪd/",
      answer: "/d/",
      reason: "Gốc “play” kết thúc bằng nguyên âm (cổ RUNG) → đọc /d/.",
    },
    {
      word: "watched",
      ipa: "/wɒtʃt/",
      answer: "/t/",
      reason:
        "Gốc “watch” kết thúc bằng /tʃ/ (cổ KHÔNG rung) → đọc /t/, KHÔNG đọc là watch-ịt.",
    },
    {
      word: "wanted",
      ipa: "/ˈwɒntɪd/",
      answer: "/ɪd/",
      reason: "Gốc “want” kết thúc bằng /t/ → thêm 1 âm tiết nhẹ /ɪd/.",
    },
    {
      word: "lived",
      ipa: "/lɪvd/",
      answer: "/d/",
      reason: "Gốc “live” kết thúc bằng /v/ (cổ RUNG) → đọc /d/.",
    },
    {
      word: "stopped",
      ipa: "/stɒpt/",
      answer: "/t/",
      reason: "Gốc “stop” kết thúc bằng /p/ (cổ KHÔNG rung) → đọc gọn /t/.",
    },
    {
      word: "decided",
      ipa: "/dɪˈsaɪdɪd/",
      answer: "/ɪd/",
      reason: "Gốc “decide” kết thúc bằng /d/ → thêm 1 âm tiết nhẹ /ɪd/.",
    },
  ],
};

/**
 * Picks a balanced 5-word reflex round for `-s/-es` or `-ed` covering all 3 ending sounds.
 */
export function pickEndingQuizRound(
  kind: "s-es" | "ed",
  offset = 0,
): EndingQuizItem[] {
  const bank = ENDING_QUIZ_BANK[kind];
  const shift = ((offset % bank.length) + bank.length) % bank.length;
  const rotated = [...bank.slice(shift), ...bank.slice(0, shift)];
  return rotated.slice(0, 5);
}

const IPA_COACH_MEMORY_KEY = "may-ipa-coach-v1";

export type IpaCoachMemory = {
  /** Weak phoneme IDs identified during the 1-minute ear diagnostic. */
  focusIds: string[];
  /** Minimal-pair group IDs where the learner achieved >= 80% on a 5-question round. */
  passedPairIds: string[];
  /** Classic mispronounced VSTEP words the learner has practiced & checked off. */
  practicedTrapWords: string[];
};

export const EMPTY_IPA_COACH_MEMORY: IpaCoachMemory = {
  focusIds: [],
  passedPairIds: [],
  practicedTrapWords: [],
};

const VALID_PHONEME_IDS = new Set(IPA_PHONEMES.map((p) => p.id));
const VALID_PAIR_IDS = new Set(MINIMAL_PAIRS.map((p) => p.id));
const VALID_TRAP_WORDS = new Set(VSTEP_MISPRONOUNCED_WORDS.map((w) => w.word));

export function readIpaCoachMemory(): IpaCoachMemory {
  if (typeof window === "undefined") return EMPTY_IPA_COACH_MEMORY;
  try {
    const raw = window.localStorage.getItem(IPA_COACH_MEMORY_KEY);
    if (!raw) return EMPTY_IPA_COACH_MEMORY;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return EMPTY_IPA_COACH_MEMORY;
    const rec = parsed as Record<string, unknown>;
    const pickValid = (val: unknown, allowed: Set<string>): string[] =>
      Array.isArray(val)
        ? [
            ...new Set(
              val.filter(
                (item): item is string =>
                  typeof item === "string" && allowed.has(item),
              ),
            ),
          ]
        : [];
    return {
      focusIds: pickValid(rec.focusIds, VALID_PHONEME_IDS),
      passedPairIds: pickValid(rec.passedPairIds, VALID_PAIR_IDS),
      practicedTrapWords: pickValid(rec.practicedTrapWords, VALID_TRAP_WORDS),
    };
  } catch {
    return EMPTY_IPA_COACH_MEMORY;
  }
}

export function writeIpaCoachMemory(memory: IpaCoachMemory): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(IPA_COACH_MEMORY_KEY, JSON.stringify(memory));
  } catch {
    // Ignore private-mode / quota storage failures cleanly.
  }
}
