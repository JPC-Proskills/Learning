# Bàn giao Proskills Hub PS1.4.2 và PS1.4.3

Cập nhật 27/11/2026. Mã đang chạy của Hub học viên là **PS1.4.3**, commit `dc426e2`. Kho GitHub và địa chỉ công khai vẫn mang tên PS1.4.2 để giữ các liên kết đã gửi. Thư mục chứa tệp này là bản làm việc mới nhất. Bản PS1.4.2 đối chiếu nằm ở `G:\My Drive\Work\ChatGPT-Workspace\Khóa Proskills Hub\PS1.4.2`.

## Địa chỉ và cách kiểm tra

- [Proskills Hub học viên trên web](https://jpc-proskills.github.io/PS1.4.2_Lichhoc/) · [Kho GitHub](https://github.com/JPC-Proskills/PS1.4.2_Lichhoc).
- [Teacher Hub trên web](https://proskills-phat-hanh-lich-hoc.esuhai-group-7126.chatgpt.site/) · [Hộp bài nộp](https://proskills-phat-hanh-lich-hoc.esuhai-group-7126.chatgpt.site/teacher/#grading) · [Trang Giáo vụ](https://proskills-phat-hanh-lich-hoc.esuhai-group-7126.chatgpt.site/lich-hoc/giao-vien/).
- Trên Hub học viên, chọn **Khóa học → Gửi hồ sơ cho thầy cô → Gửi**. Hồ sơ chuyển thẳng vào Teacher Hub. Sau khi máy chủ nhận, học viên thấy mã xác nhận. Nếu gửi lỗi, bấm **Thử lại** để gửi lại cùng hồ sơ, hoặc tải JSON. Bài thử đã xác minh từ nút trên GitHub Pages là **[DEMO] Gửi từ nút Proskills Hub**, mã học viên `DEMO-NUT-GUI-WEB`, mã xác nhận `55f50dc1`. Giáo viên đăng nhập Teacher Hub bằng email công ty và mã riêng đã cấp, rồi tìm tên trong Hộp bài nộp.
- Bản thử trên Windows có máy chủ riêng. Mở `G:\My Drive\Work\ChatGPT-Workspace\Proskills Teacher Hub\Mo-Teacher-Hub.cmd`, rồi mở [Teacher Hub cục bộ](http://127.0.0.1:4282/teacher/) hoặc [Hub học viên cục bộ đi kèm](http://127.0.0.1:4282/). Hộp bài và lịch ở bản cục bộ dùng dữ liệu riêng. Hồ sơ có mã `55f50dc1` thuộc bản web.
- [Trang bàn giao dùng khi chuyển phiên](https://chatgpt.com/space/page_2b1300b0ab4081918a7664cbad2face7).

## Phân công và phần cần phối hợp

- **Claude AI** phụ trách Proskills Hub của học viên, gồm giao diện, khóa học, theo dõi tiến độ và xuất minh chứng. Làm trong thư mục `G:\My Drive\Work\ChatGPT-Workspace\Proskills Hub - Web` và đối chiếu đầu nhánh `main` trước khi sửa.
- **ChatGPT** phụ trách Teacher Hub, Hộp bài nộp, chấm bài, quyền giáo viên và API trên ChatGPT Sites. Mã web nằm trong thư mục riêng `G:\My Drive\Work\ChatGPT-Workspace\Proskills Teacher Hub - Site\.sites-checkout`. Bản cục bộ nằm ở `G:\My Drive\Work\ChatGPT-Workspace\Proskills Teacher Hub`. Hai thư mục này nằm ngoài phạm vi chỉnh sửa của Claude trừ khi người quản lý giao rõ.
- Giữ nguyên kết nối gửi bài ở `core/core.js` (`PS.sendReport`, `sendToTeacherHub`) và nút ở `hub/hub.js`. Địa chỉ hiện tại là `POST https://proskills-phat-hanh-lich-hoc.esuhai-group-7126.chatgpt.site/teacher/api/submit`. Hub gửi JSON `kind: proskills-report`, `v: 1`, có `sig`. Phản hồi xác nhận có `id`, `received`, `duplicate`. Dùng cùng dữ liệu khi thử lại để máy chủ nhận biết tệp trùng.
- Giữ nguyên nguồn lịch qua `SCHEDULE_ORIGIN` và đường dẫn `/lich-hoc/api/schedule`. Giữ nguyên URL `/lich-hoc/giao-vien/` đã gửi nhân viên. Nếu cần đổi endpoint, điều kiện truy cập, cấu trúc JSON hoặc thuật toán `sig`, phối hợp với ChatGPT để kiểm thử cả hai Hub trước khi phát hành.
- Không đưa mã đăng nhập giáo viên, mã nộp thử, cơ sở dữ liệu, tệp bài làm thật hoặc bản sao lưu lịch nội bộ vào kho GitHub.
