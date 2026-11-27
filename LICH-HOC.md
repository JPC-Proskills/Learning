# Lịch học trong Proskills PS1.4.2

## Thử trên máy

Chạy lệnh sau ở thư mục PS1.4.2 với Node.js 22 trở lên.

```sh
node lich-hoc/server/start.cjs --demo
```

Mở [Lịch học Proskills](http://127.0.0.1:4182/?lich=trang). Dùng hồ sơ thử với lớp tiếng Nhật **E696** và lớp Kiến thức nghề **KTN 85A** để xem lịch ghép từ cả hai lớp. Bấm **Giáo viên** và đăng nhập bằng mật khẩu thử **`proskills-thu`**. Chọn một trong ba tuần nguồn, sửa một buổi, bấm **Phát hành** và xác nhận. Mở lại trang học viên để xem thay đổi ngay. Trang đang mở kiểm tra cập nhật mỗi 15 giây và khi quay lại tab.

Chế độ thử mở trên máy đang chạy. Cả hai chế độ có lịch ba tuần lấy từ các sheet **T02, T03, T04 tháng 11/2026** trong tệp **1. LỊCH KỸ NĂNG 2026 (2).xlsx** (09–13/11, 16–20/11 và 23–27/11). Chế độ học viên mở mặc định tuần 23/11 trong bộ dữ liệu này. Bộ lọc tuần của demo cho phép xem hai tuần trước. Khởi động lại máy chủ thử đưa lịch phát hành về dữ liệu ban đầu. Bản nháp Giáo vụ lưu trong trình duyệt.

Danh mục lấy từ **5. PHIẾU QUẢN LÝ HỌC TẬP.xlsx**. Dịch vụ dùng 2 tiết cho mỗi chuyên đề theo xác nhận của thầy. Hai khóa KTN Cơ khí và Thực phẩm giữ 1 tiết cho mục GDTC video bổ trợ theo ô D21. Các ô nghỉ lễ không tạo buổi học. Địa điểm tham chiếu đến lịch GDTC được giữ nguyên như bảng tính.

## Luồng sử dụng

- **Lớp của tôi** tự lấy lớp trong hồ sơ Proskills. Hồ sơ cũ vẫn dùng lớp đã lưu làm lớp tiếng Nhật. Có thể thêm lớp Kiến thức nghề trong Sổ tay → Thông tin của bạn. Hệ thống khớp mã không phân biệt hoa thường, dấu cách hay dấu gạch. Khi chỉ nhập phần số, hệ thống tự chọn nếu mã đó xác định được đúng một lớp.
- **Tra cứu** nhận một hoặc nhiều lớp, phân cách bằng dấu phẩy. Có thể lọc thêm theo chuyên đề, giáo viên, cơ sở, đối tượng và tiết với chế độ đáp ứng tất cả hoặc một trong các điều kiện.
- **Lịch tuần** xem toàn bộ lịch phát hành, có nhóm theo ngày giờ, lớp, giáo viên, cơ sở và đối tượng. Chuyển giữa Danh sách và Lịch tuần ngay cạnh hộp nhóm lịch. Chạm một buổi để xem chi tiết, xem tối đa ba buổi kế tiếp và tải lịch vào Calendar. Trong mục Giờ tự học và nhắc lịch cá nhân, có thể tải lịch của cả hai lớp trong tuần đang chọn.
- Nếu lịch tuần kế tiếp đã phát hành, Hub mở mặc định tuần đó. Từ thứ Sáu tới hết thứ Bảy theo giờ Việt Nam, học viên có thể chọn xem lại tuần hiện tại nếu tuần này cũng đã phát hành. Từ Chủ nhật, chỉ hiện tuần kế tiếp khi đã có lịch. Nếu Giáo vụ chưa phát hành tuần kế tiếp, tuần hiện tại vẫn hiện đến hết Chủ nhật. Quy tắc này áp dụng khi vận hành. Bản thử mở thêm các tuần đã nhập để đối chiếu.
- Giáo vụ dùng công cụ xếp lịch V1.1.7 trong mục **Giáo viên**. Bản nháp, chương trình, danh mục, sao lưu và khôi phục giữ cùng định dạng. Khi đổi máy hoặc tên miền, dùng **Xuất & sao lưu** để chuyển bản nháp bằng bản sao lưu toàn bộ.
- Giờ tự học và lịch tự đặt của học viên vẫn nằm trên tab Lịch học. Phần lập lịch, quy tắc phát hành và giao diện lịch đã phát hành nằm trong `lich-hoc/`.

## Đưa vào sử dụng

1. Chạy `node lich-hoc/server/start.cjs` trên một máy chủ Node.js 22 trở lên sau HTTPS. Đặt `PS_PUBLIC_ORIGIN` thành địa chỉ HTTPS của máy chủ lịch, `PS_SCHEDULE_PASSWORD` thành mật khẩu Giáo vụ (ít nhất 16 ký tự), `PS_DATA_DIR` thành thư mục lưu bền vững nằm ngoài mã nguồn. Có thể đặt `PS_PORT` (mặc định 4182) và `PS_HOST` (mặc định 127.0.0.1). Cấu hình dịch vụ tự khởi động và sao lưu thư mục dữ liệu. Giữ một tiến trình ghi vào mỗi thư mục dữ liệu.
2. Có thể chạy Hub và Lịch học cùng một địa chỉ. Nếu Hub đang trên GitHub Pages, giữ địa chỉ Hub hiện tại, cập nhật phần giao diện Hub lên PS1.4.2. Khi đưa tệp tĩnh lên GitHub Pages, để toàn bộ `lich-hoc/server/` ở máy chủ lịch riêng vì thư mục này chứa lịch nội bộ của bản thử. Điền địa chỉ HTTPS của máy chủ lịch vào `SCHEDULE_ORIGIN` trong `config.js`. Đặt `PS_SCHEDULE_HUB_URL` trên máy chủ lịch thành địa chỉ Hub hiện dùng. Giáo vụ đăng nhập trên máy chủ lịch, còn trang Hub chỉ đọc lịch đã phát hành. Sau bước cài đặt ban đầu, mỗi lần đổi lịch Giáo vụ thao tác trong giao diện.
3. Khôi phục bản sao lưu V1.1.7 nếu đã có lịch thật, rà lại tuần và mã lớp, rồi phát hành. Với Hub công khai, lịch đã phát hành cũng công khai. Hệ thống không gửi hồ sơ học viên, bản nháp hoặc tệp sao lưu lên máy chủ khi học viên xem lịch.
4. Kiểm tra từ thiết bị học viên bằng lớp có lịch: tự hiện đúng lớp, tra lớp khác, mở Lịch tuần và xác nhận một lần cập nhật mới. Dùng giờ Việt Nam để kiểm tra chuyển tuần.

## Kiểm tra kỹ thuật

```sh
node --test lich-hoc/tests/schedule.test.cjs
```

Máy chủ lưu từng tuần đã phát hành và kiểm tra phiên đăng nhập trước khi nhận thay đổi. Khi phát hành lại, bản mới thay lịch của đúng tuần đó. Phần tra cứu trên Hub chỉ dùng danh mục và lịch đã phát hành, có thể xem lại bản tải gần nhất khi mất kết nối.
