# AnLearn — Starter project

Bản khởi tạo React + TypeScript + Vite theo giao diện Pastel Ocean / Sakura, có điều hướng, tra cứu từ vựng, đọc từ bằng speech synthesis và form đăng ký/đăng nhập Supabase.

## 1. Chạy website

```bash
npm install
cp .env.example .env
# Điền VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY nếu đã tạo Supabase
npm run dev
```

Mở URL Vite hiển thị trong terminal. Nếu chưa cấu hình Supabase, giao diện vẫn chạy ở chế độ xem trước; đăng nhập sẽ không hoạt động.

## 2. Nhập từ vựng từ PDF đã gửi

Hai PDF nguồn được đặt trong `data/source/`. Python cần cài `pdfplumber`:

```bash
python -m pip install pdfplumber
python scripts/import_vocab.py
```

Script xuất `public/vocabulary.json` và `data/import_audit.json`. File audit ghi số dòng đọc được, số dòng duy nhất và các trường hợp cùng từ/cấp độ có nghĩa khác nhau để kiểm tra. Dữ liệu gốc trong PDF không bị sửa.

## 3. Supabase

1. Tạo project Supabase.
2. Mở SQL Editor, chạy toàn bộ `supabase/schema.sql`.
3. Copy Project URL và anon key vào `.env`.
4. Bật Email provider trong Authentication.

**Lưu ý bảo mật:** schema là nền tảng ban đầu, cần rà soát và bổ sung quy trình tạo nhóm/mời thành viên bằng RPC có kiểm tra quyền trước khi dùng thực tế. Không đưa `service_role` key vào frontend.

## Trạng thái triển khai

- Có: giao diện responsive cơ bản, điều hướng, tìm kiếm/lọc từ vựng, phát âm qua trình duyệt, form Supabase Auth, SQL nền tảng RLS.
- Chưa có: nhập PDF đã chạy thành công, quản lý mời thành viên, flashcard/SRS hoàn chỉnh, dữ liệu Nhật, bài tập, ghi âm, chat realtime, WebRTC, thi thử, báo cáo/streak.
- Không hiển thị dữ liệu giả như thành tích đã đạt; số liệu dashboard hiện là trạng thái ban đầu bằng 0.
