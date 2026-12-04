# Mây — góc học VSTEP của riêng mình

Ứng dụng tiếng Việt cho một người học tại TP.HCM, dùng Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4 và Supabase tùy chọn. Chạy được ngay trên thiết bị khi chưa cấu hình dịch vụ đám mây.

**Bản HTTPS pilot:** [vstep-turtle.vercel.app](https://vstep-turtle.vercel.app). Ngày 12/09/2026 đã xác nhận 9 màn chính và toàn bộ 14 bài luyện tải đúng, trang không tồn tại trả 404, security headers hoạt động và cấu hình Supabase production đã có. Đăng nhập/đồng bộ bằng tài khoản thật, micro và thiết bị iOS/Android vẫn cần nghiệm thu trực tiếp.

## Chạy trên máy

Yêu cầu Node.js 24 và npm:

```sh
npm ci
npm run dev
```

Mở [http://127.0.0.1:3000](http://127.0.0.1:3000). Vào **Cài đặt** để chọn tên, mục tiêu, ngày thi, quỹ thời gian, kỹ năng ưu tiên và sở thích. Tiến độ bắt đầu từ dữ liệu thật.

## Có thể sử dụng

- Kế hoạch ngày giải thích lý do chọn bài theo năng lượng, lỗi đến hạn, mức chắc chắn, kết quả, recency và ngày thi; hành trình, thống kê theo giờ Việt Nam.
- 42 bài luyện ngắn bốn kỹ năng, giải thích câu hỏi, nháp Viết tự lưu, bài mẫu và tiêu chí tự kiểm tra.
- Sau khi nộp, 258 câu Nghe/Đọc tự biên soạn có chú giải bằng chứng và phân tích từng lựa chọn; bài Nghe phát lại riêng câu đó.
- Buổi rút gọn 51 phút, hai đề tự biên soạn đủ cấu trúc và năm đề nhập từ dữ liệu chủ dự án cung cấp. Mỗi đề đủ cấu trúc dài 172 phút: 35 Nghe, 40 Đọc, 2 Viết, 3 Nói. Đồng hồ phục hồi sau tải lại, tự lưu và chuyển phần khi hết giờ.
- Sổ câu sai ưu tiên lỗi “sai nhưng rất chắc”, số lần sai, subskill, luyện nhớ lại và lịch ôn; 68 thẻ từ biên soạn sẵn có ví dụ, phiên âm và phát âm, kèm từ điển Anh–Việt hai tầng (~94.000 mục từ tại `public/dict/`) cho phép bôi đen hoặc nhấp đúp 1–4 từ tiếng Anh để xem nghĩa, nghe đọc và gieo thẳng vào Vườn từ vựng (tự khóa khi đang thi bấm giờ).
- Hướng dẫn trực quan Spotlight theo ngữ cảnh cùng linh vật **Rùa nhỏ** (`src/lib/tour.ts`, `src/components/guided-tour.tsx`) với 6 kịch bản theo trang, tự lưu tiến độ riêng (`may-tour-v1`) và ẩn hoàn toàn trong phòng thi bấm giờ.
- Nháp, tô câu và ghi chú thay giấy khi luyện: ô nháp ở từng phần của đề và của bài học (từ khóa khi nghe, dàn ý trước khi viết hoặc nói), nút “Tô câu” cho bài đọc, bản chép lời và đề bài, rồi ghi chú bằng lời của mình dưới từng câu khi chữa bài. Nháp và câu tô thuộc về lượt làm nên làm lại là trang trắng; ghi chú thuộc về câu hỏi nên hiện lại mỗi lần gặp câu đó. Sổ ghi chú tìm không cần gõ dấu, đánh dấu “Cần nhớ”, khôi phục ghi chú đã xóa trong 30 ngày, in danh sách và nhắc sao lưu; tối đa 2000 ghi chú và 1,5 MB, nháp và câu tô tối đa 0,5 MB, đi theo bản sao lưu. Hai tab sửa cùng một ghi chú thì được hỏi giữ bản nào chứ không ghi đè, và một tab còn chạy bản cũ làm rơi ghi chú thì Mây đưa chúng về.
- Ghi âm, nghe lại, tải âm thanh; bản Nói đã hoàn thành có bản lưu riêng trong lịch sử.
- Sao lưu/nhập JSON có kiểm tra; dữ liệu hỏng được giữ để phục hồi. Snapshot Supabase thủ công có kiểm tra phiên bản.
- Giao diện máy tính/điện thoại, bàn phím, reduced motion, trạng thái lỗi và trang 404.
- Web app manifest và metadata cho màn hình chính; CSP nghiêm ngặt tương thích Chromium, Firefox và WebKit.

Phân tích nỗi đau, UX và ranh giới sản phẩm: [docs/PRODUCT.md](docs/PRODUCT.md).
Báo cáo bàn giao đầy đủ: [docs/HANDOVER.md](docs/HANDOVER.md).

## Năm đề nhập: 132–135 và Review 13/09

Vào **Phòng thi thử → Mở kho đề 132–135 và Review 13/09** hoặc `/papers`. Mỗi đề có 14 ngữ liệu Nghe với file MP3 trên máy chủ, bốn bài Đọc, hai đề Viết, ba phần Nói và bài mẫu để đối chiếu sau khi hoàn thành. Bản dịch có trong nguồn được mở ở màn đối chiếu sau khi nộp. Đáp án, bài viết và trạng thái của từng lượt được lưu trong cùng bản sao JSON/Supabase của Mây; bản ghi micro vẫn ở IndexedDB và phải tải riêng khi cần chuyển thiết bị.

Đề 132–135 và Review 13/09 có khóa đáp án cho đủ 75 câu/đề: **cả năm đề đều chấm được**. Đề 131 từng có trong kho nhưng thiếu toàn bộ khóa đáp án và transcript nên đã được gỡ ra. Các đề nhập chưa được Mây hoặc giáo viên thẩm định; không quy đổi kết quả thành bậc VSTEP. Audio và JSON của đề được tải khi mở, vì vậy cần kết nối lần đầu; chúng không được cam kết dùng offline trước khi tải.

Dữ liệu nguồn nằm ngoài repository tại `../vstep/data` trên máy hiện tại. Nếu cần tái tạo bản nhập sau khi nguồn đổi, chạy `node scripts/import-papers.mjs ../vstep/data` và rà lại 75 câu, audio và phiên bản học liệu trước khi phát hành. Bản nhập hiện dùng `version: 1`; lượt đã làm giữ mã phiên bản và dấu băm nguồn để phát hiện học liệu đổi.

## Kết nối Supabase cho tài khoản riêng

1. Tạo dự án Supabase. Chạy lần lượt `supabase/migrations/001_personal_study.sql` và `supabase/migrations/002_harden_snapshots.sql` trong SQL Editor của dự án mới.
2. Tắt đăng ký công khai trong Auth; tạo tài khoản email/mật khẩu cho người học và lấy UUID tài khoản.
3. Chạy SQL bằng quyền quản trị, thay UUID thực:

```sql
insert into public.allowed_learners(user_id) values ('YOUR_AUTH_USER_UUID');
```

4. Sao chép `.env.example` thành `.env.local`, điền Project URL và **publishable key**. Không đưa secret key/service-role key vào biến `NEXT_PUBLIC_*`.
5. Khởi động lại ứng dụng (production phải build lại). Vào **Cài đặt → Đồng bộ**, đăng nhập tài khoản vừa cấp.
6. Thiết bị đầu tiên lưu lên đám mây. Thiết bị mới đăng nhập rồi tải bản đám mây về trước khi học. Khi tải về, ứng dụng xuất bản thiết bị hiện tại trước khi thay thế. Nếu xung đột phiên bản, xuất bản cục bộ rồi tải bản mới; không tự gộp hai nhánh lịch sử.

Migration bật RLS, chỉ tài khoản được cấp phép truy cập snapshot của mình. RPC kiểm tra revision trong giao dịch để tránh phiên cũ ghi đè qua luồng đồng bộ. Dự án Supabase thật đã được cấu hình và luồng đăng nhập, lưu, tải snapshot đã kiểm thử trên máy local; CI tiếp tục kiểm tra SQL/RLS độc lập bằng PostgreSQL qua PGlite. Chưa nghiệm thu đồng bộ trên thiết bị thứ hai.

## Dữ liệu và âm thanh

- Hồ sơ, đáp án, nháp và lịch sử ở localStorage; bản ghi âm ở IndexedDB. Dùng nhất quán một địa chỉ: `localhost` và `127.0.0.1` có kho dữ liệu khác nhau.
- JSON và Supabase snapshot **không bao gồm bản ghi micro**. Dùng nút tải bản ghi để giữ file hoặc chuyển thiết bị. Các file MP3 của đề nhập là tài nguyên tĩnh của ứng dụng. Xóa dữ liệu trình duyệt/chế độ riêng tư có thể xóa tiến độ và bản ghi. Service worker lưu màn chính và bài của kế hoạch ngày; audio đề nhập không được tải sẵn.
- Micro chỉ mở khi bấm ghi âm, cần HTTPS hoặc localhost. Dừng ghi âm và chờ nút tải xuất hiện trước khi đóng/tải lại trang. Nếu trình duyệt crash khi đang thu, đoạn chưa lưu không thể bảo đảm khôi phục.
- Bài tự biên soạn dùng speech synthesis của hệ điều hành. Kho đề nhập phát các file MP3 đi kèm dữ liệu. Khả năng phát phụ thuộc thiết bị và kết nối khi file chưa được tải.
- Đăng xuất đám mây chỉ kết thúc phiên trên thiết bị hiện tại và vẫn giữ dữ liệu học. Đây là ứng dụng cho thiết bị cá nhân, không phải kho được mã hóa bằng mật khẩu đăng nhập.
- Đồng bộ dừng chờ sau 20 giây hoặc khi rời Cài đặt/đổi phiên đăng nhập. Nếu lần tải lên hết thời gian chờ, máy chủ có thể đã nhận bản sao; xuất bản thiết bị rồi tải bản cloud để kiểm tra trước khi thử lại. Không tự gửi lại hoặc tự hợp nhất dữ liệu.

## Chấm bài Viết và Nói bằng AI (tùy chọn)

Nút “Chấm bằng AI” ở màn chữa đề và kết quả bài học **chỉ hiện khi máy chủ có đủ hai biến môi trường** (không bao giờ đặt trong `NEXT_PUBLIC_*` hay trong repo): `GEMINI_API_KEY` (khóa Gemini của dự án Google đã gắn thanh toán, vì gói miễn phí cho Google dùng nội dung gửi lên) và `GRADER_PASSCODE` (chuỗi ngẫu nhiên dài **tối thiểu 12 ký tự**; Gùa nhập một lần ở Cài đặt). Khi bấm nút, chỉ đề bài và bài viết đó đi qua `/api/grade/writing` tới Gemini (hoặc, với phần Nói, các bản ghi âm đi qua `/api/grade/speaking`); kết quả lưu cùng dữ liệu học kèm nhãn rõ **điểm ước lượng để theo dõi tiến bộ, có thể lệch điểm thi thật**; xem [docs/PLAN-CHAM-AI.md](docs/PLAN-CHAM-AI.md). Bộ đo: `npx tsx scripts/grading-eval/run.ts <chế độ>` (chạy tay, không chạy trong CI).

## Kiểm tra và triển khai

```sh
npm run check
npx playwright install chromium firefox webkit
npm run test:e2e
npm run test:production
```

`check` chạy ESLint, typecheck, Vitest và production build. `test:production` build rồi chạy toàn bộ Playwright trên `next start` ở cổng 3100; không dùng lại dev server cổng 3000. CI chạy bộ trình duyệt trên bản production đã build: toàn bộ suite ở Chromium và luồng Reading/Listening trọng yếu ở Firefox cùng WebKit. Gùa dùng Chrome và Brave (cùng engine Blink với Chromium của Playwright, chạy có thanh cuộn thật như trình duyệt máy tính); Safari/iOS ngoài phạm vi. Kiểm thử gồm chấm câu hỏi, lịch ôn, kế hoạch ngày, khôi phục deadline, cả hai bài Viết, RLS/xung đột SQL, nhiều tab cùng bài, lỗi lưu dữ liệu, từ chối micro, responsive, CSP và axe. MediaRecorder dùng nguồn micro giả lập Chromium; cần thử micro thật trên thiết bị người học. CI nằm trong `.github/workflows/check.yml`. Kết quả rà soát: [docs/QUALITY.md](docs/QUALITY.md).

Chạy bản build bằng `npm run build` rồi `npm start`. Bản pilot đã deploy trên Vercel với HTTPS và hai biến Supabase ở thời điểm build. Build cần mạng để lấy Be Vietnam Pro qua `next/font/google`. Chưa có tên miền riêng, monitoring hoặc quy trình vận hành production.

Trước khi dùng bản host với dữ liệu thật: thử đăng nhập/đồng bộ giữa hai thiết bị, xuất/khôi phục bản sao, nghe và ghi âm trên đúng máy tính người học. Có thể dùng chế độ lưu trên thiết bị mà không bật Supabase.

## Độ chân thực của nội dung

Định dạng đối chiếu với [ULIS VSTEP Test format](https://vstep.vnu.edu.vn/test-format/) và [ĐH Sư phạm TP.HCM](https://vstep.hcmue.edu.vn/index.php/gioi-thieu/dinh-dang-de-thi/bac-345). Đề đầy đủ có đúng số câu và thời lượng theo khung; bốn bài Đọc của Mây dài khoảng 1.900–2.050 từ, nằm trong phạm vi 1.900–2.500 từ được ULIS công bố. Bốn bài Đọc của đề mở rộng từ bài ngắn nhưng cả 40 câu hỏi là câu riêng của đề; Viết/Nói vẫn dùng lại bài trong thư viện. Không dùng đánh giá đầu vào nếu đã học trước.

Sau mỗi bài Reading/Listening ngắn, kết quả phân tách theo dạng câu hỏi và đối chiếu đáp án với mức **Đoán / Chưa chắc / Rất chắc** để chỉ ra lỗi hiểu nhầm và câu đúng còn thiếu chắc chắn. Trong đề có giờ, hộp xác nhận nộp báo rõ số câu bỏ trống; transcript Listening chỉ xuất hiện sau khi kết thúc buổi luyện.

Tất cả bài tập tự biên soạn, chưa được giáo viên thẩm định độ khó. Nghe của bài tự biên soạn cho phép phát lại và dùng giọng tổng hợp; đây là luyện theo cấu trúc, chưa tái hiện điều kiện phòng thi chính thức. Viết và Nói có lưu bài, tự đối chiếu với bài mẫu và có thể chấm ước lượng bằng AI (Gemini) khi máy chủ bật khóa, **chưa có giáo viên chấm thẩm định**. Không quy đổi tỷ lệ đúng thành B1/B2/C1 hay hứa điểm thi. Kho hiện tại chưa đủ cho chương trình C1 toàn diện.
