# HIST-WEBSITETPHCM — LECO-LINK: Local Ecosystem Link

Nền tảng cổng thông tin **Du lịch, Sản phẩm OCOP & Tin tức TP.HCM** xây dựng theo kiến trúc **Node.js + Express + EJS + SQLite** (tham khảo kiến trúc & giao diện Admin từ dự án Bình Lợi), tích hợp CMS quản trị trực tiếp nền mờ, hình ảnh, địa phương, bản đồ Leaflet thực tế, tin tức và tài khoản team.

## Cấu trúc thư mục

```text
HIST-WEBSITETPHCM/
├── public/
│   ├── css/                  # tokens.css (Lexend Deca + màu Bình Lợi), main.css
│   ├── js/                   # main.js (Carousel, Leaflet Map, Tin tức, Modal, i18n), admin.js
│   ├── images/               # Hình ảnh mặc định (hero, destinations)
│   └── uploads/media/        # Ảnh upload từ trang Admin
├── src/
│   ├── config/env.js         # Cấu hình PORT, SESSION_SECRET, tài khoản Admin mặc định
│   ├── core/database.js      # SQLite (node:sqlite built-in) + auto-seed dữ liệu ban đầu
│   ├── middleware/           # auth.js (session guard), upload.js (multer)
│   ├── controllers/          # HomeController, AuthController, AdminController
│   ├── routes/index.js       # Public & Admin routes
│   ├── views/                # EJS layouts, partials, home & admin pages
│   └── server.js             # Entry point Express server
├── .env.example
├── package.json
└── README.md
```

## Cài đặt & Chạy Local

1. Cài đặt thư viện:
   ```bash
   npm install
   ```
2. (Tùy chọn) Tạo file `.env` từ `.env.example` để tùy biến `PORT`, `SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
3. Khởi chạy server:
   ```bash
   npm start
   ```
4. Truy cập:
   - Trang chủ: `http://localhost:3000`
   - Trang Quản trị (Admin CMS): `http://localhost:3000/admin`
   - Tài khoản mặc định (khi khởi tạo DB lần đầu): xem `.env.example` (`admin@lecolink.vn` / `Admin@2026`). Vào mục **Tài khoản Team** trong Admin để tạo thêm tài khoản cho Designer / Content Editor.

## Lưu ý Deploy

Vì đây là ứng dụng **Node.js + Express + SQLite** có upload file và CMS động, cần deploy lên nền tảng hỗ trợ Node server (Render, Railway, Azure VM, VPS...) thay vì GitHub Pages tĩnh.
