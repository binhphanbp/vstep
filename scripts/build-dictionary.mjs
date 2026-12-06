/**
 * Builds Mây's two-tier static English–Vietnamese dictionary (`public/dict/`):
 *   - `core.json`: 100% of headwords/phrases appearing in Mây's lessons & papers
 *     plus modern VSTEP B1–C1 overrides, precached by the Service Worker.
 *   - `en-vi-a.json` .. `en-vi-z.json`: ~88k+ clean English–Vietnamese entries
 *     sharded by first letter for instant on-demand lookup without external APIs.
 *
 * Usage:
 *   node scripts/build-dictionary.mjs <ev-dict-txt> <ipa-uk-txt> <ipa-us-txt>
 */
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const [, , evPath, ipaUkPath, ipaUsPath] = process.argv;
if (!evPath || !ipaUkPath || !ipaUsPath) {
  console.error(
    "Usage: node scripts/build-dictionary.mjs <english-vietnamese.txt> <en_UK.txt> <en_US.txt>",
  );
  process.exit(1);
}

const POS_MAP = [
  [/ngoại động từ|nội động từ|động từ|trợ động từ/i, "v."],
  [/danh từ/i, "n."],
  [/tính từ/i, "adj."],
  [/phó từ|trạng từ/i, "adv."],
  [/giới từ/i, "prep."],
  [/liên từ/i, "conj."],
  [/đại từ/i, "pron."],
  [/mạo từ|quán từ/i, "art."],
  [/thán từ/i, "interj."],
];

const SPECIALIZED_TAG =
  /^(?:\((?:cổ,nghĩa cổ|từ cổ,nghĩa cổ|từ hiếm,nghĩa hiếm|thơ ca|sử học|khoáng vật học|địa chất học|thực vật học|động vật học|giải phẫu|dược học|hàng hải|quân sự|kỹ thuật|ngôn ngữ học|triết học|tôn giáo|raddiô|điện học|điều khiển học|cơ khí|máy tính|toán học|vật lý|hoá học|nhiếp ảnh|Tech|Econ)\)|<(?:cổ|hiếm|kinh thánh|đùa|thơ)>)\s*/i;

const INLINE_NOISE =
  /(?:bộm\s*)?\((?:nhiếp ảnh|từ Mỹ,\s*nghĩa Mỹ|từ Anh,\s*nghĩa Anh|thông tục|khẩu ngữ|nghĩa bóng|nghĩa rộng|số nhiều|viết tắt|Tech|Econ|raddiô|điện học|điều khiển học)\)\s*|<[^>]*>\s*/gi;

const IRREGULAR = {
  am: "be",
  is: "be",
  are: "be",
  was: "be",
  were: "be",
  been: "be",
  being: "be",
  had: "have",
  has: "have",
  having: "have",
  did: "do",
  does: "do",
  done: "do",
  went: "go",
  gone: "go",
  came: "come",
  became: "become",
  began: "begin",
  begun: "begin",
  took: "take",
  taken: "take",
  gave: "give",
  given: "give",
  saw: "see",
  seen: "see",
  knew: "know",
  known: "know",
  grew: "grow",
  grown: "grow",
  threw: "throw",
  thrown: "throw",
  flew: "fly",
  flown: "fly",
  drew: "draw",
  drawn: "draw",
  wrote: "write",
  written: "write",
  spoke: "speak",
  spoken: "speak",
  broke: "break",
  broken: "break",
  chose: "choose",
  chosen: "choose",
  drove: "drive",
  driven: "drive",
  rode: "ride",
  ridden: "ride",
  rose: "rise",
  risen: "rise",
  fell: "fall",
  fallen: "fall",
  ate: "eat",
  eaten: "eat",
  drank: "drink",
  drunk: "drink",
  sang: "sing",
  sung: "sing",
  swam: "swim",
  swum: "swim",
  sank: "sink",
  sunk: "sink",
  rang: "ring",
  rung: "ring",
  ran: "run",
  bought: "buy",
  brought: "bring",
  thought: "think",
  fought: "fight",
  caught: "catch",
  taught: "teach",
  sought: "seek",
  sold: "sell",
  told: "tell",
  held: "hold",
  built: "build",
  sent: "send",
  spent: "spend",
  lent: "lend",
  meant: "mean",
  kept: "keep",
  slept: "sleep",
  swept: "sweep",
  wept: "weep",
  felt: "feel",
  left: "leave",
  lost: "lose",
  shot: "shoot",
  led: "lead",
  fed: "feed",
  met: "meet",
  paid: "pay",
  laid: "lay",
  said: "say",
  made: "make",
  stood: "stand",
  understood: "understand",
  won: "win",
  sat: "sit",
  found: "find",
  bound: "bind",
  heard: "hear",
  dealt: "deal",
  learnt: "learn",
  wore: "wear",
  worn: "wear",
  tore: "tear",
  torn: "tear",
  stole: "steal",
  stolen: "steal",
  froze: "freeze",
  frozen: "freeze",
  woke: "wake",
  woken: "wake",
  shook: "shake",
  shaken: "shake",
  forgave: "forgive",
  forgiven: "forgive",
  children: "child",
  men: "man",
  women: "woman",
  mice: "mouse",
  teeth: "tooth",
  feet: "foot",
  geese: "goose",
  oxen: "ox",
  leaves: "leaf",
  lives: "life",
  wives: "wife",
  knives: "knife",
  wolves: "wolf",
  halves: "half",
  selves: "self",
  shelves: "shelf",
  loaves: "loaf",
  thieves: "thief",
  criteria: "criterion",
  phenomena: "phenomenon",
  analyses: "analysis",
  crises: "crisis",
  theses: "thesis",
  stimuli: "stimulus",
  species: "species",
  better: "good",
  best: "good",
  worse: "bad",
  worst: "bad",
  further: "far",
  furthest: "far",
  farther: "far",
  farthest: "far",
  less: "little",
  least: "little",
};

const CONTRACTIONS = {
  "won't": "will",
  "can't": "can",
  "shan't": "shall",
  "don't": "do",
  "doesn't": "do",
  "didn't": "do",
  "isn't": "be",
  "aren't": "be",
  "wasn't": "be",
  "weren't": "be",
  "haven't": "have",
  "hasn't": "have",
  "hadn't": "have",
  "wouldn't": "would",
  "couldn't": "could",
  "shouldn't": "should",
  "mustn't": "must",
};

/** Modern B1–C1 academic, digital, workplace & environmental terms for VSTEP. */
const MODERN_VSTEP_OVERRIDES = {
  abandon: ["/əˈbændən/", "v. · n.", "từ bỏ, bỏ rơi; chấm dứt giữa chừng"],
  accessible: [
    "/əkˈsesəbl/",
    "adj.",
    "dễ tiếp cận, dễ sử dụng; có thể đi tới được",
  ],
  afford: ["/əˈfɔːd/", "v.", "có đủ khả năng chi trả, đủ điều kiện làm gì"],
  affordable: ["/əˈfɔːdəbl/", "adj.", "giá cả phải chăng, vừa túi tiền"],
  algorithm: ["/ˈælɡərɪðəm/", "n.", "thuật toán"],
  app: ["/æp/", "n.", "ứng dụng trên điện thoại hoặc máy tính"],
  automation: ["/ˌɔːtəˈmeɪʃn/", "n.", "sự tự động hóa"],
  biodiversity: ["/ˌbaɪəʊdaɪˈvɜːsəti/", "n.", "đa dạng sinh học"],
  biodegradable: ["/ˌbaɪəʊdɪˈɡreɪdəbl/", "adj.", "có thể phân hủy sinh học"],
  blog: ["/blɒɡ/", "n. · v.", "trang nhật ký trực tuyến, bài viết trên web"],
  burnout: [
    "/ˈbɜːnaʊt/",
    "n.",
    "sự kiệt sức (về tinh thần và thể chất do làm việc quá tải)",
  ],
  "carbon footprint": [
    "/ˌkɑːbən ˈfʊtprɪnt/",
    "n.",
    "lượng khí thải carbon sinh ra từ hoạt động của con người",
  ],
  "carry out": ["/ˈkæri aʊt/", "phr.", "tiến hành, thực hiện"],
  "climate change": ["/ˈklaɪmət tʃeɪndʒ/", "n.", "biến đổi khí hậu"],
  commute: [
    "/kəˈmjuːt/",
    "v. · n.",
    "đi lại hằng ngày giữa nhà và nơi làm việc / trường học; quãng đường đi làm",
  ],
  commuter: [
    "/kəˈmjuːtə(r)/",
    "n.",
    "người đi làm hoặc đi học hằng ngày từ xa vào thành phố",
  ],
  congestion: [
    "/kənˈdʒestʃən/",
    "n.",
    "sự ùn tắc, tắc nghẽn (đặc biệt là giao thông)",
  ],
  "contribute to": ["/kənˈtrɪbjuːt tuː/", "phr.", "đóng góp vào, góp phần gây ra"],
  "cope with": ["/kəʊp wɪð/", "phr.", "đối phó, xoay xở để vượt qua"],
  coworking: [
    "/ˌkəʊˈwɜːkɪŋ/",
    "n.",
    "mô hình không gian làm việc chung",
  ],
  curriculum: ["/kəˈrɪkjələm/", "n.", "chương trình giảng dạy, khung chương trình học"],
  customer: ["/ˈkʌstəmə(r)/", "n.", "khách hàng"],
  cyberbullying: [
    "/ˈsaɪbəbʊliɪŋ/",
    "n.",
    "bắt nạt qua mạng",
  ],
  deadline: ["/ˈdedlaɪn/", "n.", "hạn chót hoàn thành công việc"],
  "deal with": ["/diːl wɪð/", "phr.", "giải quyết, xử lý"],
  deforestation: ["/ˌdiːˌfɒrɪˈsteɪʃn/", "n.", "nạn phá rừng"],
  digital: ["/ˈdɪdʒɪtl/", "adj.", "kỹ thuật số, trực tuyến"],
  disposable: ["/dɪˈspəʊzəbl/", "adj.", "dùng một lần rồi bỏ"],
  download: ["/ˌdaʊnˈləʊd/", "v. · n.", "tải dữ liệu xuống máy"],
  "eco-friendly": [
    "/ˌiːkəʊ ˈfrendli/",
    "adj.",
    "thân thiện với môi trường",
  ],
  email: ["/ˈiːmeɪl/", "n. · v.", "thư điện tử; gửi thư điện tử"],
  emission: ["/ɪˈmɪʃn/", "n.", "khí thải, sự phát thải"],
  endangered: ["/ɪnˈdeɪndʒəd/", "adj.", "có nguy cơ tuyệt chủng"],
  feedback: [
    "/ˈfiːdbæk/",
    "n.",
    "nhận xét, ý kiến phản hồi, góp ý",
  ],
  flexible: ["/ˈfleksəbl/", "adj.", "linh hoạt, dễ điều chỉnh"],
  "focus on": ["/ˈfəʊkəs ɒn/", "phr.", "tập trung vào"],
  "for instance": ["/fɔːr ˈɪnstəns/", "phr.", "ví dụ như, chẳng hạn"],
  freelance: [
    "/ˈfriːlɑːns/",
    "adj. · adv.",
    "làm việc tự do (không thuộc biên chế cố định)",
  ],
  "greenhouse gas": ["/ˌɡriːnhaʊs ˈɡæs/", "n.", "khí nhà kính"],
  habitat: ["/ˈhæbɪtæt/", "n.", "môi trường sống tự nhiên (của động, thực vật)"],
  "in addition": ["/ɪn əˈdɪʃn/", "phr.", "ngoài ra, thêm vào đó"],
  "in spite of": ["/ɪn spaɪt ɒv/", "phr.", "mặc dù, bất chấp"],
  "in terms of": ["/ɪn tɜːmz ɒv/", "phr.", "xét về mặt, về khía cạnh"],
  incentive: ["/ɪnˈsentɪv/", "n.", "sự khuyến khích, ưu đãi thúc đẩy"],
  infrastructure: ["/ˈɪnfrəstrʌktʃə(r)/", "n.", "cơ sở hạ tầng"],
  internship: ["/ˈɪntɜːnʃɪp/", "n.", "kỳ thực tập"],
  internet: ["/ˈɪntənet/", "n.", "mạng Internet"],
  "lead to": ["/liːd tuː/", "phr.", "dẫn đến, gây ra"],
  livestock: ["/ˈlaɪvstɒk/", "n.", "gia súc, vật nuôi trong trang trại"],
  livestream: ["/ˈlaɪvstriːm/", "n. · v.", "phát sóng trực tiếp qua mạng"],
  "long-term": ["/ˌlɒŋ ˈtɜːm/", "adj.", "dài hạn, lâu dài"],
  "look forward to": ["/lʊk ˈfɔːwəd tuː/", "phr.", "mong đợi, trông mong"],
  "mental health": ["/ˌmentl ˈhelθ/", "n.", "sức khỏe tinh thần"],
  mindfulness: ["/ˈmaɪndflnəs/", "n.", "sự chánh niệm, sự tập trung tỉnh thức"],
  misinformation: ["/ˌmɪsɪnfəˈmeɪʃn/", "n.", "thông tin sai lệch"],
  offline: ["/ˌɒfˈlaɪn/", "adj. · adv.", "ngoại tuyến, trực tiếp ngoài đời"],
  "on the other hand": [
    "/ɒn ðɪ ˈʌðə hænd/",
    "phr.",
    "mặt khác",
  ],
  online: ["/ˌɒnˈlaɪn/", "adj. · adv.", "trực tuyến, qua mạng"],
  overtime: ["/ˈəʊvətaɪm/", "n. · adv.", "giờ làm thêm, tăng ca"],
  podcast: ["/ˈpɒdkɑːst/", "n.", "chương trình âm thanh số nghe theo yêu cầu"],
  pollutant: ["/pəˈluːtənt/", "n.", "chất gây ô nhiễm"],
  predator: ["/ˈpredətə(r)/", "n.", "động vật săn mồi, thú ăn thịt"],
  productivity: ["/ˌprɒdʌkˈtɪvəti/", "n.", "năng suất làm việc"],
  recycle: ["/ˌriːˈsaɪkl/", "v.", "tái chế"],
  "rely on": ["/rɪˈlaɪ ɒn/", "phr.", "dựa vào, phụ thuộc vào, tin cậy vào"],
  "remote work": ["/rɪˈməʊt wɜːk/", "n.", "làm việc từ xa"],
  renewable: ["/rɪˈnjuːəbl/", "adj.", "có thể tái tạo (năng lượng mặt trời, gió…)"],
  "result in": ["/rɪˈzʌlt ɪn/", "phr.", "dẫn đến kết quả là, gây ra"],
  scholarship: ["/ˈskɒləʃɪp/", "n.", "học bổng"],
  "screen time": [
    "/ˈskriːn taɪm/",
    "n.",
    "thời gian sử dụng thiết bị điện tử có màn hình",
  ],
  seminar: ["/ˈsemɪnɑː(r)/", "n.", "buổi hội thảo chuyên đề"],
  "short-term": ["/ˌʃɔːt ˈtɜːm/", "adj.", "ngắn hạn, trước mắt"],
  smartphone: ["/ˈsmɑːtfəʊn/", "n.", "điện thoại thông minh"],
  "social media": ["/ˌsəʊʃl ˈmiːdiə/", "n.", "mạng xã hội"],
  subsidy: ["/ˈsʌbsədi/", "n.", "khoản trợ cấp (của nhà nước, tổ chức)"],
  sustainable: [
    "/səˈsteɪnəbl/",
    "adj.",
    "bền vững, duy trì được lâu dài mà không hại môi trường",
  ],
  "take into account": [
    "/teɪk ˈɪntuː əˈkaʊnt/",
    "phr.",
    "cân nhắc, tính đến",
  ],
  "take part in": ["/teɪk pɑːt ɪn/", "phr.", "tham gia vào"],
  "take place": ["/teɪk pleɪs/", "phr.", "diễn ra, được tổ chức"],
  telecommute: ["/ˈtelikəmjuːt/", "v.", "làm việc từ xa qua mạng"],
  tuition: ["/tjuˈɪʃn/", "n.", "học phí; sự dạy kèm"],
  upload: ["/ˌʌpˈləʊd/", "v. · n.", "tải dữ liệu lên mạng"],
  urbanization: ["/ˌɜːbənaɪˈzeɪʃn/", "n.", "quá trình đô thị hóa"],
  urbanisation: ["/ˌɜːbənaɪˈzeɪʃn/", "n.", "quá trình đô thị hóa"],
  volunteer: [
    "/ˌvɒlənˈtɪə(r)/",
    "n. · v.",
    "tình nguyện viên; làm tình nguyện",
  ],
  website: ["/ˈwebsaɪt/", "n.", "trang web"],
  "well-being": ["/ˈwel biːɪŋ/", "n.", "sự khỏe mạnh và hạnh phúc nói chung"],
  "well-known": ["/ˌwel ˈnəʊn/", "adj.", "nổi tiếng, được nhiều người biết đến"],
  "work-life balance": [
    "/ˌwɜːk laɪf ˈbæləns/",
    "n.",
    "sự cân bằng giữa công việc và cuộc sống cá nhân",
  ],
  workshop: ["/ˈwɜːkʃɒp/", "n.", "buổi thực hành chuyên đề; xưởng làm việc"],
  adapt: ["/əˈdæpt/", "v.", "thích nghi, thích ứng; điều chỉnh cho phù hợp"],
  bank: ["/bæŋk/", "n. · v.", "ngân hàng; bờ sông, bờ hồ"],
  book: [
    "/bʊk/",
    "n. · v.",
    "sách, cuốn sách; đặt trước, đặt chỗ (vé, phòng, bàn…)",
  ],
  cafe: ["/ˈkæfeɪ/", "n.", "quán cà phê, tiệm cà phê"],
  café: ["/ˈkæfeɪ/", "n.", "quán cà phê, tiệm cà phê"],
  charge: [
    "/tʃɑːdʒ/",
    "n. · v.",
    "phí, mức phí; tính phí; sạc điện; phụ trách",
  ],
  close: [
    "/kləʊz/",
    "v. · adj. · adv.",
    "đóng, khép lại; gần gũi, thân thiết; kỹ lưỡng",
  ],
  fair: ["/feə(r)/", "adj. · n.", "công bằng, hợp lý; khá tốt; hội chợ"],
  fine: ["/faɪn/", "adj. · n. · v.", "ổn, tốt đẹp; tiền phạt; phạt tiền"],
  issue: [
    "/ˈɪʃuː/",
    "n. · v.",
    "vấn đề đáng quan tâm; số phát hành; ban hành, cấp phát",
  ],
  kind: ["/kaɪnd/", "n. · adj.", "loại, kiểu, thứ; tử tế, tốt bụng"],
  match: [
    "/mætʃ/",
    "n. · v.",
    "trận đấu; sự phù hợp; khớp với, tương xứng với",
  ],
  matter: ["/ˈmætə(r)/", "n. · v.", "vấn đề, chuyện; quan trọng, có ý nghĩa"],
  mean: [
    "/miːn/",
    "v. · adj. · n.",
    "có nghĩa là, có ý định; keo kiệt; mức trung bình",
  ],
  mind: [
    "/maɪnd/",
    "n. · v.",
    "tâm trí, suy nghĩ; để tâm, phiền lòng, lưu ý",
  ],
  miss: ["/mɪs/", "v. · n.", "bỏ lỡ, trễ (chuyến xe, cơ hội…); nhớ nhung"],
  note: ["/nəʊt/", "n. · v.", "ghi chú, lưu ý; nhận thấy, ghi chép lại"],
  offer: [
    "/ˈɒfə(r)/",
    "v. · n.",
    "cung cấp, mang lại, đề nghị; lời mời, ưu đãi",
  ],
  open: ["/ˈəʊpən/", "v. · adj.", "mở, mở cửa, khai trương; cởi mở, công khai"],
  order: [
    "/ˈɔːdə(r)/",
    "n. · v.",
    "đơn đặt hàng, thứ tự; gọi món, đặt hàng, yêu cầu",
  ],
  park: ["/pɑːk/", "n. · v.", "công viên; đỗ xe, gửi xe"],
  plant: ["/plɑːnt/", "n. · v.", "cây cối, thực vật; nhà máy; trồng cây"],
  point: ["/pɔɪnt/", "n. · v.", "điểm, ý chính, quan điểm; chỉ ra"],
  post: [
    "/pəʊst/",
    "n. · v.",
    "bài đăng, bưu điện, vị trí công việc; đăng tải, gửi thư",
  ],
  present: [
    "/ˈpreznt/",
    "adj. · n. · v.",
    "hiện tại, có mặt; món quà; trình bày, giới thiệu",
  ],
  press: ["/pres/", "n. · v.", "báo chí, truyền thông; ấn, nhấn, thúc ép"],
  record: [
    "/ˈrekɔːd/",
    "n. · v.",
    "bản ghi, kỷ lục, hồ sơ; ghi âm, ghi chép lại",
  ],
  rest: ["/rest/", "n. · v.", "sự nghỉ ngơi; phần còn lại; nghỉ ngơi"],
  right: [
    "/raɪt/",
    "adj. · adv. · n.",
    "đúng, phù hợp; bên phải; ngay lập tức; quyền lợi",
  ],
  room: ["/ruːm/", "n.", "căn phòng; chỗ trống, không gian"],
  save: ["/seɪv/", "v. · n.", "tiết kiệm, lưu lại; cứu giúp, bảo vệ"],
  share: ["/ʃeə(r)/", "v. · n.", "chia sẻ, dùng chung; phần đóng góp, cổ phần"],
  shift: [
    "/ʃɪft/",
    "n. · v.",
    "ca làm việc; sự dịch chuyển, thay đổi; chuyển dịch",
  ],
  socket: ["/ˈsɒkɪt/", "n.", "ổ cắm điện; hốc, khớp nối"],
  spot: [
    "/spɒt/",
    "n. · v.",
    "địa điểm, nơi chốn; đốm, vết; phát hiện, nhận ra",
  ],
  stage: ["/steɪdʒ/", "n. · v.", "giai đoạn, chặng; sân khấu; tổ chức"],
  state: [
    "/steɪt/",
    "n. · v.",
    "trạng thái, tình trạng; nhà nước, bang; nêu rõ, phát biểu",
  ],
  store: ["/stɔː(r)/", "n. · v.", "cửa hàng; lưu trữ, tích trữ"],
  stress: [
    "/stres/",
    "n. · v.",
    "căng thẳng, áp lực; sự nhấn mạnh; nhấn mạnh",
  ],
  suit: ["/suːt/", "v. · n.", "phù hợp với, hợp với; bộ trang phục, bộ vest"],
  tip: ["/tɪp/", "n. · v.", "mẹo nhỏ, lời khuyên; tiền boa; đầu mút"],
  track: [
    "/træk/",
    "n. · v.",
    "theo dõi, bám sát; đường đua, đường ray, dấu vết",
  ],
  train: ["/treɪn/", "n. · v.", "tàu hỏa; đào tạo, huấn luyện, rèn luyện"],
  treat: ["/triːt/", "v. · n.", "đối xử, điều trị, chiêu đãi; niềm vui nho nhỏ"],
  turn: ["/tɜːn/", "v. · n.", "quay, rẽ, chuyển sang, trở nên; lượt, chỗ rẽ"],
  watch: ["/wɒtʃ/", "v. · n.", "xem, theo dõi, quan sát; đồng hồ đeo tay"],
  alright: ["/ˌɔːlˈraɪt/", "adj. · adv.", "ổn, được rồi, không sao"],
  basketball: ["/ˈbɑːskɪtbɔːl/", "n.", "môn bóng rổ; quả bóng rổ"],
  enormous: ["/ɪˈnɔːməs/", "adj.", "to lớn, khổng lồ"],
  heritage: [
    "/ˈherɪtɪdʒ/",
    "n.",
    "di sản (văn hóa, lịch sử, thiên nhiên); tài sản thừa kế",
  ],
  highlight: [
    "/ˈhaɪlaɪt/",
    "n. · v.",
    "điểm nổi bật, điểm nhấn; làm nổi bật, tô sáng",
  ],
  lightweight: ["/ˈlaɪtweɪt/", "adj. · n.", "nhẹ, gọn nhẹ; hạng cân nhẹ"],
  quiz: ["/kwɪz/", "n. · v.", "bài kiểm tra ngắn, trò chơi đố vui"],
  quizzes: ["/ˈkwɪzɪz/", "n.", "các bài kiểm tra ngắn, câu đố"],
  "shopping mall": ["/ˈʃɒpɪŋ mɔːl/", "n.", "trung tâm thương mại, khu mua sắm"],
  tech: ["/tek/", "n.", "công nghệ, kỹ thuật"],
  teen: ["/tiːn/", "n. · adj.", "thanh thiếu niên (từ 13 đến 19 tuổi)"],
  teenager: [
    "/ˈtiːneɪdʒə(r)/",
    "n.",
    "thanh thiếu niên (từ 13 đến 19 tuổi)",
  ],
  timetable: ["/ˈtaɪmteɪbl/", "n.", "thời khóa biểu, lịch trình"],
  "united nations": ["/juːˌnaɪtɪd ˈneɪʃnz/", "n.", "Liên Hợp Quốc (UN)"],
  "very good": ["/ˈveri ɡʊd/", "phr.", "rất tốt"],
};

function normalizeIpa(ipa) {
  if (!ipa) return "";
  const body = ipa
    .split(",")[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/ɹ/g, "r")
    .replace(/ɐ/g, "ə")
    .trim();
  return body ? `/${body}/` : "";
}

function loadIpaMap(filePath) {
  const map = new Map();
  const raw = readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const tab = line.indexOf("\t");
    if (tab <= 0) continue;
    const word = line.slice(0, tab).trim().toLowerCase();
    const firstIpa = normalizeIpa(line.slice(tab + 1));
    if (word && firstIpa && !map.has(word)) map.set(word, firstIpa);
  }
  return map;
}

const ipaUk = loadIpaMap(ipaUkPath);
const ipaUs = loadIpaMap(ipaUsPath);

function cleanSense(raw) {
  let s = raw
    .replace(/^-\s*/, "")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/-->/g, "→")
    .replace(INLINE_NOISE, " ")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "")
    .replace(/,\s*,/g, ",")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return "";
  if (/^xem\s+[a-z -]+$/i.test(s)) return "";
  if (/^[a-z]+\s+[a-z]\.\s+/i.test(s)) return "";
  if (s.length > 110) {
    const cut = s.slice(0, 110);
    const semi = Math.max(cut.lastIndexOf(";"), cut.lastIndexOf(","));
    s = (semi > 35 ? cut.slice(0, semi) : cut).trim();
  }
  return s.replace(/^[;,\s]+|[;,\s]+$/g, "");
}

function parseEvDict(filePath) {
  const entries = new Map();
  const raw = readFileSync(filePath, "utf8");
  const blocks = raw.split(/\r?\n(?=@)/);

  function saveEntry(key, ipa, posList, senses, isPhrase = false) {
    const norm = key
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/\s+/g, " ")
      .trim();
    if (!norm || norm.length > 48) return;
    if (!/^[a-z][a-z' -]*[a-z]$|^[a-z]$/.test(norm)) return;
    if (norm.split(" ").length > 5) return;

    const cleanSenses = [];
    const fallbackSenses = [];
    for (const sense of senses) {
      const trimmed = sense.replace(/^-\s*/, "").trim();
      if (SPECIALIZED_TAG.test(trimmed)) {
        const stripped = cleanSense(trimmed.replace(SPECIALIZED_TAG, ""));
        if (stripped && fallbackSenses.length < 2) fallbackSenses.push(stripped);
        continue;
      }
      const cleaned = cleanSense(sense);
      if (cleaned && !cleanSenses.includes(cleaned)) {
        cleanSenses.push(cleaned);
        if (cleanSenses.length >= 3) break;
      }
    }
    const chosen = cleanSenses.length ? cleanSenses : fallbackSenses.slice(0, 2);
    if (!chosen.length) return;

    let joined = chosen
      .join("; ")
      .replace(/^[a-zA-Zˈˌ'əɪʊɔæɑɜːʃʒθðŋ]+\s*\/;\s*/, "");
    if (joined.length > 180) {
      const cut = joined.slice(0, 180);
      const sep = Math.max(cut.lastIndexOf(";"), cut.lastIndexOf(","));
      joined = (sep >= 60 ? cut.slice(0, sep) : cut).trim();
    }
    const meaning = joined.replace(/[;,:\s]+$/, "");
    const pos = isPhrase
      ? "phr."
      : [...new Set(posList)].slice(0, 2).join(" · ");
    const resolvedIpa =
      ipaUk.get(norm) ?? ipaUs.get(norm) ?? normalizeIpa(ipa);

    const existing = entries.get(norm);
    if (!existing) {
      entries.set(norm, [resolvedIpa, pos, meaning]);
    } else if (cleanSenses.length > 0) {
      // Only enrich from general-sense entries, never append specialized Tech/Econ stubs onto a clean headword
      const [eIpa, ePos, eMeaning] = existing;
      const mergedIpa = eIpa || resolvedIpa;
      const mergedPos =
        ePos && pos && !ePos.includes(pos) && ePos.length < 10
          ? `${ePos} · ${pos}`
          : ePos || pos;
      const mergedMeaning =
        eMeaning.length < 45 && !eMeaning.includes(chosen[0])
          ? `${eMeaning}; ${chosen[0]}`.slice(0, 180)
          : eMeaning;
      entries.set(norm, [mergedIpa, mergedPos, mergedMeaning]);
    }
  }

  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    const header = lines[0]?.trim() ?? "";
    if (!header.startsWith("@")) continue;
    const body = header.slice(1).trim();
    const slashMatch = body.match(/^(.*?)\s+\/([^/]+)\/\s*$/);
    const headword = (slashMatch ? slashMatch[1] : body).trim();
    const rawIpa = slashMatch ? slashMatch[2].trim() : "";

    const posList = [];
    const mainSenses = [];
    let currentIdiom = null;
    let idiomSenses = [];

    const flushIdiom = () => {
      if (currentIdiom && idiomSenses.length) {
        saveEntry(currentIdiom, "", [], idiomSenses, true);
      }
      currentIdiom = null;
      idiomSenses = [];
    };

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      if (line.startsWith("!")) {
        flushIdiom();
        const phrase = line
          .slice(1)
          .replace(/\[.*?\]|\(.*?\)/g, "")
          .trim();
        if (phrase.split(/\s+/).length <= 4 && !phrase.includes("/")) {
          currentIdiom = phrase;
        }
        continue;
      }
      if (line.startsWith("*")) {
        flushIdiom();
        for (const [pattern, shortPos] of POS_MAP) {
          if (pattern.test(line)) posList.push(shortPos);
        }
        continue;
      }
      if (line.startsWith("-")) {
        if (currentIdiom) idiomSenses.push(line);
        else mainSenses.push(line);
      }
    }
    flushIdiom();
    saveEntry(headword, rawIpa, posList, mainSenses, headword.includes(" "));
  }
  return entries;
}

const entries = parseEvDict(evPath);

// Apply modern VSTEP B1–C1 definitions
for (const [word, tuple] of Object.entries(MODERN_VSTEP_OVERRIDES)) {
  entries.set(word, tuple);
}

// Overlay Mây's curated authored vocabulary & context wordCards highest priority
function overlayAuthored() {
  const contentSrc = readFileSync("src/lib/content.ts", "utf8");
  const vocabRegex =
    /\{\s*id:\s*"v\d+",\s*word:\s*"([^"]+)",\s*ipa:\s*"([^"]+)",\s*meaning:\s*"([^"]+)"/g;
  let m;
  let count = 0;
  while ((m = vocabRegex.exec(contentSrc))) {
    const [, w, ipa, meaning] = m;
    const key = w.trim().toLowerCase();
    const prev = entries.get(key);
    entries.set(key, [ipa, prev?.[1] ?? "", meaning]);
    count++;
  }
  const wordCardsSrc = readFileSync("src/lib/word-cards.ts", "utf8");
  const wcRegex =
    /word:\s*"([^"]+)",\s*ipa:\s*"([^"]+)",\s*meaning:\s*"([^"]+)"/g;
  while ((m = wcRegex.exec(wordCardsSrc))) {
    const [, w, ipa, meaning] = m;
    const key = w.trim().toLowerCase();
    const prev = entries.get(key);
    entries.set(key, [ipa, prev?.[1] ?? "", meaning]);
    count++;
  }
  return count;
}
const overlaid = overlayAuthored();

function candidateBases(word) {
  const out = new Set([word]);
  if (CONTRACTIONS[word]) out.add(CONTRACTIONS[word]);
  if (IRREGULAR[word]) out.add(IRREGULAR[word]);
  if (word.includes("-")) {
    out.add(word.replace(/-/g, " "));
    for (const part of word.split("-")) {
      if (part.length >= 2) {
        out.add(part);
        if (IRREGULAR[part]) out.add(IRREGULAR[part]);
      }
    }
  }
  const clean = word.replace(/n't$/i, "").replace(/'(?:s|re|ve|ll|d|m)$/i, "");
  out.add(clean);
  if (IRREGULAR[clean]) out.add(IRREGULAR[clean]);
  if (clean.endsWith("ies") && clean.length > 4)
    out.add(clean.slice(0, -3) + "y");
  if (clean.endsWith("ves") && clean.length > 4) {
    out.add(clean.slice(0, -3) + "f");
    out.add(clean.slice(0, -3) + "fe");
  }
  if (clean.endsWith("es") && clean.length > 3) {
    out.add(clean.slice(0, -2));
    out.add(clean.slice(0, -1));
  }
  if (clean.endsWith("s") && !clean.endsWith("ss") && clean.length > 3)
    out.add(clean.slice(0, -1));
  if (clean.endsWith("ied") && clean.length > 4)
    out.add(clean.slice(0, -3) + "y");
  if (clean.endsWith("ed") && clean.length > 4) {
    const stem = clean.slice(0, -2);
    out.add(stem);
    out.add(clean.slice(0, -1));
    if (stem.length >= 3 && stem.at(-1) === stem.at(-2))
      out.add(stem.slice(0, -1));
  }
  if (clean.endsWith("ing") && clean.length > 5) {
    const stem = clean.slice(0, -3);
    out.add(stem);
    out.add(stem + "e");
    if (stem.length >= 3 && stem.at(-1) === stem.at(-2))
      out.add(stem.slice(0, -1));
    if (clean.endsWith("ying")) out.add(clean.slice(0, -4) + "ie");
  }
  if (clean.endsWith("ily") && clean.length > 5)
    out.add(clean.slice(0, -3) + "y");
  if (clean.endsWith("ally") && clean.length > 6) {
    out.add(clean.slice(0, -2));
    out.add(clean.slice(0, -4));
  }
  if (clean.endsWith("ly") && clean.length > 4) {
    out.add(clean.slice(0, -2));
    out.add(clean.slice(0, -2) + "e");
  }
  if (clean.endsWith("ier") && clean.length > 4)
    out.add(clean.slice(0, -3) + "y");
  if (clean.endsWith("iest") && clean.length > 5)
    out.add(clean.slice(0, -4) + "y");
  if (clean.endsWith("er") && clean.length > 4) {
    const stem = clean.slice(0, -2);
    out.add(stem);
    out.add(stem + "e");
    if (stem.length >= 3 && stem.at(-1) === stem.at(-2))
      out.add(stem.slice(0, -1));
  }
  if (clean.endsWith("est") && clean.length > 5) {
    const stem = clean.slice(0, -3);
    out.add(stem);
    out.add(stem + "e");
    if (stem.length >= 3 && stem.at(-1) === stem.at(-2))
      out.add(stem.slice(0, -1));
  }
  return [...out];
}

function collectCorpusTokens() {
  const stringLiterals = [];
  for (const file of [
    "src/lib/content.ts",
    "src/lib/full-exam-content.ts",
    "src/lib/full-exam-02.ts",
  ]) {
    const src = readFileSync(file, "utf8");
    for (const match of src.matchAll(/"((?:\\.|[^"\\]){4,})"/g)) {
      stringLiterals.push(match[1]);
    }
  }
  for (const f of readdirSync("public/papers").filter((x) =>
    x.endsWith(".json"),
  )) {
    const p = JSON.parse(readFileSync(join("public/papers", f), "utf8"));
    if (!Array.isArray(p.sections)) continue;
    for (const s of p.sections) {
      for (const sl of s.slots) {
        stringLiterals.push(
          sl.title ?? "",
          sl.passage ?? "",
          sl.transcript ?? "",
          sl.prompt ?? "",
          ...(sl.cues ?? []),
          ...(sl.samples ?? []).map((x) => x.text ?? ""),
          ...(sl.items ?? []).flatMap((it) => [
            it.text,
            ...it.options.map((o) => o.text),
          ]),
        );
      }
    }
  }
  const fullText = stringLiterals.join("\n").toLowerCase().replace(/[’‘]/g, "'");
  const words = fullText.match(/[a-z]+(?:'[a-z]+)?(?:-[a-z]+)*/g) ?? [];
  const wordSet = new Set(words.filter((w) => w.length >= 2));

  const phraseSet = new Set(Object.keys(MODERN_VSTEP_OVERRIDES).filter((k) => k.includes(" ")));
  for (let i = 0; i < words.length - 1; i++) {
    const firstBases = candidateBases(words[i]);
    for (const fb of firstBases) {
      const bi = `${fb} ${words[i + 1]}`;
      if (entries.has(bi)) phraseSet.add(bi);
      if (i < words.length - 2) {
        const tri = `${bi} ${words[i + 2]}`;
        if (entries.has(tri)) phraseSet.add(tri);
      }
    }
  }
  return { wordSet, phraseSet };
}

const { wordSet, phraseSet } = collectCorpusTokens();
const core = {};

for (const [k, v] of Object.entries(MODERN_VSTEP_OVERRIDES)) {
  core[k] = entries.get(k) ?? v;
}
for (const phrase of phraseSet) {
  if (entries.has(phrase)) core[phrase] = entries.get(phrase);
}

let matchedCorpus = 0;
for (const token of wordSet) {
  let hit = false;
  for (const cand of candidateBases(token)) {
    if (entries.has(cand)) {
      core[cand] = entries.get(cand);
      hit = true;
    }
  }
  if (hit) matchedCorpus++;
}

const shards = {};
for (let c = 97; c <= 122; c++) shards[String.fromCharCode(c)] = {};

let shardCount = 0;
for (const [key, val] of entries) {
  if (core[key]) continue;
  const first = key[0];
  if (shards[first]) {
    shards[first][key] = val;
    shardCount++;
  }
}

const outDir = "public/dict";
mkdirSync(outDir, { recursive: true });

function writeCompact(filePath, obj) {
  const sorted = Object.fromEntries(
    Object.entries(obj).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
  const json = JSON.stringify(sorted);
  writeFileSync(filePath, json, "utf8");
  return {
    rawKB: Math.round(statSync(filePath).size / 1024),
    gzipKB: Math.round(gzipSync(json).length / 1024),
    count: Object.keys(sorted).length,
  };
}

const coreStats = writeCompact(join(outDir, "core.json"), core);
let totalShardRawKB = 0;
let totalShardGzipKB = 0;
for (const [letter, map] of Object.entries(shards)) {
  const st = writeCompact(join(outDir, `en-vi-${letter}.json`), map);
  totalShardRawKB += st.rawKB;
  totalShardGzipKB += st.gzipKB;
}

console.log(
  JSON.stringify(
    {
      totalParsedEntries: entries.size,
      overlaidAuthoredCards: overlaid,
      corpusWords: wordSet.size,
      corpusMatchedPct: Number(((matchedCorpus / wordSet.size) * 100).toFixed(1)),
      corpusPhrasesIncluded: phraseSet.size,
      core: coreStats,
      shards: {
        files: 26,
        entries: shardCount,
        totalRawKB: totalShardRawKB,
        totalGzipKB: totalShardGzipKB,
        avgGzipKB: Math.round(totalShardGzipKB / 26),
      },
    },
    null,
    2,
  ),
);
