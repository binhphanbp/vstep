# Báo cáo bàn giao website Mây VSTEP

**Ngày cập nhật báo cáo:** 29/11/2026

**Mốc nền tảng được đánh giá:** release Reading và Listening `6cdbbfe` ngày 13/09/2026. **Cập nhật 10/12/2026:** bản năm đề nhập, chấm bài bằng AI, từ điển bôi đen 2 tầng, hướng dẫn trực quan Rùa nhỏ, thanh cuộn tùy biến và Bảng IPA & khẩu hình phát âm (`/ipa`) đạt **437 unit, 231 E2E**, build 108 route, axe trên 20 màn (bản đề nhập ban đầu phát hành ở commit `ff8faef`, đề 131 sau đó được gỡ còn năm đề). Năm đề 132–135 và Review 13/09 có đủ 375 đáp án Nghe/Đọc; đề 131 thiếu khóa đáp án và transcript nên đã được gỡ khỏi kho. CI và smoke production đúng SHA đều đạt; chi tiết và phạm vi còn mở ghi trong QUALITY.md và STATUS.md. Release `32422fa` ngày 14/09 là mốc trước đó.
**Nhánh chính:** `main`  
**Repository:** <https://github.com/binhphanbp/vstep>  
**Bản HTTPS pilot:** <https://vstep-turtle.vercel.app>
**Đối tượng sử dụng:** một người học VSTEP tại TP.HCM, tên thân mật “Rùa”, được gọi là “Gùa” trong website

## 1. Kết luận bàn giao

Mây hiện là một ứng dụng luyện VSTEP cá nhân có kế hoạch học theo ngày, thư viện luyện bốn kỹ năng, một buổi thi rút gọn, hai đề tự biên soạn và năm đề nhập từ dữ liệu chủ dự án cung cấp, từ vựng, ôn lỗi sai, lịch sử tiến bộ, ghi âm, sao lưu và đồng bộ Supabase thủ công. Reading và Listening của học liệu tự biên soạn có phản hồi theo dạng câu và độ chắc chắn; kho đề nhập hiển thị đáp án có sẵn trong nguồn sau khi nộp. Cả năm đề nhập đều có đáp án; đề 131 thiếu khóa đáp án và transcript nên đã được gỡ khỏi kho. Các đề nhập lưu đáp án, bài viết và trạng thái trong bản sao Mây; audio ghi âm vẫn lưu riêng. Giao diện đã được kiểm thử tự động ở viewport máy tính và điện thoại, dùng tone hồng pastel, tối ưu cho tiếng Việt và cá nhân hóa cho Gùa. Release `6cdbbfe` đã qua GitHub Actions và smoke HTTPS với 57 unit và 40 E2E trên Chromium, Firefox và WebKit; release `32422fa` đạt 81 unit và 44 E2E. Bản làm việc hiện tại đạt 437 unit và 231 E2E trên cùng ba engine sau khi hoàn tất kiểm thử. Chưa nghiệm thu trên máy thật của Gùa (Chrome hoặc Brave trên laptop); Safari/iOS ngoài phạm vi theo chủ dự án (12/10/2026).

Sản phẩm đủ để Gùa pilot hằng ngày trên bản HTTPS hoặc local nhằm thu thập phản hồi thực tế. Chưa nên mô tả đây là hệ luyện thi VSTEP toàn diện đã được kiểm định hoặc đã nghiệm thu vận hành. Hai đề của Mây tự biên soạn dùng giọng tổng hợp; năm đề nhập có MP3 gốc của bộ dữ liệu. Cả hai nguồn học liệu chưa được giáo viên của Mây thẩm định. Bài Viết và Nói có thể chấm ước lượng bằng AI (Gemini) khi máy chủ cấu hình khóa và mã chấm bài, chưa có giáo viên thẩm định. Bản host chưa được kiểm thử đăng nhập và đồng bộ bằng tài khoản thật, micro hoặc thiết bị thật của người học.

Hai việc vốn cần người quyết định nay mỗi việc chỉ còn một thao tác. Cài đặt có nút **Gửi báo lỗi** đưa bản mô tả dạng chữ vào khay chia sẻ hoặc clipboard của điện thoại, mang đúng những gì bản JSON được phép mang. Chủ website đã chọn không bật cổng chờ CI của Vercel; quy trình phát hành yêu cầu CI xanh trước merge và smoke sau deploy. [UAT-MAY-TINH.md](UAT-MAY-TINH.md) (22 mục cho laptop Windows · Chrome & Brave) và [UAT-DIEN-THOAI.md](UAT-DIEN-THOAI.md) (20 mục điện thoại) là danh sách nghiệm thu trên máy thật của Gùa, chưa ai chạy. Ngày 08/10/2026 chủ dự án quyết định **bỏ hết phần dành cho giáo viên** (Gói gửi giáo viên, Gói duyệt học liệu): Mây chỉ dùng cho Gùa; việc chấm Viết và Nói sẽ làm bằng AI theo [PLAN-CHAM-AI.md](PLAN-CHAM-AI.md).

Các hạng mục kỹ thuật P0 về lịch sử học liệu, kiểm tra payload cloud, timeout mạng, backup khi lỗi và smoke test sau triển khai đã hoàn thành trong mã nguồn. Migration gia cố quyền ghi Supabase đã áp dụng và hậu kiểm thành công trên production ngày 13/09/2026. Nghiệm thu thiết bị thật, thẩm định học liệu, đánh giá đầu vào và phản hồi Viết hoặc Nói vẫn đang mở và được liệt kê tại Mục 12.

## 2. Mục tiêu sản phẩm và hướng đi

Website được xây cho một người học cụ thể, không phải nền tảng thương mại hoặc hệ thống quản trị nhiều người dùng. Hướng đi phù hợp là một “góc học riêng” giúp người học mở website và biết ngay hôm nay nên học gì, học trong bao lâu, vì sao bài đó được chọn và mình đã tiến bộ thế nào.

Ba nguyên tắc đang chi phối thiết kế sản phẩm:

1. **Giảm áp lực bắt đầu.** Mỗi ngày chỉ gợi ý tối đa ba hoạt động phù hợp quỹ thời gian. Khi chọn trạng thái “Hơi mệt”, ngân sách học giảm xuống tối đa 15 phút.
2. **Cá nhân hóa bằng dữ liệu thật.** Kế hoạch dựa trên lỗi đến hạn, lỗi sai với mức tự tin cao, độ chính xác gần đây, độ lâu chưa luyện, ngày thi, kỹ năng ưu tiên, chủ đề yêu thích và mức năng lượng. Mỗi bài gợi ý hiển thị lý do được chọn. Hệ thống không tạo điểm khởi đầu hoặc thành tích giả.
3. **Trung thực về năng lực sản phẩm.** Trắc nghiệm có thể chấm tự động; bài Viết và Nói chỉ lưu bài, hỗ trợ tự kiểm tra và đưa bài mẫu. Website không tự quy đổi kết quả sang bậc B1, B2 hoặc C1.

Trong các vòng phát triển tiếp theo, nên ưu tiên chất lượng học liệu, phản hồi Viết/Nói và trải nghiệm trên thiết bị thật trước khi mở rộng thêm tính năng trang trí hoặc cơ chế trò chơi.

## 3. Nỗi đau người học và cách website giải quyết

| Nỗi đau                                        | Giải pháp đã triển khai                                                                                                                                                                     | Trạng thái                             |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Không biết hôm nay học gì                      | Kế hoạch ngày tự chọn tối đa ba bài theo thời gian, lỗi đến hạn, mức chắc chắn, độ chính xác, độ lâu chưa luyện, ngày thi, kỹ năng ưu tiên và sở thích; từng bài giải thích lý do được chọn | Hoàn thành bản cá nhân hóa v2 đầu tiên |
| Khó duy trì khi mệt hoặc bận                   | Chọn mức năng lượng; ngày mệt tự giảm quỹ học; chuỗi ngày tính theo giờ Việt Nam và không phạt ngày hiện tại chưa kết thúc                                                                  | Hoàn thành                             |
| Làm sai lặp lại nhưng không biết ôn gì         | Kết quả tách theo dạng câu và độ chắc chắn; câu sai được gom theo subskill, số lần sai; lỗi “sai nhưng rất chắc” được ưu tiên, yêu cầu làm lại và có lịch ôn                                | Hoàn thành vòng phản hồi đầu tiên      |
| Không biết câu trả lời Nói tốt nghe ra sao     | 9 đề Nói đều có câu trả lời mẫu tự biên soạn, viết theo lối nói, đặt cạnh bộ tiêu chí tự kiểm tra                                                                                           | Hoàn thành ở quy mô ban đầu            |
| Học từ rồi quên                                | 68 thẻ từ có phiên âm, nghĩa, ví dụ, phát âm và lịch ôn theo mức nhớ; 48 thẻ trích đúng một câu trong bài Đọc/Nghe và chỉ vào vườn khi bài đó đã học                                        | Hoàn thành ở quy mô ban đầu            |
| Ngại luyện Viết và Nói                         | Nháp tự lưu, đếm từ, tiêu chí tự kiểm tra, bài mẫu; Nói có ghi âm, nghe lại và tải file                                                                                                     | Hoàn thành phần tự luyện               |
| Lo áp lực thời gian và chuyển phần             | Có buổi rút gọn 51 phút và đề đủ cấu trúc 172 phút; đồng hồ theo deadline tuyệt đối, phục hồi sau tải lại                                                                                   | Hoàn thành                             |
| Sợ mất bài khi tab treo hoặc trình duyệt crash | Tự lưu localStorage, IndexedDB cho audio, JSON backup, bảo vệ dữ liệu hỏng và xử lý nhiều tab                                                                                               | Hoàn thành trong giới hạn trình duyệt  |
| Không nhìn thấy tiến bộ                        | Thống kê phút học, số lượt, chuỗi ngày, độ chính xác Nghe/Đọc và lịch sử bài                                                                                                                | Hoàn thành                             |
| Học một mình dễ nhàm chán                      | Giao diện hồng pastel, microcopy nhẹ nhàng, mood check-in, con trỏ riêng và cá nhân hóa “Gùa/Rùa”                                                                                           | Hoàn thành                             |

## 4. Phạm vi chức năng đã hoàn thành

### 4.1 Góc học hôm nay

- Chào người học theo tên đã cấu hình; mặc định là “Gùa”.
- Tạo kế hoạch ngày ổn định trong cùng một ngày, tối đa ba bài và tránh lặp kỹ năng trong một kế hoạch.
- Ưu tiên bài chưa học, kỹ năng cần tập trung, chủ đề yêu thích và kỹ năng có độ chính xác gần đây dưới 65%.
- Hiển thị bài đã hoàn thành, số phút đã học, lịch bảy ngày và số từ đến hạn ôn.
- Cho chọn năng lượng “Hơi mệt”, “Ổn nè” hoặc “Đầy năng lượng”.

### 4.2 Hồ sơ và cá nhân hóa

- Cấu hình tên gọi, mục tiêu B1/B2/C1, trình độ tự đánh giá, ngày thi, số phút học mỗi ngày, kỹ năng ưu tiên và chủ đề yêu thích.
- Dùng “Gùa” trong lời chào, động viên, kế hoạch và tiến độ; dùng “Rùa nhỏ” như dấu ấn thân mật ở sidebar.
- Tự chuyển hồ sơ mặc định cũ có tên “bạn” sang “Gùa” mà không thay tên do người học đã chọn.
- Cảnh báo rõ kho bài hiện tập trung B1-B2 nếu người học chọn C1.

### 4.3 Lộ trình

- Bốn chặng: làm quen và tìm nhịp; vững nền; mở rộng và kết nối ý; tập nhịp thi và nhìn lại.
- Trạng thái từng chặng được tính từ hồ sơ và lịch sử bài đã làm, không đánh dấu hoàn thành giả.
- Nút hành động đưa thẳng đến bước tiếp theo phù hợp.

### 4.4 Thư viện luyện bốn kỹ năng

- 42 bài luyện ngắn gồm 12 bài Đọc, 12 bài Nghe, 9 bài Viết và 9 bài Nói.
- Bài Đọc/Nghe có câu hỏi, đáp án, giải thích, chấm điểm chính xác và chẩn đoán theo dạng câu cùng mức chắc chắn.
- Bài Viết có đề, giới hạn thời gian gợi ý, đếm từ, nháp tự lưu, bộ tiêu chí tự kiểm tra ba mức (của Mây, không phải thang chấm hội đồng thi), bài mẫu để đối chiếu và gói in được để gửi người chấm.
- Bài Nói có đề, gợi ý cấu trúc, ghi âm qua MediaRecorder, nghe lại, tải file và lưu bản ghi theo lượt học.
- Bộ lọc theo kỹ năng, tìm kiếm và trạng thái đã khám phá.

### 4.5 Phòng luyện có giờ

- **Chế độ rút gọn 51 phút:** Nghe 10 phút, Đọc 15 phút, Viết 20 phút, Nói 6 phút.
- **Chế độ đủ cấu trúc 172 phút, hai đề độc lập:** Nghe 40 phút với 35 câu, Đọc 60 phút với 40 câu, Viết 60 phút với hai bài, Nói 12 phút với ba phần. Đề 01 mở rộng bốn bài Đọc của thư viện (câu hỏi là của riêng đề) và dùng lại phần Viết/Nói của thư viện; **đề 02 không dùng chung mã bài, mã câu, ngữ liệu hay đề bài nào** với đề 01 và thư viện, nên dùng được để đo lại sau một giai đoạn học.
- Đồng hồ dùng deadline tuyệt đối nên tiếp tục đúng sau khi reload, chuyển tab hoặc để máy ngủ.
- Tự lưu đáp án, hai bài Viết và bản ghi từng phần Nói.
- Báo rõ số câu Nghe/Đọc còn bỏ trống trước khi nộp; transcript Nghe chỉ xuất hiện trong phần đối chiếu sau khi hoàn thành.
- Tự chuyển phần khi hết giờ; có điều kiện chống tab cũ nộp nhầm phần mới và chống tạo lượt nộp trùng.
- Kết quả tách rõ điểm câu hỏi khách quan với phần Viết/Nói chưa được chấm.

### 4.5b Kho năm đề nhập

- `/papers` có năm đề 132–135 và Review 13/09. Mỗi đề gồm 35 câu Nghe, 40 câu Đọc, hai bài Viết, ba phần Nói và 172 phút; 105 file MP3 đi kèm gồm 70 bài Nghe và 35 bài mẫu.
- Cả năm đề có đủ 375 khóa đáp án cùng lời giải. Đề 131 từng có trong kho nhưng thiếu 75 khóa đáp án và transcript nên đã được gỡ ngày 07/10/2026. Mã `131` vẫn là mã hợp lệ trong schema để bản sao lưu cũ có lượt làm đề này vẫn khôi phục được; không màn hình nào liệt kê lượt đó.
- Dữ liệu lượt làm lưu cùng bản sao JSON và Supabase, theo version và dấu băm nguồn; bản ghi micro ở IndexedDB, phải tải riêng. Bản dịch chỉ mở sau khi nộp; kết quả không quy đổi sang bậc VSTEP.

### 4.6 Từ vựng, từ điển bôi đen và sổ lỗi sai

- 68 thẻ biên soạn sẵn có IPA, nghĩa tiếng Việt, ví dụ và chủ đề, cộng tối đa 1.000 thẻ người học tự gieo (`customWords`) qua từ điển bôi đen hoặc câu từ vựng trong ngữ cảnh đã làm sai.
- **Từ điển Anh–Việt hai tầng tại chỗ** (`public/dict/core.json` + 26 mảnh `en-vi-a..z.json`, hơn 94.000 mục từ): bôi đen hoặc nhấp đúp 1–4 từ tiếng Anh trong bài đọc hay màn chữa đề để tra nghĩa, nghe phát âm và lưu kèm nguyên câu ví dụ vào Vườn từ; tự động khóa hoàn toàn trong giờ thi bấm giờ.
- Phát âm bằng giọng tổng hợp của thiết bị.
- Lịch ôn thay đổi theo bốn mức: chưa nhớ, khó, nhớ rồi và rất chắc.
- Câu sai từ bài luyện và đề thi được gom một lần vào sổ lỗi.
- Người học phải chọn lại đáp án trước khi xem kết quả và giải thích.

### 4.6b Hoạt động ngoại tuyến, hướng dẫn trực quan, nguồn gốc học liệu và báo lỗi

- Service worker viết tay cho phép mở lại app và tra từ Tầng 1 (`core.json`) khi mất mạng; không lời gọi Supabase hay `/api/*` nào bị cache, và chỉ đăng ký ở bản production.
- **Hướng dẫn trực quan Spotlight cùng Rùa nhỏ** (`src/lib/tour.ts`, `src/components/guided-tour.tsx`): 6 kịch bản theo ngữ cảnh trang với linh vật SVG Rùa nhỏ 4 dáng, lưu riêng tại `may-tour-v1` và khóa hoàn toàn khi đang thi bấm giờ.
- Mỗi bài học hiện người soạn và trạng thái thẩm định. Hiện tại **chưa bài nào qua thẩm định của giáo viên**; nhãn B1/B2 là định hướng biên soạn.
- Cài đặt có nút gửi/tải file báo lỗi gồm thông tin máy, số lượng dữ liệu và tối đa 10 lỗi gần nhất (đã tự động ẩn token/email/query nhạy cảm); file không chứa bài viết, bản nháp hay bản ghi âm.

### 4.6c Nháp, tô câu và sổ ghi chú

Ba công cụ thay giấy khi luyện; kế hoạch và cách đo nằm ở [PLAN-GHI-CHU.md](PLAN-GHI-CHU.md).

- **Nháp:** ô chữ ở từng phần của đề kho (phòng thi mô phỏng lẫn luyện thoải mái: Nghe, Đọc, dàn ý Viết, dàn ý Nói kể cả phút chuẩn bị), ở bài học và ở buổi thi rút gọn. Không tính điểm hay số từ, lưu theo từng phím như bài viết bên cạnh. Thuộc về **lượt làm**: làm lại đề là trang trắng, xem lại lượt cũ thấy đúng trang của ngày đó, và một lượt bị bỏ khi vượt 100 lượt thì mang nháp đi theo.
- **Tô câu:** nút “Tô câu” trên bài đọc, bản chép lời (sau khi nộp) và đề bài; bấm hoặc chạm vào một câu để tô, bấm lần nữa để bỏ; dùng được bằng Tab và Enter. Một màu. Tô theo câu chứ không theo khoảng chữ, vì bôi chọn bằng bàn phím không làm được trên chữ thường và trên điện thoại rất khó. Câu được tách theo cùng quy tắc với giọng đọc (không cắt ở “Dr.”, số thập phân, “a.m.”). Tô tìm lại câu của mình bằng vài chữ đầu nếu bài đã đổi, và báo rõ câu nào không còn tìm thấy.
- **Ghi chú** bằng lời của mình dưới từng câu **sau khi đã biết đáp án**: màn chữa đề kho đề (Nghe, Đọc, từng bài Viết, từng phần Nói), “Làm lại câu sai”, kết quả bài học, kết quả buổi thi rút gọn và Sổ tay lỗi sai; thêm ô “Rút kinh nghiệm” cho cả đề hoặc cả bài. Gắn với câu hỏi nên hiện lại mỗi lần gặp lại câu đó; khi đang làm bài thì không hiện, để một ghi chú giải thích đáp án không lộ ở lần làm lại. Từ một câu đã tô có thể viết ghi chú kèm đúng câu đó, và một trang nháp có thể giữ lại thành ghi chú.
- Tự lưu sau 0,9 giây ngừng gõ và khi rời ô hoặc rời trang; năm gợi ý một chạm do Mây đặt; khi trình duyệt không ghi được thì ô báo đúng lỗi và hỏi trước khi bỏ chữ vừa viết.
- **Hai tab cùng một ghi chú:** ô nhớ bản nó bắt đầu từ đó. Tab kia lưu mà ô này chưa gõ thì ô này theo bản mới; đã gõ thì **không ghi đè** mà hiện cả hai bản với “Giữ cả hai”, “Giữ bản của tôi”, “Dùng bản bên kia” (`editNote` có tham số `ifBody`). Ghi chú bị xóa ở tab khác: ô chưa gõ thì đóng, ô đã gõ thì hỏi hoặc giữ phần đang viết thành ghi chú mới.
- **Tab bản cũ:** mỗi lần lưu, bản này đóng dấu `rev` vào hồ sơ. Hồ sơ nhận từ tab khác mà không có dấu là do một bản cũ lưu (nó bỏ mọi trường nó không biết); ghi chú, nháp và câu tô được đưa về từ trí nhớ của tab (`src/lib/recovery.ts`), và, khi không có tab nào của bản này đang mở, từ một bản chép trong IndexedDB (`recovery-copy.ts`, `recovery-keeper.tsx`). Hồ sơ được đóng dấu ngay khi mở (khi đã biết là còn nguyên). Hồ sơ không có dấu mà **có chủ ý** (nhập bản sao, xóa hết) thì không bị đưa về, vì chúng được ghi bằng bản này và mang dấu.
- **Gõ tiếng Việt:** ô nháp và ô ghi chú đã được thử với hai họ bộ gõ (gõ ghép tại chỗ; gõ rồi sửa bằng Backspace như Unikey và EVKey), xem `tests/e2e/typing.spec.ts`.
- Trang `/notes`: tìm mọi từ không cần gõ dấu, lọc theo kỹ năng, đề hoặc bài, ★ “Cần nhớ”, sắp xếp, sửa tại chỗ, xóa có “Hoàn tác”, mục “Đã xóa gần đây” khôi phục trong 30 ngày, mở đúng chỗ đã ghi, in danh sách đang lọc, nhắc sao lưu (nút tải ngay tại thông báo, cả ở Trang chủ) khi có từ 10 ghi chú mới chưa nằm trong bản sao nào, hoặc ít hơn nhưng bản sao cuối đã quá 14 ngày; nhận xét giáo viên đã chép ở “Gói gửi giáo viên” hiện thêm ở đó (chỉ đọc).
- Giới hạn kiểm ngay lúc ghi (`src/lib/notes.ts`, `src/lib/work.ts`): ghi chú tối đa 2000 (tính cả mục đã xóa), 2000 ký tự mỗi ghi chú, 1,5 MB; nháp tối đa 2000 ký tự mỗi phần và 40 phần mỗi lượt, mỗi bài tô tối đa 60 câu, và toàn bộ nháp cùng câu tô tối đa 0,5 MB. Tất cả nằm trong cùng state và đi theo bản sao lưu và đồng bộ; file báo lỗi chỉ đếm số ghi chú.

### 4.7 Tiến bộ và lịch sử

- Tổng phút luyện, số lượt, số bài khác nhau, chuỗi ngày và biểu đồ bảy ngày.
- Thống kê riêng cho bốn kỹ năng; độ chính xác chỉ hiển thị cho bài có câu hỏi khách quan.
- Lưu nội dung bài Viết, phần tự đánh giá và bản ghi Nói đã hoàn thành.
- Lượt làm năm đề nhập hiện riêng trong Tiến bộ, mở lại được đáp án, bài Viết và phần Nói đã làm.
- Lượt học mới lưu bản chụp tiêu đề, câu hỏi, đáp án và giải thích của đúng phiên bản học liệu đã làm; sổ lỗi và lịch sử ưu tiên bản chụp này thay vì nội dung hiện tại.

### 4.8 Sao lưu và khôi phục

- Xuất toàn bộ state học tập, gồm lượt làm đề nhập, ra JSON.
- Nhập JSON có kiểm tra schema bằng Zod, giới hạn 10 MB, kiểm tra điểm bất khả thi và ID lượt học trùng.
- Trước khi nhập hoặc tải từ cloud, hệ thống tự tải bản thiết bị hiện tại làm bản dự phòng.
- Khi localStorage hỏng, ứng dụng không ghi đè bản gốc và báo lỗi để người dùng xử lý.
- Audio không nằm trong JSON; từng bản ghi phải tải riêng.
- Auth và các lệnh đồng bộ cloud tự dừng sau 20 giây nếu mạng hoặc dịch vụ không phản hồi.
- Nếu cloud đã nhận dữ liệu nhưng trình duyệt không lưu được revision mới, ứng dụng tự tải backup và cảnh báo nguy cơ xung đột ở lần lưu sau.

## 5. UX UI và nhận diện hiện tại

- Tone chính là hồng pastel sáng với nền blush, điểm nhấn rose, chữ charcoal và lavender-gray; bốn kỹ năng vẫn có màu phụ riêng để dễ nhận biết.
- Font Be Vietnam Pro hỗ trợ tiếng Việt và được tải qua `next/font/google` khi build.
- Bố cục desktop có sidebar cố định; mobile dùng menu đóng mở, hỗ trợ Escape và giữ focus trong menu.
- Có skip link, focus state, nhãn form, trạng thái lỗi, loading, empty state và trang 404.
- Con trỏ tùy biến dùng chấm và vòng hồng, chỉ bật với thiết bị chuột chính xác. Nó tự tắt trong ô nhập liệu, trong phòng thi mô phỏng, trên thiết bị cảm ứng và khi người dùng bật reduced motion.
- **Menu** có tám mục chính cộng “Kho đề luyện” (`/papers`, năm đề nhập); thanh bên vừa trọn từ 700 px chiều cao trở lên (thẻ “Gùa cứ đi theo nhịp…” thu gọn dưới 1070 px và ẩn dưới 920 px), có ca kiểm ở sáu chiều cao.
- **Ưu tiên máy tính** (CLAUDE.md): Gùa luyện đề trên máy tính, nên giao diện được thiết kế, đo và kiểm thử ở 1440×900 và 1280×720; điện thoại chỉ cần không vỡ bố cục.
- **Phòng thi mô phỏng là một khung cố định** (`paper-exam.tsx`, phần CSS `.exam-*`): thanh trên, vùng làm bài, thanh dưới. Đọc và Viết có hai ô cuộn riêng; Nghe và Nói nằm trong cột giữa rộng tối đa 860 px; bảng câu hỏi, các tab Task, các chặng Part và nút đi tiếp ở thanh dưới; ô Nháp là ngăn kéo trên thanh dưới (`ScratchDock` trong `scratch-pad.tsx`) đẩy việc lên thay vì che. Dưới 900 px phòng thi trở lại cuộn thường. Bố cục theo cách phần mềm thi trên máy thường làm, không phải phần mềm VSTEP chính thức. Bố cục được giữ bằng `tests/e2e/exam-layout.spec.ts`.
- Animation tuân theo `prefers-reduced-motion`.
- Microcopy được viết theo hướng nhẹ nhàng, không dùng bảng xếp hạng, popup gây áp lực hoặc thành tích ảo.
- Có web app manifest, màu theme, metadata và service worker. Trang cố định cùng bài trong kế hoạch hôm nay được lưu cho lúc mất mạng; audio của đề nhập không được tải sẵn.

## 6. Kiến trúc kỹ thuật

### 6.1 Tech stack

| Thành phần      | Công nghệ                                          | Vai trò                                                  |
| --------------- | -------------------------------------------------- | -------------------------------------------------------- |
| Web framework   | Next.js 16.4.6 App Router                          | Routing, metadata, SSG, API chấm bài và production build |
| UI runtime      | React 19.2.8, TypeScript                           | Component và trạng thái giao diện                        |
| Styling         | Tailwind CSS 4, CSS variables và component classes | Theme, responsive, micro-interactions và in ấn           |
| Icon            | Lucide React                                       | Hệ icon nhất quán                                        |
| Validation      | Zod Mini 4.6.7                                     | Kiểm tra profile, state, backup, điểm AI và payload cloud |
| AI Grading      | `@google/genai` (Gemini, server-only)              | Chấm ước lượng Viết và Nói khi có khóa và mã ≥ 12 ký tự  |
| Cloud           | Supabase JS 2.116                                  | Auth và snapshot đồng bộ thủ công                        |
| Browser storage | localStorage, IndexedDB                            | State học tập, bản dự phòng khôi phục và Blob ghi âm     |
| Testing         | Vitest, Playwright, axe-core, PGlite               | Unit, database, E2E, accessibility và production QA      |
| CI              | GitHub Actions, Node.js 24                         | Cài sạch, kiểm tra, build và chạy trình duyệt production |

### 6.2 Luồng dữ liệu

```mermaid
flowchart LR
  UI[Next.js React UI] --> STORE[StudyProvider và external store]
  STORE --> LOCAL[localStorage]
  UI --> AUDIO[IndexedDB cho bản ghi]
  STORE --> VALIDATE[Zod validation]
  VALIDATE --> SYNC[Đồng bộ thủ công]
  SYNC --> AUTH[Supabase Auth]
  SYNC --> RPC[RPC save study snapshot]
  RPC --> DB[(study_snapshots với RLS)]
```

Ứng dụng chỉ mở ba route phía máy chủ cho chức năng chấm AI tùy chọn (`/api/grade/writing`, `/api/grade/speaking`, `/api/grade/status`). Toàn bộ phần học chạy phía client; các route bài học và đề nhập được tạo tĩnh bằng `generateStaticParams`. Cách này phù hợp với phạm vi một người dùng, giảm chi phí vận hành và vẫn cho phép chạy hoàn toàn trên thiết bị khi Supabase hoặc AI không khả dụng.

### 6.3 Mô hình state

State phiên bản 1 gồm hồ sơ, lượt học, lịch ôn từ, lịch ôn lỗi, nháp, tâm trạng theo ngày, phiên thi đang chạy, `paperRuns` của kho đề nhập, `notes` (ghi chú của người học), `customWords` (từ vựng tự gieo từ bài đọc), `grades` (kết quả chấm AI) và thời điểm cập nhật. State, lượt học, phiên thi và lượt làm đề nhập là schema "lỏng": khóa chưa biết được giữ nguyên khi đọc và ghi lại, để một tab chạy bản cũ không xóa được dữ liệu của bản mới. Lượt học và phiên thi mới kèm snapshot học liệu có `version`; dữ liệu cũ tương thích được nâng cấp sang snapshot phiên bản 1 khi đọc hoặc nhập. `paperRuns` là trường tùy chọn để backup cũ vẫn đọc được; mỗi lượt giữ mã đề, version, dấu băm nguồn, đáp án, cờ đánh dấu xem lại và bài tự luận, còn nội dung đề nằm trong JSON tĩnh. `useSyncExternalStore` cung cấp snapshot nhất quán cho React, đồng thời phân biệt rõ lỗi đầy bộ nhớ (`QuotaExceededError`) với lỗi dữ liệu hỏng để không bao giờ xuất nhầm bản cũ hay chặn đồng bộ đám mây oan. Mỗi mutation tăng `updatedAt` và đóng dấu `rev`; ứng dụng đọc lại bản mới hơn trước khi ghi để giảm nguy cơ tab cũ ghi đè, và đưa về những gì một tab bản cũ vừa làm rơi mất (mục 4.6c).

Bản ghi âm được lưu riêng trong IndexedDB vì Blob không phù hợp để nhét vào localStorage hoặc snapshot JSON. Vì vậy, đồng bộ Supabase và file backup chỉ đồng bộ dữ liệu học dạng JSON, không đồng bộ audio.

## 7. Supabase và bảo mật dữ liệu

### 7.1 Trạng thái thực tế

- `.env.local` hiện có Project URL và publishable key; file này được `.gitignore` và không nằm trong Git.
- Migration `supabase/migrations/001_personal_study.sql` đã chạy thành công trên dự án Supabase thật.
- `allowed_learners` và `study_snapshots` đã được tạo và bật Row Level Security.
- Đăng ký công khai đã tắt; một tài khoản Auth đã được tạo, xác nhận email và thêm UUID vào `allowed_learners`.
- Đã kiểm thử thực tế tạo snapshot revision 1, cập nhật revision 2, đọc lại và từ chối revision cũ. Dữ liệu QA trong transaction đã rollback.
- Đã đăng nhập từ giao diện local, lưu snapshot revision 1 và tải lại snapshot về thiết bị thành công.
- Preflight production cho migration gia cố xác nhận 1/1 snapshot hiện có đúng contract và snapshot lớn nhất là 350 byte.
- Migration `supabase/migrations/002_harden_snapshots.sql` đã chạy trong transaction trên production ngày 13/09/2026. Hậu kiểm trả `migration_applied=true`, `direct_update_allowed=false`, `write_policies=0`, `rpc_security_definer=true` và giữ nguyên một snapshot.
- Chưa nghiệm thu đồng bộ trên thiết bị hoặc trình duyệt thứ hai.

### 7.2 Cơ chế bảo vệ

- Client chỉ dùng publishable key. Không được đưa service role key vào `NEXT_PUBLIC_*` hoặc repository.
- RLS chỉ cho tài khoản đã đăng nhập và có tên trong `allowed_learners` đọc snapshot của chính mình. Sau khi migration 002 được áp dụng, client không còn quyền `insert`, `update` hoặc `delete` trực tiếp.
- RPC `save_study_snapshot` kiểm tra quyền trong `allowed_learners`, kiểm tra revision và dùng advisory lock trong transaction để tránh một phiên cũ ghi đè bản mới.
- Payload bị giới hạn 10 MB và phải là object state version 1 với đúng kiểu dữ liệu ở các trường cấp cao.
- Website không có analytics, quảng cáo hoặc luồng tự gửi gì sang dịch vụ AI. Từ Đợt 2 của [PLAN-CHAM-AI.md](PLAN-CHAM-AI.md) có một ngoại lệ do người dùng chủ động: khi Gùa bấm “Chấm bằng AI” ở một bài Viết, **đề bài và bài viết đó** đi tới máy chủ của Mây rồi tới Google (Gemini, gói trả phí, qua `generateContent`; Google không dùng nội dung gửi lên để cải thiện sản phẩm). Cần đồng ý lần đầu và mã chấm bài; chỉ hiện khi máy chủ có `GEMINI_API_KEY` và `GRADER_PASSCODE`. Bản ghi âm phần Nói của một lượt thi cũng chỉ đi khi Gùa bấm “Chấm phần Nói bằng AI” (Đợt 3), cùng một nhà cung cấp và cùng điều kiện. Khóa chỉ ở biến môi trường của máy chủ; mã chấm bài và sự đồng ý chỉ nằm ở máy Gùa, không vào bản sao lưu hay cloud. File báo lỗi vẫn không chứa bài viết hay kết quả chấm.
- Header production gồm Content Security Policy, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` và `Permissions-Policy` giới hạn camera, micro và vị trí.

## 8. Kiểm thử và bằng chứng chất lượng

Bản sáu đề ngày 07/10/2026: ESLint, TypeScript, 415/415 Vitest, build 107 route và audit production dependency đều đạt. Playwright có 212 ca trên bản production local: 204 Chromium, 4 Firefox, 4 WebKit. Sau khi thêm phòng thi mô phỏng và công cụ luyện đề, lượt Chromium đầy đủ đạt 196/196 (09/10/2026); lượt mới nhất (12/10/2026, có thanh cuộn thật) đạt 200 và bỏ qua 2 ca chấm AI vì máy thử có khóa, CI không có khóa nên chạy đủ 202 (11 ca cloud cần bản build có hai biến Supabase giả như CI đặt); Firefox và WebKit chưa chạy lại cho thay đổi này. Axe kiểm tra 19 màn, gồm kho đề và Review 13/09. Hai lượt CI của nhánh/PR #38 đạt; Vercel phục vụ SHA `ff8faef` và [smoke production](https://github.com/binhphanbp/vstep/actions/runs/37600634404) đạt cho chính deployment đó.

Bảng dưới đây ghi bằng chứng lịch sử cho release `6cdbbfe` ngày 13/09/2026; số liệu của bản làm việc hiện tại ở đầu tài liệu và QUALITY.md:

| Nhóm kiểm tra         | Kết quả            | Phạm vi chính                                                                                      |
| --------------------- | ------------------ | -------------------------------------------------------------------------------------------------- |
| ESLint                | Đạt                | Quy tắc code Next.js và TypeScript                                                                 |
| TypeScript            | Đạt                | Type generation và `tsc --noEmit`                                                                  |
| Vitest                | 57/57 đạt          | Logic học, snapshot học liệu, draft version, planner, lịch ôn, timer, store, speech, đề và SQL/RLS |
| Playwright production | 40/40 đạt          | 36 ca Chromium; 2 Firefox; 2 WebKit; Reading, Listening, cloud resilience, backup và responsive    |
| axe WCAG A/AA         | Đạt trên 16 màn    | Lỗi accessibility có thể tự động phát hiện                                                         |
| Production build      | Đạt                | 86 route tĩnh/SSG được sinh thành công, gồm web app manifest                                       |
| Dependency audit      | 0 lỗ hổng được báo | `npm audit --omit=dev` ngày 13/09/2026                                                             |
| GitHub Actions        | Đạt                | Run `34733331145` cho release `6cdbbfe`; smoke production run `34733348658` cũng đạt               |

GitHub Actions chạy `npm ci`, `npm run check`, cài Chromium, Firefox, WebKit và chạy bộ Playwright trên `next start`, không tái sử dụng dev server. Nếu thất bại, report Playwright được giữ bảy ngày làm artifact.

Các kiểm thử đáng chú ý bao gồm: chẩn đoán Reading theo dạng câu và confidence, transcript Listening sau khi nộp, giữ nguyên kết quả cũ khi học liệu thay đổi, bỏ draft sai phiên bản, chấm đề đang làm theo snapshot đã khóa, timeout đăng nhập cloud, lỗi lưu revision, khôi phục deadline sau reload, lưu hai bài Viết riêng, lưu bản ghi Nói khi chuyển phần, chống mất đáp án giữa hai tab, giữ localStorage hỏng, từ chối micro, backup không hợp lệ, bảo vệ HTTP headers, CSP không dùng eval, web app manifest, 404 thật, custom cursor, mobile 390 px và trang kết quả đề đủ cấu trúc.

Sau khi tắt prefetch ở menu cố định và chuyển schema client sang `zod/mini`, ba phép đo Lighthouse mobile trên production local cho thấy payload ban đầu giảm khoảng 516 xuống 376 KiB, JavaScript giảm 354 xuống 218 KiB và JavaScript chưa dùng giảm 169 xuống 26 KiB. Accessibility và Best Practices đạt 100; điểm Performance dao động 73–84 theo mô phỏng CPU. SEO 60 là chủ đích vì ứng dụng cá nhân đặt `noindex`.

Kiểm thử tự động không thay thế nghiệm thu trên máy thật của Gùa (Chrome hoặc Brave trên laptop), micro thật, loa/tai nghe thật hoặc đánh giá chuyên môn của giáo viên. Safari/iOS ngoài phạm vi.

## 9. Những việc chưa làm và giới hạn hiện tại

| Hạng mục                               | Trạng thái hiện tại                     | Ảnh hưởng                                                                                                                                                                                                                                   |
| -------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hosting HTTPS pilot                    | Đã có                                   | `vstep-turtle.vercel.app`; 9 màn chính, 14 bài luyện, 404 và headers đã kiểm tra                                                                                                                                                            |
| Đăng nhập/sync trên bản host           | Chưa nghiệm thu                         | Form cloud đã bật nhưng chưa dùng tài khoản thật trên URL production                                                                                                                                                                        |
| Nghiệm thu thiết bị thật               | Chưa làm                                | Chưa xác nhận micro, giọng đọc và hành vi khi màn hình tắt trên Chrome/Brave của Gùa; Safari/iOS ngoài phạm vi                                                                                                                                                                    |
| Thẩm định học liệu bởi giáo viên VSTEP | Chưa làm                                | Không thể khẳng định độ khó hoặc khả năng dự báo bậc                                                                                                                                                                                        |
| Ngân hàng đề độc lập                   | Có hai đề Mây và năm đề nhập            | Năm đề nhập có đáp án; nội dung cần thẩm định; dùng học cá nhân                                                                                                                                                                             |
| Bản thu người nói cho Nghe             | Có MP3 ở năm đề nhập                    | Hai đề Mây vẫn dùng speech synthesis của thiết bị                                                                                                                                                                                           |
| Chấm và phản hồi Viết/Nói              | Có, bằng AI (Gemini), điểm là ước lượng | Chấm theo bốn/năm tiêu chí kèm lỗi trích từ bài; chưa có người chấm để so, lần đo đầu không tiêu chí nào qua ngưỡng nên cổng điểm giữ đóng; chi tiết ở [BAN-GIAO-CHO-AGENT.md](BAN-GIAO-CHO-AGENT.md) và [PLAN-CHAM-AI.md](PLAN-CHAM-AI.md) |
| Đồng bộ audio                          | Chưa làm                                | Bản ghi chỉ ở thiết bị và phải tải riêng                                                                                                                                                                                                    |
| Tự động đồng bộ nhiều thiết bị         | Chưa làm                                | Người dùng phải chủ động Lưu/Tải và xử lý revision conflict                                                                                                                                                                                 |
| Hợp nhất chỉnh sửa đồng thời           | Chưa làm                                | Hai nhánh lịch sử không tự merge                                                                                                                                                                                                            |
| Nháp, tô câu và ghi chú với bộ gõ thật | Đã mô phỏng, chưa thử phần mềm thật     | Hai họ bộ gõ đã được mô phỏng và kiểm trong E2E (gõ ghép tại chỗ; Backspace rồi chữ có dấu); chưa chạy Unikey, EVKey hay bộ gõ macOS thật; điện thoại không phải trọng tâm                                                                  |
| PWA/offline đầy đủ                     | Một phần                                | Service worker giữ trang cố định và bài hôm nay; audio đề nhập không tải sẵn                                                                                                                                                                |
| Monitoring và báo lỗi production       | Chưa làm                                | Chưa có dashboard lỗi hoặc cảnh báo vận hành                                                                                                                                                                                                |
| C1 toàn diện                           | Chưa làm                                | Kho nội dung hiện tập trung B1-B2                                                                                                                                                                                                           |
| Đa người dùng, quản trị, thanh toán    | Ngoài phạm vi có chủ đích               | Phù hợp yêu cầu dùng cá nhân hiện tại                                                                                                                                                                                                       |

## 10. Hướng dẫn chạy và vận hành

### 10.1 Chạy local

Yêu cầu Node.js 24 và npm.

```bash
git clone https://github.com/binhphanbp/vstep.git
cd vstep
npm ci
npm run dev
```

Mở `http://127.0.0.1:3000`. Nên dùng nhất quán địa chỉ này; `localhost` và `127.0.0.1` có kho localStorage/IndexedDB khác nhau.

### 10.2 Cấu hình Supabase

1. Sao chép `.env.example` thành `.env.local`.
2. Điền `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Chạy `supabase/migrations/001_personal_study.sql`, sau đó `supabase/migrations/002_harden_snapshots.sql` trong SQL Editor của dự án mới nếu cần dựng lại.
4. Tắt public signup trong Auth.
5. Tạo user email/mật khẩu, sau đó thêm UUID vào `allowed_learners`.
6. Khởi động lại dev server hoặc build lại production.
7. Đăng nhập tại Cài đặt, lưu từ thiết bị gốc lên cloud trước, rồi mới tải xuống thiết bị khác.

Không chép mật khẩu, service role key hoặc nội dung `.env.local` vào issue, tài liệu bàn giao công khai hoặc commit.

### 10.3 Kiểm tra trước khi phát hành

```bash
npm run check
npx playwright install chromium firefox webkit
npm run test:e2e
npm run test:production
npm audit --omit=dev
```

`npm run check` gồm lint, typecheck, Vitest và build. `npm run test:production` build lại rồi chạy Playwright trên `next start` cổng 3100.

### 10.4 Build production

```bash
npm run build
npm start
```

Môi trường host cần hỗ trợ Next.js/Node.js và HTTPS nếu dùng micro ngoài localhost. Hai biến Supabase phải có mặt ở thời điểm build vì chúng có prefix `NEXT_PUBLIC_*`. Build cần mạng để tải Be Vietnam Pro qua `next/font/google`.

## 11. Quy trình sao lưu và phục hồi

### Sao lưu định kỳ

1. Vào Cài đặt và chọn **Xuất bản sao** sau các mốc học quan trọng.
2. Nếu đã đăng nhập Supabase, chọn **Lưu lên đám mây** sau buổi học.
3. Với bài Nói quan trọng, mở lịch sử và tải riêng file audio.
4. Lưu file JSON/audio ở nơi có backup riêng; không chỉ giữ trên cùng một thiết bị.

### Khôi phục thiết bị

1. Nếu có snapshot cloud, đăng nhập và chọn **Tải về thiết bị**. Website tự xuất bản thiết bị hiện tại trước khi thay thế.
2. Nếu dùng JSON, chọn **Nhập bản sao** và kiểm tra đúng tên cùng số lượt học trong hộp xác nhận.
3. Tải lại audio thủ công nếu có lưu file bên ngoài; bản JSON/cloud không chứa audio.
4. Nếu báo revision conflict, xuất bản cục bộ trước, sau đó tải bản cloud mới nhất. Không cố lưu đè bằng cách sửa revision trong DevTools.

## 12. Lộ trình đề xuất sau bàn giao

### P0 Trước khi dùng như một sản phẩm production

1. **Hoàn tất nghiệm thu bản HTTPS.** Vercel pilot, biến môi trường, headers, 404, font và smoke tự động đã kiểm tra. Còn đăng nhập và đồng bộ bằng tài khoản thật, micro và kiểm tra bundle không chứa secret ngoài publishable key.
2. **Nghiệm thu trên thiết bị của Gùa.** Thử Chrome hoặc Brave trên máy tính chính, tai nghe, micro, giọng đọc, reload giữa bài và màn hình tắt. Tiêu chí đạt là hoàn thành một bài Nói, một bài Nghe, một mini exam và tải lại không mất dữ liệu.
3. **Kiểm thử đồng bộ hai thiết bị.** Lưu từ thiết bị A, tải ở B, học thêm ở B, lưu lại và tải về A. Cố tình tạo conflict để xác nhận thông báo và quy trình backup dễ hiểu.
4. **Chốt quy trình backup.** Quy định tần suất xuất JSON và tải audio; thực hiện một lần khôi phục từ đầu trên profile trình duyệt mới.

### P1 Nâng chất lượng học tập

1. Mời giáo viên VSTEP rà rubric, đáp án, độ khó, từ vựng, thời lượng và mức B1/B2. (Chủ dự án đã quyết định ngày 08/10/2026 không nhờ giáo viên; mục này chỉ còn là khuyến nghị chung.)
2. Xây ngân hàng đề độc lập đủ dùng trong nhiều tuần, không tái sử dụng bài đã học trong bài đo tiến bộ.
3. Thu hoặc mua quyền sử dụng audio người nói với tốc độ, giọng và nhiễu phù hợp từng phần thi.
4. Thêm phản hồi Viết/Nói theo rubric. Nếu dùng AI, phải lưu rubric, ví dụ chuẩn, giới hạn độ tin cậy và luôn tách phản hồi gợi ý khỏi điểm chính thức.
5. Thêm bài đánh giá đầu vào và checkpoint định kỳ sau khi có bộ câu hỏi đã được hiệu chuẩn.

### P2 Tăng chiều sâu cá nhân hóa và vận hành

1. Đã triển khai vòng đầu của kế hoạch theo ngày thi, lỗi đến hạn, lỗi tự tin cao, độ chính xác, recency và diversity guard; cần hiệu chỉnh trọng số sau 5–7 ngày dữ liệu thật.
2. Mở rộng từ vựng theo lỗi trong bài và theo chủ đề người học quan tâm.
3. Cân nhắc PWA/offline nếu người học thường mất mạng.
4. Cân nhắc lưu audio có kiểm soát trên Supabase Storage nếu thật sự cần dùng nhiều thiết bị.
5. Bổ sung monitoring lỗi production và quy trình cập nhật dependency định kỳ.

## 13. Cấu trúc mã nguồn cần biết

| Đường dẫn                                                                       | Nội dung                                                                          |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `src/app`                                                                       | Route, metadata, layout, error, global-error và not-found                         |
| `src/components/dashboard.tsx`                                                  | Góc học hôm nay và kế hoạch ngày                                                  |
| `src/components/practice.tsx`                                                   | Thư viện và phiên luyện kỹ năng                                                   |
| `src/components/exam.tsx`                                                       | Luồng mini/full exam và điều phối phần thi                                        |
| `src/app/papers`, `src/components/paper-runner.tsx`                             | Kho đề nhập và luồng làm năm đề                                                   |
| `src/lib/papers.ts`, `public/papers`                                            | Kiểu dữ liệu, JSON đề và 105 file MP3                                             |
| `scripts/import-papers.mjs`                                                     | Nhập lại bộ đề từ dữ liệu nguồn ngoài repository                                  |
| `src/components/audio-tools.tsx`                                                | Speech synthesis, ghi âm, phát và tải audio                                       |
| `src/components/review.tsx`                                                     | Từ vựng và sổ lỗi sai                                                             |
| `src/components/selection-dictionary.tsx`, `src/lib/dictionary.ts`, `public/dict` | Từ điển Anh–Việt 2 tầng bôi đen tại chỗ và gieo thẻ ngữ cảnh                     |
| `src/components/guided-tour.tsx`, `src/lib/tour.ts`                             | Hướng dẫn trực quan Spotlight theo ngữ cảnh và linh vật SVG Rùa nhỏ               |
| `src/components/grade-panel.tsx`, `speaking-grade-panel.tsx`, `src/lib/grading` | Giao diện và pipeline chấm ước lượng Viết/Nói bằng Gemini                         |
| `src/components/notes.tsx`, `note-box.tsx`                                      | Trang Sổ ghi chú và ô ghi chú dưới từng câu                                       |
| `src/components/scratch-pad.tsx`, `marked-text.tsx`                             | Trang nháp (kèm ngăn kéo `ScratchDock` của phòng thi) và nút Tô câu               |
| `src/lib/notes.ts`, `note-anchors.ts`                                           | Giới hạn và thao tác ghi chú; tên "chỗ ghi" của từng câu                          |
| `src/lib/work.ts`, `marks.ts`, `backup-mark.ts`                                 | Nháp và câu tô của từng lượt; tách câu; nhắc sao lưu                              |
| `src/lib/recovery.ts`, `recovery-copy.ts`, `src/components/recovery-keeper.tsx` | Đưa ghi chú, nháp, câu tô về khi một tab bản cũ làm rơi; bản chép trong IndexedDB |
| `src/components/backup-nudge.tsx`, `src/lib/download.ts`                        | Thông báo nhắc sao lưu có nút tải ngay; tải file sao lưu                          |
| `src/components/settings.tsx`                                                   | Hồ sơ, backup, Auth và cloud sync                                                 |
| `src/lib/content.ts`                                                            | Học liệu ngắn và nguồn tham khảo                                                  |
| `src/lib/full-exam-content.ts`                                                  | Ngữ liệu đề đủ cấu trúc                                                           |
| `src/lib/learning.ts`                                                           | Schema, kế hoạch, lịch ôn, chấm điểm và state machine kỳ thi                      |
| `src/lib/study-store.ts`                                                        | Store, localStorage, nhiều tab và phục hồi                                        |
| `src/lib/recordings.ts`                                                         | IndexedDB cho bản ghi                                                             |
| `supabase/migrations/001_personal_study.sql`                                    | Bảng, RLS và RPC snapshot nền tảng                                                |
| `supabase/migrations/002_harden_snapshots.sql`                                  | Contract payload, thu hồi direct DML và RPC khóa revision                         |
| `supabase/rollback/002_harden_snapshots.sql`                                    | Rollback khẩn cấp có chủ đích cho migration 002                                   |
| `tests/unit`                                                                    | Logic và database tests                                                           |
| `tests/e2e`                                                                     | E2E, accessibility, resilience và full exam                                       |
| `.github/workflows/check.yml`                                                   | Pipeline CI                                                                       |

## 14. Các quyết định quan trọng cần giữ

- **Desktop trước.** Gùa luyện đề trên máy tính, nên thiết kế, kiểm thử và sửa lỗi ưu tiên trình duyệt máy tính; điện thoại chỉ cần không vỡ bố cục và không làm gì hơn (quyết định của chủ dự án ngày 08/10/2026).
- Giữ kiến trúc local-first vì sản phẩm dành cho một người, giúp học được ngay cả khi cloud lỗi.
- Giữ cloud sync thủ công và cảnh báo conflict cho đến khi có nhu cầu thật về tự động đồng bộ.
- Không hiển thị điểm dự đoán B1/B2/C1 từ dữ liệu chưa hiệu chuẩn.
- Không đưa audio vào localStorage hoặc JSON; dùng IndexedDB và file tải riêng.
- Không bật public signup; chỉ cấp tài khoản thủ công trong `allowed_learners`.
- Không thêm service role key vào client.
- Không biến chuỗi ngày, badge hoặc thông báo thành cơ chế gây áp lực.
- Khi cập nhật Next.js, phải đọc hướng dẫn nằm trong `node_modules/next/dist/docs/` vì phiên bản dự án có thay đổi API và convention so với các phiên bản cũ.

## 15. Checklist bàn giao quyền truy cập

- [x] Code đã push lên repository GitHub, nhánh `main`.
- [x] Commit bàn giao đã qua GitHub Actions.
- [x] `.env.local` được bỏ qua bởi Git.
- [x] Supabase migration, RLS, Auth và đồng bộ một thiết bị đã kiểm tra.
- [x] Migration gia cố 002 đã áp dụng và hậu kiểm trên production.
- [ ] Người nhận xác nhận có quyền quản trị repository GitHub.
- [ ] Người nhận xác nhận có quyền truy cập dự án Supabase.
- [ ] Người nhận lưu thông tin tài khoản học ở trình quản lý mật khẩu an toàn.
- [x] Tạo bản hosting HTTPS pilot trên Vercel và cấu hình biến môi trường Supabase.
- [ ] Bàn giao quyền truy cập dự án Vercel và chốt tên miền riêng nếu cần.
- [ ] Nghiệm thu trên thiết bị thật của Gùa.
- [ ] Chốt người chịu trách nhiệm nội dung VSTEP và lịch cập nhật học liệu.

## 16. Lịch sử phát triển chính

| Commit    | Nội dung                                                                            |
| --------- | ----------------------------------------------------------------------------------- |
| `96d1a61` | Xây trải nghiệm luyện VSTEP cá nhân, nội dung, thi có giờ, lưu dữ liệu và Supabase  |
| `7e3ab8e` | Thêm custom cursor responsive và accessible                                         |
| `026a290` | Tinh chỉnh bảng màu hồng pastel                                                     |
| `ed9007f` | Cá nhân hóa toàn bộ hành trình cho Gùa và Rùa                                       |
| `13e6683` | Thêm mức tự tin, ưu tiên lỗi sai và Daily Mission v2                                |
| `343a02f` | Đồng bộ báo cáo bàn giao với HTTPS pilot đã xác thực                                |
| `867cb68` | Thêm màn hình phục hồi khi root layout gặp lỗi                                      |
| `4e0ed58` | Chuẩn hóa ngữ nghĩa nút, bộ lọc, timer và cập nhật trạng thái trợ năng              |
| `80e6672` | Thêm phản hồi sâu cho Reading/Listening và hoàn thiện luồng đối chiếu sau khi nộp   |
| `ddf3eb7` | Bổ sung Content Security Policy cho bản production                                  |
| `7b78df6` | Làm mới báo cáo và bằng chứng kiểm định production                                  |
| `df8e6b6` | Gia cố tương thích đa trình duyệt, manifest, CSP và tối ưu bundle                   |
| `f89387d` | Kiểm tra tám bài ưu tiên và tải backup trên cả ba browser engine                    |
| `f43fc23` | Version hóa lịch sử học, gia cố cloud và thêm smoke test sau deployment             |
| `6cdbbfe` | Khép versioning legacy, cấu trúc đề, validation snapshot và smoke đối chiếu SHA     |
| `cf12c02` | Bỏ chu kỳ đoán được khỏi đáp án phần Đọc (F20)                                      |
| `4c3554a` | Đóng F14–F19: đề có câu hỏi riêng, số liệu kỹ năng, hiệu năng, phần Nói không micro |
| `32422fa` | Ma trận dạng câu cho ngân hàng câu hỏi (F13)                                        |

## 17. Tiêu chí hoàn tất giai đoạn hiện tại

Milestone nền tảng và hosting kỹ thuật được xem là hoàn tất vì các route chính hoạt động, state được bảo toàn, hai chế độ thi chạy hết luồng, Supabase thật đã xác nhận, URL HTTPS trả đúng status/headers, test production và CI đều đạt. Giai đoạn production vận hành chỉ được xem là hoàn tất sau khi nghiệm thu đăng nhập/sync, micro, thiết bị thật, thử đồng bộ hai thiết bị và có người chịu trách nhiệm xác nhận chất lượng học liệu.

| Nhóm tiêu chí       | Kết luận hiện tại | Bằng chứng hoặc bước còn thiếu                                               |
| ------------------- | ----------------- | ---------------------------------------------------------------------------- |
| Nền tảng kỹ thuật   | Đạt milestone     | Build, unit, E2E, accessibility, Supabase Auth/RLS và backup đã kiểm tra     |
| Cá nhân hóa         | Đạt vòng v2 đầu   | Có confidence, due review, weakness, recency, exam urgency và lý do chọn bài |
| Hiệu quả học tập    | Chưa kết luận     | Cần 5–7 ngày pilot và checkpoint bằng ngữ liệu chưa từng học                 |
| Chất lượng học liệu | Chưa kiểm định    | Đã version hóa dữ liệu; cần giáo viên VSTEP review nội dung                  |
| Hosting production  | Đạt kỹ thuật      | URL HTTPS, biến môi trường, route/status/header đã kiểm tra                  |
| Production UAT      | Chưa đạt          | Cần login/sync thật, micro, hai thiết bị và quy trình vận hành               |

Người tiếp tục dự án nên dùng `docs/REVIEW-RESPONSE.md` làm quyết định ưu tiên, `docs/QUALITY.md` làm bằng chứng kỹ thuật và báo cáo này làm tài liệu bàn giao phạm vi. Không dùng số câu đã học hoặc chuỗi ngày như bằng chứng người học đã đạt bậc VSTEP.
