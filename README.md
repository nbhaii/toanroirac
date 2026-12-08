# MY AI TUTOR

Website gia sư AI cá nhân, khởi đầu với bộ ôn thi Toán rời rạc và có thể chuyển sang các môn học khác.

## Chức năng
- Giao diện tiếng Việt responsive, chế độ sáng/tối.
- Dashboard, giáo trình, gia sư AI, bài tập, luyện thi, công thức và tiến độ.
- Upload nhiều file PDF, DOCX, PPTX, TXT và ảnh.
- Backend Node.js + Express; dữ liệu và văn bản trích xuất lưu trong SQLite.
- Gia sư AI sử dụng nội dung tài liệu thuộc môn học đang chọn làm ngữ cảnh.
- Xem nội dung văn bản đã trích xuất; thống kê tiêu đề, câu/bài và các dòng có công thức.
- Xuất dữ liệu học tập dạng JSON.

## Chạy local
1. Cài Node.js 20+.
2. Chạy `npm install`.
3. Sao chép `.env.example` thành `.env`.
4. Điền `OPENAI_API_KEY` nếu muốn bật gia sư AI.
5. Chạy `npm start` và mở `http://localhost:3000`.

## Deploy Render
Dùng cấu hình `render.yaml`. Thiết lập `OPENAI_API_KEY`, `APP_PASSWORD`, `OPENAI_MODEL`. Giữ Persistent Disk gắn tại `/opt/render/project/src/data` để không mất SQLite và file tải lên khi deploy lại.

## Nạp bộ 6 tài liệu Toán rời rạc
Sau khi website chạy trên Render:
1. Mở **Tài liệu của tôi**.
2. Chọn môn **Toán rời rạc** trong Cài đặt.
3. Tải cùng lúc 6 PDF: hướng dẫn ôn tập, nội dung ôn tập và bốn chương Logic, Phương pháp đếm, Đồ thị, Quan hệ.
4. Chờ hệ thống xử lý; bấm **Xem nội dung** để kiểm tra văn bản đã trích xuất.
5. Mở Gia sư AI và hỏi theo chương cần học.

Không đưa PDF cá nhân, tệp dữ liệu SQLite hoặc API key lên repository công khai. File tải lên được lưu trên ổ đĩa của máy chủ, không cần commit lên GitHub.

## Giới hạn cần biết
- OCR cho PDF scan và ảnh chưa được cấu hình. Ảnh hiện được lưu nhưng chưa đọc chữ; PDF chỉ trích xuất tốt nếu có lớp văn bản.
- Phân tích tiêu đề/câu hỏi/công thức hiện là nhận diện heuristic từ văn bản trích xuất, chưa phải bộ phân tích ngữ nghĩa hoàn chỉnh.
- Gia sư AI chỉ hoạt động khi đã cấu hình API key hợp lệ trên máy chủ.
- Website hiện không tự chấm chính xác bài tự luận; phần lưu bài làm ghi nhận tiến độ. Hãy dùng Gia sư AI để nhận nhận xét và đối chiếu với hướng dẫn môn học.
