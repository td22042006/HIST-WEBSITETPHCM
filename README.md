# HIST-WEBSITETPHCM — Cổng Thông Tin Du Lịch & OCOP Thành Phố Hồ Chí Minh

Frontend giới thiệu du lịch Thành phố Hồ Chí Minh và các sản phẩm OCOP tiêu biểu, thiết kế theo bố cục hiện đại kết hợp bảng màu bản sắc từ website du lịch Bình Lợi (`#922724`, `#1E5A3E`, `#F0A500`, `#FAFBF9`).

## Cấu trúc thư mục

```text
HIST-WEBSITETPHCM/
├── index.html                 # Trang chủ tổng hợp 5 khu vực chính
├── assets/
│   ├── css/
│   │   ├── tokens.css         # Design tokens (màu Bình Lợi, font, spacing, shadows)
│   │   └── main.css           # Stylesheet chính + responsive breakpoints
│   ├── js/
│   │   ├── data.js            # Mock data OCOP, địa phương TP.HCM, bản đồ & đánh giá
│   │   └── main.js            # Carousel, tìm kiếm, bản đồ tương tác, modal & i18n
│   └── images/                # Tài nguyên hình ảnh địa phương & OCOP
└── README.md
```

## Các khu vực trên Trang chủ (`index.html`)

1. **Header & Hero (Section 0–1):** Giới thiệu tổng quan du lịch TP.HCM, thanh tìm kiếm nhanh địa điểm / OCOP và mosaic 4 hình ảnh đặc trưng.
2. **Sản phẩm OCOP tiêu biểu (Section 2A):** Trưng bày 6 đặc sản OCOP 4–5 sao của TP.HCM dạng vòng tròn, hỗ trợ mở modal xem chi tiết.
3. **Các địa phương du lịch (Section 2B):** Carousel khám phá Quận 1, Cần Giờ, Củ Chi, Quận 4, Bình Chánh, Quận 5.
4. **Giới thiệu Web, OCOP & Bản đồ TP.HCM (Section 3):** Khối thông tin 3 trụ cột bên trái kết hợp chuyển đổi trực tiếp giữa ảnh toàn cảnh thành phố và bản đồ tương tác 5 vùng du lịch bên phải.
5. **Cảm nhận du khách & Footer (Section 4–5):** Trình chiếu đánh giá thực tế và footer nền đỏ mận Bình Lợi.

## Xem trực quan

Mở trực tiếp file `index.html` bằng trình duyệt hoặc chạy Live Server / Python static server:

```bash
python -m http.server 8080
```
