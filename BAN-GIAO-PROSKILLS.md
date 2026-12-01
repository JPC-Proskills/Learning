# Cập nhật PS1.4.16 · Dữ liệu Shin cho Chấm Nhật ký rèn luyện (01/12/2026)

- **Học viên (Claude):** chỉ mở rộng `evShin()` trong `routine/proskills.js` (chi tiết CHANGELOG). Hợp đồng **Gửi hồ sơ cho thầy cô** không đổi: `POST /teacher/api/submit`, `kind: proskills-report`, `v: 1`, `sig`.
- **Teacher Hub TH39 (Claude làm theo yêu cầu của thầy Đăng Khoa, cần ChatGPT rà và phát hành trên Sites):** trang mới **Chấm Nhật ký rèn luyện** (`#routine`), API `routine/list`, `routine/report/:id`, `routine/review/:id`, không có migration. Tài liệu: `docs/routine-journal.md` trong mã Teacher Hub.
- Thứ tự phát hành an toàn: Teacher Hub TH39 trước hoặc cùng lúc; PS1.4.16 sau. Hai phía đều tương thích ngược (Teacher Hub TH39 đọc được hồ sơ cũ; Teacher Hub cũ đọc được hồ sơ PS1.4.16).
- Đã kiểm tra: `routine/proskills.js` qua kiểm cú pháp ES5 (eslint, ecmaVersion 5); chạy `evShin()` trong Chromium với dữ liệu demo Shin (14 thẻ, 42 ngày): không lỗi trang, có `shinV: 2`, `cal`, số liệu từng thẻ, `src`/`tm` của ghi chú, không có `mood`. Hồ sơ Shin demo tăng từ khoảng 63 KB lên 78 KB.
- Chưa kiểm tra: gửi thật một hồ sơ có Shin lên `/teacher/api/submit` và mở ở Teacher Hub TH39 (cần làm sau khi Teacher Hub TH39 lên Sites).

# Cập nhật PS1.4.14 · Lịch GDTC theo tháng (30/11/2026)

- **Học viên (Claude):** Lớp của tôi = Kỹ năng tuần đang chọn (gồm ODEN · THT) + Thể chất cả tháng có nút chọn tháng; Tra cứu tìm trong tuần đang chọn + GDTC tháng đang chọn; Lịch tuần bỏ “Nhóm lịch theo”, thay bằng 3 nút lọc Tất cả lịch / Kỹ năng / Thể chất. Chi tiết trong CHANGELOG và LICH-HOC.md.
- **Hợp đồng đang dùng (ChatGPT giữ nguyên):** `GET https://proskills.esuhai-group-7126.chatgpt.site/lich-hoc/api/physical-month?month=YYYY-MM`, gọi với `credentials: "omit"`, CORS `*`. App coi phản hồi hợp lệ khi `month` trùng tháng hỏi, `published` là boolean, `feeds` là mảng feed `proskills-student-schedule-v1` mỗi feed đúng một tuần. Mọi mục trong `feeds` được coi là GDTC; app bỏ mục có ngày ngoài tháng. Đã kiểm với dữ liệu thật tháng 12/2026 (Teacher Hub TH32): đọc đúng tuần 30/11 và lớp liên kết (`TL11 - E695`).
- Lưu ý vận hành: ngày 30/11/2026 tháng 11 trả `published: false`, nên học viên mở app hôm nay thấy “Lịch GDTC tháng này chưa được phát hành.” và bấm › để xem tháng 12. Từ 01/12 app tự mở tháng 12.
- API lịch tuần, đường dẫn, hồ sơ, `sig` và nút Gửi hồ sơ cho thầy cô không đổi; Teacher Hub không cần sửa.

# Bàn giao Proskills Hub PS1.4.12 · Bài thu hoạch ODEN (30/11/2026)

Cập nhật ngày **30/11/2026**, giờ Việt Nam. Phần này ghi việc Claude đã làm phía học viên và các việc **ChatGPT cần xác nhận hoặc làm tiếp ở Teacher Hub**. Phần PS1.4.11 bên dưới vẫn đúng cho những gì không nhắc lại ở đây.

## 1. Trạng thái

- **Proskills Hub học viên PS1.4.12** đã đưa lên nhánh `main` của https://github.com/JPC-Proskills/Learning ngày 30/11/2026, theo đồng ý của thầy Đăng Khoa. Trang học viên: https://jpc-proskills.github.io/Learning/oden/ (GitHub Pages tự cập nhật sau vài phút; học viên nhận bản mới khi mở lại app).
- Điểm xuất phát: PS1.4.11, commit `5d4cd5a`. Commit chức năng: `24a879b`. Commit sau đó chỉ cập nhật tài liệu bàn giao này.
- **Teacher Hub chưa đổi gì trong phiên này.** Vẫn là Sites phiên bản 22, địa chỉ https://proskills.esuhai-group-7126.chatgpt.site/teacher/#oden .
- Cấu trúc dữ liệu gửi lên **không đổi**: `POST /teacher/api/oden/submit`, `kind: proskills-oden-reflection`, `v: 1`. Điểm khác duy nhất: `topic` nay có thể là chuỗi rỗng (xem mục 4, việc 1).

## 2. Thay đổi học viên thấy (yêu cầu 13–16 của thầy)

| Số | Yêu cầu | Đã làm |
| --- | --- | --- |
| 13 | Không cho sửa Họ và tên, MSHV, Lớp tiếng Nhật | Ba ô chỉ đọc, lấy từ hồ sơ (ô xám có ổ khóa). Liên kết **Cài đặt › Thông tin của bạn** mở thẳng mục sửa ở trang chủ (`index.html?set=info`). Quay lại trang bài thì tự lấy thông tin mới. Hồ sơ thiếu MSHV/họ tên/lớp thì báo ngay khi bấm gửi. |
| 14 | Chủ đề và Lớp kỹ năng nghề không bắt buộc | Nhãn “Tên chủ đề (hoặc số buổi học) · không bắt buộc” và “Lớp kỹ năng nghề · không bắt buộc”. Bỏ trống vẫn nộp được. |
| 15 | Danh sách bài đã nộp | Mục **Bài đã nộp** dưới khu nộp bài: ngày học (có thứ), chủ đề, giờ nộp, trạng thái “Teacher Hub đã nhận” hoặc “Chưa có xác nhận”, mã nhận bài, “Đã tải PDF”. Chạm một bài để **xem toàn bộ ngay trong trang** (chọn cách này vì nhanh, xem được khi mất mạng, không để tệp rác), trong đó có nút tải PDF và JSON. Nút Back điện thoại đóng màn xem. |
| 16 | Khuyên tải PDF sau khi nộp | Sau biên nhận hiện lời khuyên và nút **Tải bản PDF về máy**; tải rồi thì ghi giờ đã tải. PDF A4 gồm thông tin học viên, ngày học, chủ đề, giờ nộp, mã nhận bài, thời gian làm bài (thời gian viết và thời gian mở bài), ngày tải về, ba câu hỏi, bài viết, số từ từng câu, số trang. Tên tệp **`ODEN_<yyyy-mm-dd ngày học>_<Ho_Ten_khong_dau>.pdf`** (thầy đã đồng ý; không dùng `dd/mm/yyyy` vì dấu `/` không được phép trong tên tệp). |

Giới hạn cần biết:
- Danh sách Bài đã nộp **chỉ lưu trên thiết bị** (có trong tệp sao lưu của Proskills). Đổi máy hoặc xóa dữ liệu trình duyệt thì không còn; ngày đã nộp nhưng máy không còn nội dung hiện “Đã nộp · Máy này không còn lưu nội dung bài”. Giữ đủ nội dung 30 bài gần nhất.
- Trạng thái chỉ có “đã nhận / chưa xác nhận”. Chưa biết bài **đã chấm** hay chưa vì chưa có API tra trạng thái (mục 4, việc 4).
- PDF tạo ngay trên máy (canvas → ảnh JPEG → PDF), không cần mạng hay thư viện ngoài. Chữ trong PDF là ảnh: đọc, in được, không bôi đen chép chữ được. Khoảng 200 KB mỗi trang.
- Khóa ô chỉ là chặn nhầm lẫn ở app; học viên vẫn sửa được hồ sơ trong Cài đặt. **Chống nộp hộ phải làm ở máy chủ** (mục 4, việc 2).

## 3. Hợp đồng gửi bài mà app học viên đang dựa vào (giữ nguyên)

Yêu cầu gửi đi (ví dụ chủ đề trống):

```json
{
  "kind": "proskills-oden-reflection",
  "v": 1,
  "requestId": "uuid v4, giữ nguyên khi Thử gửi lại",
  "student": { "name": "Nguyễn Văn Ánh", "sid": "HV12345", "cls": "E695", "clsKtn": "" },
  "odenDate": "2026-11-28",
  "topic": "",
  "responses": [ { "question": "…", "answer": "…" }, { "question": "…", "answer": "…" }, { "question": "…", "answer": "…" } ],
  "timing": { "totalSeconds": 2710, "activeSeconds": 1985 }
}
```

App coi là **đã nhận** khi: HTTP 200 hoặc 201, JSON có `id` (chuỗi), `day` trùng `odenDate`, `attempt` là số nguyên ≥ 1. Mã nhận bài học viên thấy = **8 ký tự đầu của `id`**. Giờ nộp hiển thị là giờ app nhận được biên nhận (app chưa đọc trường thời gian nào từ máy chủ).

Mã lỗi app đang xử lý:
- `409` kèm `message` chứa cụm **“đã nộp bài cho buổi”** → app ghi nhớ ngày đó đã nộp, khóa nộp lại. Giữ nguyên cụm chữ này nếu đổi câu báo.
- `409`, `422`, `413` khác → hiện `message` của máy chủ, cho học viên sửa bài và gửi lại (yêu cầu mới).
- Lỗi mạng, hết giờ (20 giây), mã khác → giữ nguyên yêu cầu, nút “Thử gửi lại” gửi lại cùng `requestId`.

## 4. Việc ChatGPT cần làm ở Teacher Hub

**Việc 1 · Bắt buộc, làm ngay: nhận `topic` rỗng.** App đã chạy bản cho phép bỏ trống chủ đề. Nếu máy chủ còn bắt buộc `topic`, học viên bỏ trống sẽ bị `422` và không nộp được cho đến khi tự điền chủ đề.
- Kiểm tra `worker/oden-api.js` (và `teacher-api.mjs` nếu có kiểm tra trùng) xem `topic` rỗng có bị chặn không; nếu có thì bỏ điều kiện bắt buộc, vẫn giữ giới hạn độ dài 300 ký tự.
- Kiểm tra trùng nội dung khi nạp JSON vẫn đúng với `topic` rỗng.
- Giao diện chấm (danh sách, trang chi tiết, Chọn buổi học, xuất dữ liệu): `topic` rỗng hiện “Không ghi chủ đề”, không hiện chuỗi trống hay lỗi.
- Đạt khi: gửi thử payload ở mục 3 nhận `201` kèm `id`, `day`, `attempt`; bài hiện đúng trong buổi 28/11.

**Việc 2 · Nên làm: đối chiếu học viên với danh sách tham dự.** Khi buổi đã có danh sách (Excel giáo vụ), so MSHV của bài với danh sách:
- MSHV không có trong danh sách, hoặc có nhưng họ tên khác hẳn (so không dấu, không phân biệt hoa thường) → gắn nhãn “Không khớp danh sách” cho giáo viên xem. **Vẫn nhận bài**, không trả lỗi cho học viên.
- Lọc được theo nhãn này.

**Việc 3 · Nên làm: tìm theo mã nhận bài.** Hiện 8 ký tự đầu của `id` trong trang chi tiết bài và cho ô tìm kiếm khớp theo mã này, để học viên đọc mã khi hỏi thầy cô.

**Việc 4 · Đề xuất cho bản sau (cần thầy duyệt, làm cùng Claude): API tra trạng thái.** Để mục Bài đã nộp hiện “Đã chấm” và xem được trên máy khác. Gợi ý:
- `POST /teacher/api/oden/status` với `{ sid, requestIds: [...] }` hoặc `{ sid, days: [...] }`, CORS cho `https://jpc-proskills.github.io`.
- Trả `[{ requestId, id, day, received (ISO), state: "received" | "grading" | "graded" }]`. **Không trả điểm, nhận xét hay nội dung bài** khi chưa có cách xác thực học viên (ai biết MSHV cũng gọi được).
- Thống nhất xong thì báo Claude để làm phía app; chưa có API thì app giữ như hiện tại.

## 5. Tệp học viên thay đổi trong PS1.4.12

| Tệp | Nội dung |
| --- | --- |
| `oden/index.html` | Ô chỉ đọc, nhãn không bắt buộc, liên kết Cài đặt, mục Bài đã nộp, màn xem lại, nút PDF, nạp `pdf.js` |
| `oden/oden.js` | Lấy thông tin từ hồ sơ, chủ đề không bắt buộc, lưu lịch sử bài nộp (`history` trong `ps.mod.oden`), chuyển bài nộp ở bản cũ vào danh sách, màn xem lại, tải PDF/JSON |
| `oden/pdf.js` (mới) | Dựng PDF A4 ngay trên máy (`ODENPdf.build`, `fileName`) |
| `oden/oden.css` | Ô khóa, lời khuyên tải PDF, danh sách Bài đã nộp, màn xem lại |
| `hub/hub.js` | `index.html?set=<mã hàng>` mở sẵn một hàng Cài đặt |
| `config.js`, `sw.js`, `index.html` | PS1.4.12, cache `oden/pdf.js`, từ khóa tìm kiếm (bài đã nộp, tải PDF, mã nhận bài) |
| `CHANGELOG.md`, `BAN-GIAO-PROSKILLS.md` | Ghi thay đổi và bàn giao |

Không có tệp cần xóa trên GitHub.

## 6. Đã kiểm tra và còn phải kiểm

Đã kiểm (Chromium, màn 390px, Teacher Hub giả lập bằng biên nhận `201`): ba ô bị khóa theo hồ sơ; nộp khi chủ đề trống (payload `topic: ""`); biên nhận, mã 8 ký tự; danh sách sau khi nộp, sau khi Viết bài cho buổi khác và sau khi tải lại trang; bài nộp từ PS1.4.11 vào danh sách; màn xem lại và nút Back; tải PDF (3 trang, tiếng Việt và tiếng Nhật hiện đúng, tên tệp đúng); liên kết mở Cài đặt › Thông tin của bạn; hồ sơ thiếu MSHV báo khi bấm gửi. Cú pháp ES5 đạt; test tìm lớp 4/4 đạt.

Còn phải kiểm sau khi ChatGPT xong việc 1:
1. Trên https://jpc-proskills.github.io/Learning/oden/ gửi một bài thử **bỏ trống chủ đề** (MSHV thử, ví dụ `DEMO-ODEN-1212`), xác nhận nhận biên nhận và bài hiện ở Teacher Hub với “Không ghi chủ đề”.
2. Tải PDF trên **iPhone (Safari)** và **Android (Chrome)** thật: tệp vào mục Tải về/Tệp, mở được.
3. Xóa bài thử khỏi dữ liệu thật nếu cần.

---

# Bàn giao Proskills Hub PS1.4.11 và module bài thu hoạch ODEN

Cập nhật ngày **30/11/2026**, giờ Việt Nam. Tài liệu này ghi các thay đổi thực hiện trong phiên làm việc cùng thầy Đăng Khoa và trạng thái bàn giao thực tế.

## 1. Trạng thái và nơi đặt bản này

- **Proskills Hub học viên PS1.4.11:** Claude đã đối chiếu gói với PS1.4.10, kiểm tra lại trên trình duyệt (đếm từ, báo thiếu khi bấm gửi, gửi lại sau lỗi mạng giữ cùng requestId, chặn nộp lại cùng ngày, nút buổi khác, tìm kiếm tên cũ) và **đưa lên nhánh `main` của JPC-Proskills/Learning ngày 30/11/2026**. Bổ sung nhỏ khi phát hành: chặn gửi khi một ô bắt buộc chỉ có khoảng trắng; xếp mục PS1.4.11 xuống dưới tiêu đề CHANGELOG.
- Thư mục đích trên máy thầy: `G:\My Drive\Work\ChatGPT-Workspace\Khóa Proskills Hub\PS1.4.11`.
- Gói được tạo trên môi trường cloud; không có quyền truy cập trực tiếp ổ G: của máy thầy. Cần tải ZIP rồi giải nén vào thư mục đích trên.
- Kho học viên cần cập nhật: **JPC-Proskills/Learning**, nhánh `main`; URL: https://github.com/JPC-Proskills/Learning . Trang đang dùng: https://jpc-proskills.github.io/Learning/ . Không dùng kho PS1.4.2_Lichhoc trong hướng dẫn bàn giao cũ để phát hành bản này.
- Điểm xuất phát học viên: PS1.4.10, commit `107495ea8bb4e5f49dcd1ef8eada2ca57b67d44f`.
- Commit thay đổi chức năng học viên PS1.4.11: `937b3fd`. Bản đóng gói bổ sung tài liệu bàn giao này và hướng dẫn tải lên GitHub.
- **Teacher Hub:** đã phát hành thành công **Sites phiên bản 22**, giữ nguyên địa chỉ https://proskills.esuhai-group-7126.chatgpt.site/teacher/#oden . Phiên bản Sites 22 là số phiên bản Teacher Hub, khác với PS1.4.11 của ứng dụng học viên.
- Source Teacher Hub đã đẩy vào kho nguồn Sites: commit chức năng `863144004adfb2eaba8b3ef454fc44041aea9746`; commit cuối `3a4e462403f36a7d0c33be8565e110c11d30896b` bổ sung giữ chính xác vị trí highlight khi văn bản có xuống dòng CRLF.
- Mã Teacher Hub thuộc kho nguồn Sites riêng, **không nằm trong gói PS1.4.11 học viên**. Không đưa mã Worker hoặc cấu hình Sites vào kho Learning.

## 2. Thay đổi phía học viên trong PS1.4.11

1. Đổi tên giao diện từ **Bài cảm nhận** sang **Bài thu hoạch ODEN**, mục mở bài là **Viết bài thu hoạch**. Tìm kiếm vẫn nhận các từ khóa tên cũ “bài cảm nhận”.
2. Bộ đếm chỉ ghi **N từ**, chữ nhỏ, thường, màu xám; bỏ màu trạng thái, biểu tượng và thông báo đạt/chưa đạt trong khi gõ.
3. Nút **Gửi bài cho thầy cô** cho phép bấm để kiểm tra điều kiện. Khi thiếu, mới báo chưa có câu nào hoặc hiện có 1/3 câu đạt 150 từ, đồng thời chỉ rõ câu còn dưới 100 từ.
4. Giữ quy tắc: cả ba câu trả lời tối thiểu 100 từ, ít nhất hai câu bất kỳ đạt 150 từ. Không có giới hạn trên ở 150 từ; giới hạn ký tự kỹ thuật vẫn được giữ.
5. Mỗi MSHV chỉ nộp **một bài cho mỗi ngày ODEN**. Ghi nhớ ngày đã nộp trên thiết bị; máy chủ kiểm tra độc lập để chặn nộp lại từ thiết bị khác.
6. Gửi lại sau lỗi mạng dùng nguyên payload và requestId để nhận lại biên nhận, không tạo bài thứ hai.
7. Sau khi nhận biên nhận, khóa nội dung bài. Nút **Viết bài cho buổi khác** xóa ngày, chủ đề và nội dung các câu để bắt đầu buổi khác; không mở lượt nộp mới cho buổi cũ. Vẫn có nút tải bản sao JSON của bài đã gửi.
8. Cập nhật `APP_VER`, service worker và tham số cache cần thiết sang **PS1.4.11**. Các luồng lịch học và gửi hồ sơ e-learning dùng kết nối hiện hành.

### Các file học viên thay đổi

| File | Nội dung |
| --- | --- |
| `oden/oden.js` | Đếm từ đơn giản; kiểm tra khi gửi; khóa ngày đã nộp; xử lý trùng và bắt đầu buổi khác |
| `oden/oden.css` | Bộ đếm nhỏ màu xám, bỏ biểu tượng và màu đạt điều kiện |
| `oden/index.html` | Tên bài thu hoạch, tên nút buổi khác, tham số phiên bản |
| `config.js` | PS1.4.11, tên mục ODEN, giữ từ khóa tên cũ |
| `hub/search.js` | Gợi ý tìm kiếm theo tên bài thu hoạch |
| `hub/hub.js` | Cập nhật ví dụ tên gọi trong chú thích tìm kiếm |
| `index.html` | Tham số cache bản mới |
| `sw.js` | Phiên bản cache PS1.4.11 |
| `CHANGELOG.md` | Ghi thay đổi của bản PS1.4.11 |
| `BAN-GIAO-PROSKILLS.md` | Bàn giao cập nhật của phiên này; giữ tài liệu cũ dưới phần lịch sử |
| `HUONG-DAN-DUA-LEN-GITHUB.md` | Hướng dẫn thầy tự đưa bản đầy đủ lên kho Learning |

**Không có file cũ cần xóa riêng trên GitHub trong lần cập nhật này.**

## 3. Thay đổi Teacher Hub đã phát hành trên Sites

### Danh sách, buổi học và thống kê

- Đổi tiêu đề thành **Chấm bài thu hoạch ODEN**; đường dẫn vị trí có dấu `/` giữa các cấp.
- Bảng trong từng buổi: **STT | Học viên | Lớp | Bài nộp | Phiếu chấm**. Chủ đề giữ trong trang chi tiết. Danh sách tổng có thêm ngày ODEN để phân biệt các buổi.
- Lọc theo lớp tiếng Nhật, trạng thái và giáo viên; sắp xếp theo nộp sớm nhất, gần nhất hoặc tên học viên.
- Các ô Đã nộp, Lượt nộp, Đã chấm, Chưa chấm, Chưa nộp tính theo lớp đang chọn. Bấm ô để lọc bảng; Lượt nộp hiển thị từng lượt lưu.
- Đã nộp đếm học viên theo buổi; Lượt nộp đếm toàn bộ lượt được lưu. Các lượt cũ trước khi áp dụng quy tắc một lần vẫn được giữ.
- Đã chấm dựa vào bài mới nhất của học viên đã chốt điểm. Chưa chấm gồm bài chưa chốt, kể cả đang lưu nháp. Chưa nộp đối chiếu danh sách được nhập; không suy diễn điểm danh “o” hoặc các ghi chú thành điều kiện loại khỏi danh sách.
- Khi chưa có danh sách tham dự, chưa thể xác định đầy đủ ai chưa nộp; không diễn giải dấu “—” là không còn học viên thiếu bài.
- Nút **Chọn buổi học** mở danh sách tìm theo ngày/tên buổi, sắp mới nhất trước, có **số bài đã chấm/số học viên đã nộp**.
- Nút **Tiến độ chấm** thống kê người tham gia, số bài đã tham gia, đã chốt, nháp gần nhất, đang nhận chấm; bấm số để xem danh sách tương ứng.

### Nhập Excel giáo vụ

- Hỗ trợ tải trực tiếp `.xlsx`, chọn sheet trong file và tìm hàng tiêu đề, không buộc ba cột đầu theo thứ tự cũ.
- File mẫu đã kiểm tra: `2026.07 DS HV THAM GIA ODEN.xlsx`, hàng tiêu đề dòng 2, ngày trong tiêu đề 09/07/2026, **102 học viên hợp lệ**.
- Chỉ lấy **Họ và tên, MSHV, Lớp tiếng Nhật, Điểm danh, Ghi chú**. Giữ mã học viên dạng chuỗi.
- Không lấy Ngày sinh, Địa điểm hoặc Giờ học. Giữ nguyên ý nghĩa các chuỗi điểm danh do giáo vụ nhập; chưa tự quy đổi thành mã có mặt/vắng.
- Bỏ các dòng trống cuối mẫu; báo thiếu dữ liệu bắt buộc hoặc trùng MSHV trước khi lưu.
- Có xem trước danh sách và ngày đích. Nếu ngày trong tiêu đề file khác ngày buổi đang mở, hiện lưu ý; danh sách vẫn chỉ lưu vào buổi người dùng đang chọn.
- Thao tác: **Mở đúng buổi → Nạp/sửa danh sách tham dự → chọn Excel → chọn sheet nếu cần → kiểm tra → Lưu**.
- Điểm danh và Ghi chú hiển thị trong ô thông tin học viên, giữ cấu trúc bảng năm cột. Có thể chỉnh danh sách qua hộp nhập lại/sửa danh sách.
- File mẫu chỉ dùng kiểm tra bộ đọc; **chưa nạp 102 học viên của file mẫu vào dữ liệu thật** và không đưa file chứa dữ liệu học viên vào gói phát hành.

### Tự nhận bài và quản lý buổi

- Bài hợp lệ gửi từ Proskills Hub được máy chủ lưu trực tiếp; JSON là đường nhập bổ sung.
- Máy chủ tự tạo buổi theo ngày nếu ngày đó chưa có. Buổi do người quản lý tạo trước cũng nhận bài vào cùng ngày, không tạo thêm bản buổi trùng.
- Máy chủ chặn bài thứ hai theo MSHV và ngày, gồm gửi đồng thời và nạp JSON khác nội dung. Nạp đúng nội dung đã có được nhận diện là trùng.
- Quyền **oden-manage** được cấu hình riêng, không thay đổi nhóm người được điều phối lịch học:

| Người có quyền quản lý buổi ODEN | Email |
| --- | --- |
| Đăng Khoa | dangkhoa@proskills.ac.vn |
| Long Ngân | longngan@proskills.ac.vn |
| Trúc | trucntt@proskills.ac.vn |
| Thi | tranthi@proskills.ac.vn |

- Người quản lý tạo buổi thủ công, sửa tên/ghi chú/hạn nộp và chuyển bài sai buổi. Chuyển bài giữ nguyên lịch sử chấm; chặn nếu ngày đích đã có bài của cùng học viên hoặc bài đang được người khác nhận chấm.
- Hạn nộp dùng giờ Việt Nam; bài sau hạn vẫn được nhận và được gắn nhãn nộp sau hạn.
- Nhật ký ghi người và thời điểm cập nhật thông tin, danh sách và chuyển bài.
- Giáo viên có quyền ODEN đọc, chấm, nạp Excel/JSON. Quyền sửa cấu trúc buổi và chuyển bài giới hạn cho bốn tài khoản trên.

### Highlight, nhận xét và nhiều giáo viên

- Chọn chữ trong **câu hỏi hoặc câu trả lời** để mở thanh màu nhanh và ô ghi chú ngay dưới các nút màu.
- Hai màu: Vàng – Lưu ý; Xanh – Ý hay. Bấm vùng đã tô hoặc danh sách đoạn đánh dấu để xem/sửa ghi chú.
- Lưu người tạo highlight và người cập nhật ghi chú. Highlight giữ vị trí theo nguyên văn, kể cả dữ liệu có xuống dòng CRLF.
- Chế độ **Tập trung đọc bài** vẫn có công cụ highlight/ghi chú và thanh lưu phiếu.
- Giáo viên bấm **Nhận chấm** để chỉnh phiếu; người khác vẫn đọc được. Có **Tạm dừng chấm** để trả quyền nhận chấm.
- Quyền nhận chấm có thời hạn 45 giây, được gia hạn khi trang hoạt động. Máy chủ chặn lưu khi người khác đang giữ quyền và chặn lưu từ revision cũ.
- Trang bài kiểm tra thay đổi mỗi **3 giây**, danh sách mỗi **5 giây** khi trang hiện. Đây là cập nhật gần thời gian thực bằng polling, không phải đồng biên soạn từng phím.
- Chỉ đồng bộ nội dung **đã bấm Lưu ghi chú/Lưu phiếu/Lưu nháp/Chốt điểm**. Không tự ghi đè bản giáo viên đang soạn khi nhận thấy phiếu mới.
- Mỗi bài có **một phiếu chấm chung**; chưa có nhiều bộ điểm/nhận xét độc lập theo từng giáo viên. Lịch sử ghi người, thời điểm, thao tác và điểm; không phải bản lưu đầy đủ mọi phiên bản nhận xét cũ.

## 4. Kết nối và nguồn mã cần giữ

- `SCHEDULE_ORIGIN`: `https://proskills.esuhai-group-7126.chatgpt.site`.
- API ODEN: `POST /teacher/api/oden/submit`, `kind: proskills-oden-reflection`, `v: 1`. Không đổi tên loại JSON chỉ vì đổi tên giao diện.
- Nguồn lịch: `/lich-hoc/api/schedule`. Hồ sơ e-learning dùng luồng `/teacher/api/submit` hiện có, độc lập với bài thu hoạch ODEN.
- Origin học viên được cho phép: `https://jpc-proskills.github.io`.
- Các file Teacher Hub sửa trong phiên: `teacher-api.mjs`, `worker/oden-api.js`, `teacher/teacher/oden.js`, `oden.css`, `oden-roster.js` mới, `app.js`, `index.html`, `scripts/check-teacher.mjs`, `docs/oden-json.md`.
- Migration mới: `drizzle/0004_oden_collaboration.sql` cùng cập nhật journal; thêm settings buổi, quyền nhận chấm tạm thời và nhật ký quản lý. Các migration trước giữ nguyên; Sites đã áp dụng khi phát hành. Không chạy SQL tạo/sửa bảng trong request.

## 5. Kết quả kiểm tra và giới hạn xác minh

**Đã kiểm tra đạt:**

- Build Worker và `node scripts/check-teacher.mjs`: đăng nhập/quyền, bốn người quản lý, lưu/chốt điểm, highlight câu hỏi, ghi chú, dùng chung phiếu, nhận chấm/hết hạn, xung đột revision, chuyển bài và nhật ký.
- Quy tắc một bài mỗi ngày với các yêu cầu đồng thời; retry cùng request không tạo trùng; giữ đọc các lượt nộp cũ và nhập JSON tương thích.
- Kiểm tra DOM bằng dữ liệu thử: lọc lớp/thống kê, bấm dashboard, chọn buổi, xem trước Excel thật 102 học viên, chọn chữ/tô màu/lưu ghi chú, tập trung đọc, nhận phiếu đã lưu của giáo viên khác; kiểm tra vị trí highlight qua CRLF.
- DOM học viên: bộ đếm “N từ”, thông báo 0/1 câu đạt 150 chỉ sau bấm gửi, nộp đủ điều kiện, khóa ngày đã nộp và xóa nội dung khi bắt đầu buổi khác.
- Cú pháp ES5: `config.js`, `oden/oden.js`, `hub/hub.js`, `hub/search.js`.
- Test tìm kiếm lớp: bốn bài trong `lich-hoc/tests/class-search.test.cjs` đạt.
- Trên web Teacher Hub: công cụ Sites xác nhận phát hành bản 22 thành công. Mã bản 21 đã được so khớp với web trước khi phát hành bản sửa CRLF 22; API CORS trả 204 cho origin học viên.

**Các giới hạn cần biết:**

- Chưa gửi bài thật xuyên suốt từ PS1.4.11 trên GitHub Pages, vì bản học viên chưa được thầy đưa lên. Chưa thử bằng hai tài khoản giáo viên thật trên web hoặc thiết bị iPhone/Android thật trong phiên này; các kiểm tra phối hợp giáo viên dùng tài khoản thử trong môi trường kiểm tra.
- `scripts/check.mjs` của Teacher Hub báo lỗi gộp lớp GDTC ở dòng 218; đã chạy đối chiếu commit gốc `83ae5e6` và nhận đúng lỗi đó. Đây là lỗi có sẵn, chưa sửa trong phạm vi ODEN.
- `lich-hoc/tests/schedule.test.cjs` của Learning không chạy trọn do thiếu fixture `lich-hoc/server/workbook-nov-2026.json` trong checkout. Không báo là toàn bộ kiểm tra lịch đã đạt.
- Bản phát hành học viên và kiểm tra gửi/nhận trên hai web thật là việc còn lại sau khi thầy cập nhật GitHub; không coi việc giải nén hoặc tải JSON là bằng chứng đã nhận bài.

## 6. Hướng dẫn tiếp tục

Đọc `HUONG-DAN-DUA-LEN-GITHUB.md` trong cùng thư mục. Không cần kết nối GitHub cho Codex để dùng gói này; thầy tự đưa lên theo yêu cầu cuối phiên. Không đưa thư mục `.git`, file Excel học viên, file bí mật hoặc source Teacher Hub lên kho Learning.

---

## Phụ lục: bàn giao cũ ngày 27/11/2026 — chỉ dùng đối chiếu lịch sử

**Phần dưới giữ nguyên tài liệu cũ. Số phiên bản, kho/URL và phân công cũ không thay thế trạng thái PS1.4.11 ghi ở trên.**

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
