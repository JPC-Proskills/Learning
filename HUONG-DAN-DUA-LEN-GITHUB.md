# Đưa Proskills Hub PS1.4.11 lên GitHub

Bản này là **đầy đủ ứng dụng học viên**, không phải chỉ các file vá. Teacher Hub phiên bản 22 đã phát hành riêng trên Sites. Chi tiết thay đổi và các giới hạn kiểm tra nằm trong `BAN-GIAO-PROSKILLS.md`.

1. Tải `PS1.4.11.zip` và giải nén vào:
   `G:\My Drive\Work\ChatGPT-Workspace\Khóa Proskills Hub`
   Kết quả phải có `PS1.4.11\index.html`, `PS1.4.11\config.js`, `PS1.4.11\oden\index.html` và file bàn giao.
2. Mở kho **https://github.com/JPC-Proskills/Learning**, chọn nhánh `main`. Sao lưu hoặc kiểm tra các thay đổi khác nếu kho đã có cập nhật sau PS1.4.10. Không đưa đè một bản mới hơn khi chưa đối chiếu.
3. Nếu dùng GitHub trên web, chọn **Add file → Upload files**. Kéo toàn bộ **nội dung bên trong** thư mục `PS1.4.11` vào gốc kho. Không kéo nguyên thư mục PS1.4.11 thành một thư mục con trong kho; đường dẫn đang dùng phải tiếp tục là `/Learning/oden/`, không phải `/Learning/PS1.4.11/oden/`.
4. Nếu GitHub báo giới hạn số file tải cùng lúc, chia nội dung thành các đợt, giữ nguyên cấu trúc thư mục; ưu tiên dùng GitHub Desktop/Git nếu đã có trên máy. Với GitHub Desktop, chép nội dung vào checkout hiện tại, xem diff rồi commit và push lên `main`. Không thay thế thư mục `.git` của checkout.
5. Các thay đổi chức năng ở `config.js`, `sw.js`, `index.html`, `hub/hub.js`, `hub/search.js`, `oden/index.html`, `oden/oden.css`, `oden/oden.js`, `CHANGELOG.md`; có hai file tài liệu bàn giao. Không có file cũ cần xóa riêng cho bản này.
6. Dùng nội dung commit ví dụ: `PS1.4.11: bài thu hoạch ODEN và một lần nộp mỗi buổi`. Chờ tác vụ GitHub Pages của kho chạy xong.
7. Mở **https://jpc-proskills.github.io/Learning/**, tải lại để nhận cập nhật PWA. Nếu ứng dụng vẫn giữ bản cũ, đóng/mở lại sau khi tải lại. **Không xóa dữ liệu trang hoặc bài làm trên thiết bị chỉ để đổi phiên bản.**
8. Kiểm tra mục **Viết bài thu hoạch**, bộ đếm chỉ ghi “N từ”, và nút **Viết bài cho buổi khác** sau khi nộp.
9. Dùng MSHV thử riêng để kiểm tra một bài hợp lệ, xác nhận có biên nhận và xuất hiện đúng ngày tại **https://proskills.esuhai-group-7126.chatgpt.site/teacher/#oden**. Mỗi ngày chỉ được nộp một bài. Muốn kiểm tra buổi khác, đổi ngày; không tạo nhiều MSHV giả lẫn danh sách thật.
10. Đăng nhập tài khoản giáo viên có quyền ODEN, mở bài, nhận chấm, thử highlight/ghi chú và lưu. Tài khoản giáo viên khác đọc được bản đã lưu; hai người không lưu đè khi có xung đột. Giáo vụ kiểm tra nhập Excel vào đúng ngày trước khi lưu.

Giữ nguyên `SCHEDULE_ORIGIN` và endpoint đang có trong bản này. ZIP không chứa file Excel mẫu hoặc dữ liệu bài nộp thật.
