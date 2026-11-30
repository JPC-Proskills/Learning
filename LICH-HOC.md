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
- **Lịch tuần** xem toàn bộ lịch phát hành của tuần đang chọn, theo ngày giờ. Từ PS1.4.14 có 3 nút lọc nhanh **Tất cả lịch**, **Kỹ năng** (gồm ODEN · THT), **Thể chất** thay cho hộp Nhóm lịch theo. Chuyển giữa Danh sách và Lịch tuần ở nút góc phải trên. Chạm một buổi để xem chi tiết, xem tối đa ba buổi kế tiếp và tải lịch vào Calendar. Trong mục Giờ tự học và nhắc lịch cá nhân, có thể tải lịch của cả hai lớp trong tuần đang chọn.
- **Từ PS1.4.13:** học viên xem được cả tuần hiện tại và tuần kế tiếp nếu cả hai đã phát hành, vào bất kỳ ngày nào (giờ Việt Nam). Hub mở mặc định tuần hiện tại; ô **Chọn tuần** có hai lựa chọn **Tuần hiện tại** và **Tuần kế tiếp**. Chỉ một tuần đã phát hành thì mở tuần đó. Tuần đang xem được giữ khi Hub tự tải lịch mới, miễn là tuần đó vẫn còn trong dữ liệu. Mỗi tuần là một bản phát hành gồm đủ Kỹ năng và GDTC. API `/lich-hoc/api/schedule` trả cả hai tuần (tuần hiện tại trước). Quy tắc nằm ở `Weeks.visible` (`lich-hoc/weeks.js`). Bản thử mở thêm các tuần đã nhập để đối chiếu.
- **Từ PS1.4.14 · GDTC theo tháng:** **Lớp của tôi** có hai khối: **Kỹ năng** (gồm ODEN · THT) của tuần đang chọn và **Thể chất** của cả tháng, có nút chọn tháng (mặc định tháng hiện tại theo giờ Việt Nam). Khối Thể chất gọi `GET <SCHEDULE_ORIGIN>/lich-hoc/api/physical-month?month=YYYY-MM` (`credentials: "omit"`), nhận `{ month, published, feeds, demo }`; mỗi feed là một tuần `proskills-student-schedule-v1` chỉ gồm GDTC của tháng, ngày học = `week.start` + `entry.day` (tuần đầu có thể bắt đầu ở tháng trước). Lọc lớp như Lớp của tôi (cả lớp liên kết). Có trạng thái đang tải, chưa phát hành, lớp không có buổi, lỗi kèm Thử lại; lưu bản đã tải của 3 tháng gần nhất ở `ps.lich.gdtc-thang.v1:<đường dẫn>`. Khi API tháng lỗi mà chưa có bản lưu, tạm hiện GDTC của lớp từ lịch tuần. **Tra cứu** tìm trong lịch tuần đang chọn cộng lịch GDTC tháng đang chọn. API lịch tuần giữ nguyên.
- Kiểm thử GDTC tháng: `node lich-hoc/tests/gdtc-month.ui.cjs` (dữ liệu `lich-hoc/tests/gdtc-month-fixture.cjs`: tháng 12/2026, tuần giao tháng 30/11, buổi 24/12 và 30/12 ngoài hai tuần, tháng chưa phát hành, lỗi mạng).
- Kiểm thử: `node --test lich-hoc/tests/two-weeks.test.cjs` (quy tắc và API, tình huống thứ Hai 30/11/2026) và `node lich-hoc/tests/two-weeks.ui.cjs` (giao diện, cần Playwright).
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
