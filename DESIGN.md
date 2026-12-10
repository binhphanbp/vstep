# Mây VSTEP — Design System (`Soft Pastel-Rose`)

Bộ quy chuẩn gọn giúp giao diện của Mây giữ trọn nét **bo cong, ấm áp, dễ thương, gần gũi cho Gùa** nhưng vẫn nhất quán, gọn gàng và đạt chuẩn **WCAG 2.2 AA**.

## 1. Bộ mặt & Màu sắc (`:root` trong `src/app/globals.css`)

- **Phong cách:** Soft Pastel-Rose (sáng, ấm, bo mềm, tách lớp bằng viền hồng phấn + bóng rất dịu). Không dùng dark mode.
- **Nền trang (`--bg`):** `#fff6fa`
- **Bề mặt thẻ (`--surface`):** `#ffffff`
- **Bề mặt nhấn nhẹ (`--surface-tint`):** `#fcf6f9`
- **Nền rê chuột (`--surface-hover`):** `#fdf0f6` (phân biệt rõ với nền trang `#fff6fa`)
- **Màu nhấn thương hiệu (`--rose`):** `#c24178` · Hover (`--rose-hover`): `#9f2f63` · Chữ nhấn đậm (`--rose-dark`): `#8e2c59`
- **Nhấn dịu cho chip / tab đang chọn (`--rose-soft`):** `#fae4ee` · Viền (`--rose-border`): `#d994b5`
- **Chữ chính (`--ink`):** `#3f3a42` · Chữ phụ (`--muted`): `#6f656e` (≥ 5.2:1 trên nền trắng & kem)
- **Viền thường (`--line`):** `#f1dfe8` · Viền rõ (`--line-strong`): `#e2cbd7`
- **Thông báo (`.notice`):** nền oải hương phấn `#f8f2fa`, viền `#e6d8ee`, chữ `#544564` (hài hoà với tông hồng kem)

## 2. Chữ, Bo góc & Độ nổi

- **Font duy nhất:** `Be Vietnam Pro` (`400`, `500`, `600`, `700`, `800`).
- **Sàn cỡ chữ:** nhãn tương tác & chữ nội dung ≥ `12px` (chỉ nhãn trang trí trong hình minh hoạ mới nhỏ hơn); `h1, h2` dùng `text-wrap: balance`, đoạn văn dùng `text-wrap: pretty`.
- **Thang bo góc:** `--radius-sm: 8px` (ô nhỏ), `--radius-md: 12px` (nút, input, thẻ con), `--radius-lg: 16px` (panel, thẻ chính), `--radius-pill: 999px` (pill, badge, chip chủ đề).
- **Thang bóng mềm:**
  - Card thường: `--shadow-card` (`0 2px 10px rgba(96, 48, 72, 0.04)`)
  - Card / nút khi rê: `--shadow-hover` (`0 8px 22px rgba(130, 52, 92, 0.09)`) — nâng nhẹ bằng bóng & viền hồng, không dịch chuyển `translateY` gây cắt mép trong khung cuộn.
  - Ngăn kéo mobile, modal, popover: `--shadow-modal` (`0 16px 40px rgba(72, 24, 48, 0.18)`).

## 3. Control & Tương tác

- **Không dùng control gốc thô của trình duyệt:** toàn bộ `checkbox`, `radio`, `select`, `input[type="range"]` dùng `appearance: none` theo tông hồng pastel bo tròn.
- **Vùng chạm tối thiểu:** ≥ `32px` chiều cao cho link hành động, nút phụ, thanh kéo, pill topbar trên mobile.
- **Thứ bậc nút (tín hiệu):** tối đa **1 nút `.button.primary` hồng đặc** cạnh nhau trong một ngữ cảnh hành động; nút phụ dùng `.button.secondary` hoặc `.button.ghost`.
- **Khả năng tiếp cận:** giữ vòng `:focus-visible` rõ nét (`3px solid #d06b99`), tương phản chữ & placeholder ≥ `4.5:1`, không có cuộn ngang ở mọi khổ từ `375px` đến `1920px`.
