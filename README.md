# MY AI TUTOR

Website gia sư AI cá nhân, khởi đầu với bộ ôn thi Toán rời rạc.

## Công nghệ
- Frontend: HTML, CSS, JavaScript thuần (responsive, không cần build).
- Backend: Node.js + Express.
- Lưu trữ: SQLite (tài liệu, môn học, lịch sử học và kết quả).
- Tài liệu: PDF, DOCX, PPTX, TXT (trích xuất văn bản); ảnh được lưu nhưng OCR chưa được cấu hình.
- AI: OpenAI API qua backend; API key chỉ lưu trong biến môi trường.

## Chạy local
1. Cài Node.js 20+.
2. `npm install`
3. Sao chép `.env.example` thành `.env`, điền `OPENAI_API_KEY` nếu muốn dùng gia sư AI.
4. `npm start`
5. Mở `http://localhost:3000`.

Không có API key, website vẫn dùng được các chức năng quản lý học liệu, ghi chú và luyện tập cơ bản; phần trả lời AI sẽ thông báo cần cấu hình khóa.

## Triển khai
Deploy backend Node.js lên Render (đã có `render.yaml`) hoặc Railway/Fly.io. Gắn persistent disk cho thư mục `data/`, cấu hình `OPENAI_API_KEY`, `OPENAI_MODEL` và đặt `APP_PASSWORD` mạnh để bảo vệ website. Không dùng GitHub Pages cho bản có backend.

## Bộ học liệu ban đầu
Bộ môn Toán rời rạc (IT1.105.3), 4 mảng ôn thi: Logic; Phương pháp đếm & truy hồi; Quan hệ; Đồ thị. Đề tham chiếu trong tài liệu: 4 câu tự luận × 2,5 điểm, 75 phút. Nội dung chi tiết được nạp qua chức năng tải tài liệu để bảo đảm bám đúng bản PDF gốc.

## Bảo mật
- Không đưa API key vào frontend hoặc commit lên Git.
- Upload giới hạn dung lượng và loại file.
- Khi chạy production, bắt buộc đặt `APP_PASSWORD`; máy chủ dùng HTTP Basic Authentication.\n- Tài liệu và lịch sử lưu trong SQLite và `data/uploads/`; cần persistent disk để không mất dữ liệu khi deploy lại.
