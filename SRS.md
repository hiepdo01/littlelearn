# SRS – LittleLearn v1.0

**Đặc tả yêu cầu phần mềm** · Cập nhật 25/12/2026 · Dự án portfolio cá nhân (1 người), thực hiện tuần tự T00 → T20

## 0. Cách dùng tài liệu

- Đây là **nguồn sự thật** khi code. PRD chỉ để hiểu bối cảnh; hai bên khác nhau thì theo SRS.
- **P0** bắt buộc cho bản demo · **P1** làm nếu còn thời gian · **P2** để sau.
- Mục "Không làm" nghĩa là không tự thêm, kể cả khi thấy hay.
- Đổi quyết định khi đang code thì sửa SRS trong cùng lần commit.
- Mã: `FR` chức năng · `ANI` hoạt ảnh · `BR` quy tắc nghiệp vụ · `NFR` phi chức năng.

---

## 1. Mục tiêu và phạm vi

### 1.1. Luồng demo chính (P0)

1. Giáo viên đăng nhập → tạo lớp → nhập danh sách từ Excel → in thẻ đăng nhập.
2. Học sinh đăng nhập → chọn kỹ năng → **hoạt ảnh vào bài** → 10 câu → **hoạt ảnh hoàn thành** và nhận điểm.
3. Học sinh xin đổi quà → giáo viên duyệt.
4. Phụ huynh xem tiến độ của con.

Bản demo chạy online và chỉ dùng **dữ liệu giả**.

### 1.2. Không làm ở phiên bản này

Đăng ký tài khoản giáo viên, quên mật khẩu, trang quản trị, gửi email hoặc Zalo, chat, bảng xếp hạng, thanh toán, màn hình rút đồng ý, tải ảnh quà (dùng emoji), ứng dụng cài đặt, đa ngôn ngữ, nghe và nói (mục 11).

---

## 2. Vai trò

| Vai trò | Có tài khoản bằng cách nào | Được làm |
|---|---|---|
| Giáo viên | Script tạo dữ liệu mẫu | Lớp của mình: học sinh, báo cáo, quà, duyệt đổi quà |
| Học sinh | Giáo viên thêm vào lớp | Luyện tập, xem điểm, đổi quà |
| Phụ huynh | Dữ liệu mẫu (P0); tự đăng ký bằng mã mời (P1) | Chỉ xem con đã liên kết |

---

## 3. Công nghệ (cố định)

| Phần | Lựa chọn |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript 5 |
| Giao diện | Tailwind CSS 4 |
| Cơ sở dữ liệu | PostgreSQL trên Neon |
| Truy cập dữ liệu | Drizzle ORM với driver `pg` |
| Kiểm tra dữ liệu vào | Zod 4 |
| Băm mật khẩu, PIN | bcryptjs |
| Hoạt ảnh | `motion`, `canvas-confetti` |
| Excel | `read-excel-file` (đọc), `write-excel-file` (tạo file mẫu) |
| Kiểm thử | Vitest, Playwright |
| Triển khai | Vercel |

**Kiến trúc:** trang đọc dữ liệu bằng Server Component gọi `lib/services`. Mọi thao tác ghi đi qua Route Handler trong `app/api`, handler gọi cùng lớp service. Logic nghiệp vụ chỉ nằm trong `lib/services` và `lib/practice`.

---

## 4. Yêu cầu chức năng

### 4.1. Đăng nhập và phân quyền

**FR-01 · Giáo viên, phụ huynh đăng nhập (P0)**
- Email (chuẩn hóa `trim` + chữ thường) và mật khẩu (tối thiểu 8 ký tự). Phiên đăng nhập 7 ngày. Nút đăng xuất luôn thấy.

**FR-02 · Học sinh đăng nhập (P0)**
- Mã lớp (6 ký tự), tên đăng nhập, PIN 4 số. Không cần email. Phiên 12 giờ; nút đăng xuất luôn thấy.
- Nghiệm thu: đúng cả ba thì vào `/student`. Sai bất kỳ ô nào chỉ báo chung: "Chưa đúng, con xem lại thẻ nhé".

**Chung cho FR-01 và FR-02:**
- Sai 5 lần liên tiếp thì khóa tài khoản đó 15 phút (`locked_until`).
- Đăng nhập đúng hoặc giáo viên cấp lại PIN (`reset-pin`) sẽ đặt lại `failed_attempts = 0` và `locked_until = null`.
- Học sinh bị đặt `active = false` sẽ bị xóa toàn bộ `auth_sessions` hiện có và bị chặn ngay ở service.

**FR-03 · Phụ huynh đăng ký bằng mã mời (P1)**
- Họ tên, email, mật khẩu, mã mời 8 ký tự, ô đồng ý cho xử lý dữ liệu (bắt buộc tích).
- Mã sai: báo lỗi, không lộ thông tin học sinh nào.

**FR-04 · Phân quyền (P0)**
- Mọi lần đọc và ghi đều kiểm tra quyền trên máy chủ: giáo viên chỉ thấy lớp mình, phụ huynh chỉ thấy con mình (`guardian_links.revoked_at IS NULL`), học sinh chỉ thấy dữ liệu của mình.
- Nghiệm thu: đổi ID trên URL hoặc API sang dữ liệu của người khác thì nhận 404.

**FR-27 · Đăng nhập dùng thử (P0)**
- Khi `DEMO_MODE=true`, trang đăng nhập có 3 nút Giáo viên, Học sinh, Phụ huynh. Bấm là vào tài khoản mẫu.
- Nút dùng thử không bị khóa bởi lượt gõ sai mật khẩu trước đó trên tài khoản mẫu.
- Khi không bật (`DEMO_MODE !== 'true'`), API dùng thử trả 404.

### 4.2. Lớp và học sinh

**FR-06 · Lớp (P0)**
- Tạo lớp gồm tên (vd "3A"), khối 1–5 (điền sẵn theo chữ số đầu của tên), năm học (`YYYY-YYYY`, vd `2026-2027`). Hệ thống sinh mã lớp (thử lại nếu trùng `UNIQUE`). Một giáo viên có nhiều lớp, khác khối.

**FR-07 · Nhập danh sách từ Excel (P0)**
- Có nút tải file mẫu (cột A, tiêu đề `Họ và tên`). Nhận `.xlsx` tối đa 1 MB, đọc sheet đầu, tối đa 60 học sinh.
- File được đọc ngay trên trình duyệt; chỉ danh sách tên đã xác nhận mới gửi lên máy chủ.
- Màn hình xem trước: chuẩn hóa Unicode NFC, bỏ khoảng trắng thừa và dòng trống. Tên dưới 2 hoặc trên 60 ký tự là lỗi, phải sửa hoặc bỏ. Tên trùng trong file hoặc trong lớp thì cảnh báo, giáo viên xác nhận vẫn lưu được.
- Máy chủ cũng kiểm tra lại bằng Zod: `names[]` từ 1 đến 60 phần tử, mỗi tên chuẩn hóa NFC + trim + gộp khoảng trắng thừa có độ dài 2–60 ký tự.
- Nút Lưu bị khóa khi đang gửi.
- Nghiệm thu: file 30 dòng hợp lệ tạo ra 30 học sinh với 30 tên đăng nhập khác nhau.

**FR-08 · Thêm, sửa học sinh (P0)**
- Thêm bằng tay (dùng chung API tạo học sinh), sửa tên, ngưng học (không xóa lịch sử, thu hồi phiên đăng nhập ngay), cấp lại PIN (mở khóa tài khoản nếu đang bị khóa).
- Sau khi tạo, hiện thẻ cho từng em (họ tên, mã lớp, tên đăng nhập, PIN, mã mời phụ huynh) và nút **In thẻ**. PIN chỉ hiện lúc này; quên thì cấp lại.

**FR-09 · Nhập danh sách từ ảnh (P2)**
- Dùng chung màn hình xem trước của FR-07, ảnh chỉ là một nguồn dữ liệu khác. Giáo viên bắt buộc duyệt. Không lưu ảnh. Chỉ thử với danh sách giả.

### 4.3. Luyện tập

**FR-10 · Tự sinh câu hỏi (P0)**
- Sinh theo mục 5.3. Mỗi phiên 10 câu không trùng nhau. Đáp án chỉ nằm ở máy chủ.

**FR-11 · Phiên luyện tập (P0)**
- Trang chủ hiện các kỹ năng đúng khối của lớp. Khối chưa có kỹ năng thì hiện "Bài cho khối này đang được soạn".
- Trả lời bằng bàn phím số trên màn hình (bàn phím thật cũng dùng được), có thanh tiến độ 1–10.
- Mỗi câu trả lời được lưu ngay; tải lại trang thì làm tiếp từ câu chưa xong (BR-11).
- Khi `POST /api/sessions` trả về phiên đang có (hoặc khi reload giữa chừng):
  - Câu chưa giải quyết và `attempts = 1` trả kèm `hint` để không mất gợi ý sau F5.
  - Câu đã `resolved = true` trả kèm `isCorrectFirstTry` và `correctAnswer` để hiển thị đúng trạng thái.
  - Câu chưa giải quyết và `attempts = 0` tuyệt đối **không** gửi `hint` hay `correctAnswer`.
- API `sessions` phải chịu được hai yêu cầu cùng lúc (React chạy effect hai lần khi phát triển): chỉ tạo một phiên, gặp xung đột thì trả phiên đang có.
- Phiên đã xong cả 10 câu nhưng chưa hoàn thành thì gọi `finish` ngay khi mở lại.
- Nghiệm thu: sai lần 1 hiện gợi ý; sai lần 2 hiện đáp án và nút "Tiếp tục". Mất mạng khi gửi thì giữ nguyên đáp án, có nút "Gửi lại".

### 4.4. Điểm và quà

**FR-15, FR-16 · Cộng điểm và trần ngày (P0):** theo mục 5.1.

**FR-17 · Lịch sử điểm (P0):** mọi thay đổi điểm là một dòng trong `point_transactions`; số dư bằng tổng các dòng.

**FR-18 · Danh mục quà (P0):** giáo viên thêm, sửa, ẩn quà theo lớp: tên (tối đa 60 ký tự), mô tả (tối đa 200), emoji, giá 1–1000, số lượng 0–999.

**FR-19 · Đổi quà (P0):** theo mục 5.2.
- Nghiệm thu: không đủ điểm thì nút khóa và hiện "Còn thiếu N điểm"; hết quà hiện "Đã hết"; bấm hai lần chỉ tạo một yêu cầu.

### 4.5. Báo cáo

"Tỉ lệ đúng" = số câu đúng ngay lần đầu / số câu đã làm, tính trên các phiên đã hoàn thành. Khi mẫu số bằng 0 hiển thị `—`. "7 ngày" gồm cả hôm nay.

**FR-21 · Báo cáo lớp (P0)**
- Mỗi em: họ tên, điểm hiện có, số phiên 7 ngày (đã hoàn thành), tỉ lệ đúng 7 ngày, ngày luyện gần nhất. Có nhãn "Chưa luyện 7 ngày" (khi số phiên đã hoàn thành trong 7 ngày bằng 0) và lọc theo nhãn.
- P1: tỉ lệ đúng theo kỹ năng của cả lớp.

**FR-22 · Phụ huynh xem tiến độ (P0)**
- Chỉ hiển thị con đã liên kết có `guardian_links.revoked_at IS NULL`.
- Điểm hiện có, số phiên 7 ngày, tỉ lệ đúng theo kỹ năng, 10 thay đổi điểm gần nhất, các yêu cầu đổi quà.

---

## 5. Quy tắc nghiệp vụ

### 5.1. Tính điểm

Khi hoàn thành phiên, với `c` là số câu đúng ngay lần đầu:

```text
raw     = c + (c >= 5 ? 2 : 0)             // BR-01, BR-02
today   = tổng điểm loại 'practice' của học sinh trong ngày (giờ Việt Nam, tại lúc finish)
awarded = min(raw, max(0, 30 - today))     // BR-03
stars   = c >= 9 ? 3 : (c >= 5 ? 2 : 1)
```

| today | c | raw | awarded | stars |
|---|---|---|---|---|
| 0 | 10 | 12 | 12 | 3 |
| 0 | 5 | 7 | 7 | 2 |
| 0 | 4 | 4 | 4 | 1 |
| 25 | 10 | 12 | 5 | 3 |
| 30 | 8 | 10 | 0 | 2 |
| 0 | 0 | 0 | 0 | 1 |

- **BR-01:** mỗi câu đúng ngay lần đầu được 1 điểm.
- **BR-02:** đúng ngay lần đầu từ 5 câu trở lên được thưởng thêm 2 điểm.
- **BR-03:** mỗi học sinh nhận tối đa 30 điểm luyện tập mỗi ngày.
- **BR-04:** đạt trần vẫn luyện tiếp được, không cộng thêm điểm.
- **BR-05:** làm sai không bị trừ điểm; lần trả lời lại không được tính.
- **BR-08:** không xếp hạng cá nhân.
- **BR-10:** mỗi câu tối đa 2 lần trả lời; sai cả hai thì hiện đáp án.
- **BR-11:** mỗi học sinh có tối đa một phiên dở dang cho mỗi kỹ năng trong ngày; vào lại thì làm tiếp, không sinh bộ câu mới.
- **Quy tắc ràng buộc `point_transactions`:** khi `awarded === 0` thì **không chèn** dòng vào `point_transactions` (vì schema ràng buộc `CHECK (amount > 0)` cho `practice` và `redeem_refund`); chỉ cập nhật `practice_sessions.points_awarded = 0` và `finished_at`.
- Tính điểm trong **một transaction**: khóa dòng `enrollments` (`SELECT ... FOR UPDATE`), tính `today` theo `vnDate()` tại lúc `finish`, ghi điểm (nếu `awarded > 0`), đánh dấu phiên hoàn thành. Gọi hoàn thành lần hai thì trả lại kết quả cũ, không cộng thêm.

### 5.2. Đổi quà

```mermaid
stateDiagram-v2
    [*] --> pending : Học sinh gửi yêu cầu
    pending --> approved : Giáo viên duyệt
    pending --> rejected : Giáo viên từ chối
    pending --> cancelled : Học sinh hủy
    approved --> delivered : Giáo viên đã trao quà
```

- **BR-06:** khi gửi yêu cầu, ghi dòng `redeem_hold` (âm) và giảm số lượng quà. Khi `rejected` hoặc `cancelled`, ghi dòng `redeem_refund` (dương, theo `redemptions.cost` tại lúc đổi) và trả lại số lượng.
- **BR-07:** chỉ giáo viên của lớp được tạo quà và duyệt.
- **BR-12:** mỗi học sinh chỉ có một yêu cầu `pending` cho cùng một món quà.
- **An toàn transaction:** khi tạo yêu cầu đổi quà, luôn kiểm tra `reward.active === true` và `reward.class_id === enrollment.class_id`, đồng thời khóa dòng theo thứ tự cố định: `enrollments` trước rồi `rewards` (`SELECT ... FOR UPDATE`) để tránh race condition và deadlock.
- Chuyển trạng thái không có trong sơ đồ thì trả lỗi `INVALID_STATE`.
- Từ chối bắt buộc nhập lý do (tối đa 200 ký tự).

### 5.3. Bộ sinh câu hỏi

Theo mạch "Số và phép tính" lớp 3 của Chương trình GDPT 2018.

| Mã | Tên hiển thị | Điều kiện sinh | Gợi ý khi sai | Ưu tiên |
|---|---|---|---|---|
| `g3-add` | Cộng có nhớ | a, b trong 100–9999; số hàng có nhớ = 1 hoặc 2 (tính từ hàng đơn vị lên, gồm nhớ tạo ra bởi cộng thêm carry trước đó) | Cộng từ phải sang trái, đừng quên số nhớ | P0 |
| `g3-sub` | Trừ có nhớ | a trong 200–9999, b trong 100–(a−1); số hàng phải mượn = 1 hoặc 2 (tính từ hàng đơn vị lên, gồm ảnh hưởng của lần mượn trước đó) | Trừ từ phải sang trái, đừng quên số nhớ | P0 |
| `g3-mul-table` | Bảng nhân | a trong 2–9, b trong 2–10; không lặp cùng cặp `(a, b)` theo đúng thứ tự | Đọc lại bảng nhân {a} nhé | P0 |
| `g3-div-table` | Bảng chia | số chia d 2–9, thương q 2–10, số bị chia n = d×q | {d} nhân mấy thì được {n}? | P0 |
| `g3-mul-1digit` | Nhân với số có một chữ số | a trong 12–999, b trong 2–9 | Nhân từ phải sang trái, cộng thêm số nhớ | P0 |
| `g3-div-1digit` | Chia cho số có một chữ số | d 2–9, q 11–999, n = d×q | Chia lần lượt từ trái sang phải | P1 |
| `g3-div-rem` | Chia có dư | d 2–9, q 2–99, dư 1–(d−1) | Số dư luôn bé hơn số chia | P1 |
| `g3-expr` | Biểu thức hai phép tính | `a + b × c` hoặc `a × b − c`; a 10–99; b, c 2–9 | Nhân chia trước, cộng trừ sau | P1 |
| `g2-add`, `g2-sub` | Cộng, trừ lớp 2 | trong phạm vi 1000; nhớ/mượn đúng 1 lần | Như lớp 3 | P1 |
| `g2-table` | Bảng nhân 2 và 5 | a là 2 hoặc 5, b 1–10 | Đếm thêm {a} mỗi lần | P1 |

- Số từ 10 000 trở lên hiển thị có khoảng cách (12 345). Phép nhân dùng `×`, phép chia dùng `:`.
- Loại câu (`type`): `numeric` (một số) và `quotient_remainder` (thương và dư).

### 5.4. Mã và tên đăng nhập

- Tên đăng nhập = tên gọi + chữ đầu của họ và tên đệm, không dấu: "Nguyễn Văn An" → `annv`, "Đỗ Thị Đào" → `daodt`. Trùng trong lớp thì thêm số (`annv2`). Chữ `đ` không tách dấu được bằng NFD, phải thay riêng.
- Mã lớp 6 ký tự, mã mời 8 ký tự, lấy từ `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
- PIN gồm 4 chữ số ngẫu nhiên, lưu dạng băm.

### 5.5. Thời gian

"Ngày" luôn theo `Asia/Ho_Chi_Minh`, kể cả khi máy chủ chạy giờ UTC. Nghiệm thu: phiên hoàn thành lúc 17:30 UTC ngày 01 (00:30 ngày 02 ở Việt Nam) tính vào ngày 02 (`point_transactions.local_date` dùng `vnDate()` tại lúc `finish`).

---

## 6. Hoạt ảnh và âm thanh

Mục tiêu: tạo cảm giác "vào bài" và "hoàn thành" mà không bắt trẻ chờ.

### ANI-01 · Vào bài (P0)

- **Khi nào:** học sinh bấm một kỹ năng và trang làm bài mở ra.
- **Diễn biến (tổng tối đa 1,5 giây):** một lớp phủ toàn màn hình phóng to từ giữa (0,3 s) → linh vật nhảy vào cùng chữ "Cùng luyện {tên kỹ năng}!" (0,9 s) → mờ dần sang câu 1 (0,3 s).
- Chạm màn hình hoặc bấm Enter để bỏ qua.
- Trong lúc hoạt ảnh chạy, gọi `POST /api/sessions` song song. Hết hoạt ảnh mà chưa có dữ liệu thì linh vật nhún nhẹ, hiện "Chờ một chút nhé…". Lỗi thì hiện "Thử lại" và "Về trang chủ".

### ANI-02 · Phản hồi từng câu (P0)

- Đúng: ô đáp án chuyển xanh, có dấu tích và ngôi sao bật ra (tối đa 0,4 s), rồi sang câu sau.
- Sai lần 1: ô rung nhẹ (tối đa 0,3 s), hiện gợi ý trên nền cam, không dùng đỏ.
- Sai lần 2: hiện đáp án đúng và nút "Tiếp tục", không tự chuyển để em kịp đọc.
- Chuyển câu: trượt ngang (tối đa 0,25 s).

### ANI-03 · Hoàn thành bài (P0)

- **Khi nào:** nhận được kết quả hoàn thành phiên. Chờ quá 0,5 giây thì hiện "Đang chấm bài…".
- **Diễn biến:** chữ "Hoàn thành!" → sao hiện lần lượt (0,25 s mỗi sao) → điểm đếm từ 0 đến số được cộng (0,8 s) → pháo giấy nếu 3 sao (tối đa 1,5 s).
- Nút "Luyện tiếp" (mở phiên mới cùng kỹ năng) và "Về trang chủ" hiện chậm nhất sau 2 giây.
- Chạm màn hình để nhảy đến trạng thái cuối.

| Trường hợp | Sao | Lời nhắn | Pháo giấy |
|---|---|---|---|
| c ≥ 9 | 3 | "Xuất sắc!" | Có |
| 5 ≤ c ≤ 8 | 2 | "Làm tốt lắm!" | Không |
| c < 5 | 1 | "Con đã cố gắng, luyện thêm nhé!" | Không |
| Đã đạt trần từ trước (`awarded` = 0 trong khi `raw` > 0) | theo c | Thêm "Hôm nay con đã nhận đủ 30 điểm" | theo c |
| Chạm trần giữa chừng (0 < `awarded` < `raw`) | theo c | Thêm "+{awarded} điểm, đã đạt mức tối đa hôm nay" | theo c |

### ANI-04 · Yêu cầu chung

- (P0) Máy bật "giảm chuyển động" (`prefers-reduced-motion`) thì thay bằng mờ dần tối đa 0,15 s, không pháo giấy.
- (P0) Chỉ chuyển động `transform` và `opacity`; không dùng video hay GIF; thư viện pháo giấy tải khi cần.
- (P0) Hoạt ảnh không được làm chậm việc lưu dữ liệu.
- (P0) Linh vật tự vẽ bằng SVG đơn giản (chú ong nhỏ). Không dùng nhân vật có bản quyền.
- (P1) Âm thanh ngắn khi đúng, sai, hoàn thành; nút tắt bật luôn thấy và nhớ lựa chọn; chỉ dùng âm thanh tự tạo hoặc có giấy phép rõ ràng.

---

## 7. Dữ liệu

`users` là người lớn. Học sinh đăng nhập bằng thông tin trên `enrollments` (một học sinh trong một lớp).

```sql
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL CHECK (role IN ('teacher','parent')),
  email text NOT NULL UNIQUE,            -- lưu chữ thường
  password_hash text NOT NULL,
  full_name text NOT NULL,
  failed_attempts int NOT NULL DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES users(id),
  name text NOT NULL,
  grade int NOT NULL CHECK (grade BETWEEN 1 AND 5),
  school_year text NOT NULL,             -- '2026-2027'
  class_code text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, name, school_year)
);

CREATE TABLE students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  username text NOT NULL,
  pin_hash text NOT NULL,
  invite_code text NOT NULL UNIQUE,
  failed_attempts int NOT NULL DEFAULT 0,
  locked_until timestamptz,
  active boolean NOT NULL DEFAULT true,
  UNIQUE (class_id, username),
  UNIQUE (class_id, student_id)
);

CREATE TABLE guardian_links (
  parent_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  consented_at timestamptz NOT NULL,
  revoked_at timestamptz,
  PRIMARY KEY (parent_id, student_id)
);

CREATE TABLE auth_sessions (
  token_hash text PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  enrollment_id uuid REFERENCES enrollments(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  CHECK ((user_id IS NULL) <> (enrollment_id IS NULL))
);

CREATE TABLE subjects (
  code text PRIMARY KEY,                 -- 'math'
  name text NOT NULL
);

CREATE TABLE skills (
  code text PRIMARY KEY,                 -- 'g3-add'
  subject_code text NOT NULL REFERENCES subjects(code),
  grade int NOT NULL CHECK (grade BETWEEN 1 AND 5),
  name text NOT NULL,
  sort_order int NOT NULL
);

CREATE TABLE practice_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  skill_code text NOT NULL REFERENCES skills(code),
  local_date date NOT NULL,              -- ngày tạo phiên, giờ Việt Nam
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  correct_first_try int,
  points_raw int,
  points_awarded int
);
CREATE UNIQUE INDEX one_open_session
  ON practice_sessions (enrollment_id, skill_code, local_date)
  WHERE finished_at IS NULL;

CREATE TABLE questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES practice_sessions(id) ON DELETE CASCADE,
  position int NOT NULL CHECK (position BETWEEN 1 AND 10),
  type text NOT NULL,                    -- 'numeric' | 'quotient_remainder'
  payload jsonb NOT NULL,                -- {"text":"7 × 8"}, không chứa đáp án
  answer jsonb NOT NULL,                 -- {"value":56}, chỉ đọc ở máy chủ
  attempts int NOT NULL DEFAULT 0,
  is_correct_first_try boolean,
  resolved_at timestamptz,
  UNIQUE (session_id, position)
);

CREATE TABLE rewards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  icon text NOT NULL,
  cost int NOT NULL CHECK (cost BETWEEN 1 AND 1000),
  stock int NOT NULL CHECK (stock BETWEEN 0 AND 999),
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  reward_id uuid NOT NULL REFERENCES rewards(id),
  cost int NOT NULL,                     -- giá tại lúc đổi
  status text NOT NULL CHECK (status IN
    ('pending','approved','rejected','cancelled','delivered')),
  reject_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX one_pending_redemption
  ON redemptions (enrollment_id, reward_id) WHERE status = 'pending';

CREATE TABLE point_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('practice','redeem_hold','redeem_refund')),
  amount int NOT NULL,
  session_id uuid REFERENCES practice_sessions(id) ON DELETE CASCADE,
  redemption_id uuid REFERENCES redemptions(id) ON DELETE CASCADE,
  local_date date NOT NULL,              -- ngày hoàn thành phiên / đổi quà (giờ Việt Nam)
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((type = 'redeem_hold' AND amount < 0) OR (type <> 'redeem_hold' AND amount > 0))
);
CREATE UNIQUE INDEX one_practice_txn
  ON point_transactions (session_id) WHERE type = 'practice';
CREATE UNIQUE INDEX one_refund
  ON point_transactions (redemption_id) WHERE type = 'redeem_refund';
CREATE INDEX points_by_day ON point_transactions (enrollment_id, local_date);
```

---

## 8. API (thao tác ghi)

Lỗi trả về dạng `{"error":{"code":"...","message":"câu tiếng Việt"}}`. Dữ liệu sai định dạng: 400 `VALIDATION`. Chưa đăng nhập: 401. Không có quyền: 404.

| Đường dẫn (đều là `/api/...`) | Ai gọi | Gửi lên → nhận về | Lỗi riêng |
|---|---|---|---|
| `POST auth/login` | Khách | `{email,password}` → `{role}` | 401 `INVALID_CREDENTIALS`, 423 `LOCKED` |
| `POST auth/student-login` | Khách | `{classCode,username,pin}` → `{role}` | 401, 423 |
| `POST auth/demo` | Khách | `{as}` là `teacher`, `student` hoặc `parent` → `{role}` | 404 khi tắt demo |
| `POST auth/logout` | Đã đăng nhập | → 204 | |
| `POST auth/register-parent` (P1) | Khách | `{fullName,email,password,inviteCode,consent}` → `{role}` | 404 `INVALID_CODE`, 409 `EMAIL_TAKEN` |
| `POST classes` | GV | `{name,grade,schoolYear}` → `{id,classCode}` | 409 `DUPLICATE` |
| `POST classes/[classId]/students` | GV | `{names[]}` (1–60 phần tử) → `{students[{enrollmentId,fullName,username,pin,inviteCode}]}` | |
| `PATCH enrollments/[id]` | GV | `{fullName?,active?}` | |
| `POST enrollments/[id]/reset-pin` | GV | → `{pin}` | |
| `POST classes/[classId]/rewards` | GV | `{title,description?,icon,cost,stock}` → `{id}` | |
| `PATCH rewards/[id]` | GV | các trường trên và `active` | |
| `POST sessions` | HS | `{skillCode}` → `{sessionId,questions[{id,position,type,payload,attempts,resolved,hint?,isCorrectFirstTry?,correctAnswer?}]}` | 404 `UNKNOWN_SKILL` |
| `POST sessions/[id]/answers` | HS | `{questionId,answer}` → `{correct,attempts,resolved,hint?,correctAnswer?}` | 409 `ALREADY_RESOLVED` |
| `POST sessions/[id]/finish` | HS | → `{correctFirstTry,stars,pointsRaw,pointsAwarded,todayPoints,balance}` | 409 `SESSION_INCOMPLETE` |
| `POST redemptions` | HS | `{rewardId}` → `{id,balance}` | 409 `ALREADY_PENDING`, 422 `NOT_ENOUGH_POINTS`, 422 `OUT_OF_STOCK` |
| `POST redemptions/[id]/cancel` | HS | | 409 `INVALID_STATE` |
| `POST redemptions/[id]/approve`, `reject`, `deliver` | GV | `reject` gửi `{reason}` | 409 `INVALID_STATE` |

`answer` là `{"value":56}` hoặc `{"quotient":7,"remainder":2}`.

---

## 9. Màn hình

Màn hình nào cũng có trạng thái đang tải, trạng thái trống (kèm việc nên làm tiếp) và lỗi (kèm nút thử lại).

| Đường dẫn | Ai | Nội dung chính |
|---|---|---|
| `/login` | Khách | 2 tab Học sinh và Giáo viên – Phụ huynh; nút dùng thử; nhãn "Bản demo, dữ liệu giả" |
| `/register` | Khách | P1: đăng ký phụ huynh |
| `/student` | HS | Lời chào, số điểm, "Hôm nay x/30", thẻ kỹ năng, nút cửa hàng quà, nút đăng xuất |
| `/student/practice/[skillCode]` | HS | ANI-01 → câu hỏi và bàn phím số → ANI-03 |
| `/student/rewards` | HS | Quà của lớp, yêu cầu của em |
| `/teacher` | GV | Danh sách lớp, tạo lớp, nút đăng xuất |
| `/teacher/classes/[classId]` | GV | Báo cáo lớp, thêm và sửa học sinh |
| `/teacher/classes/[classId]/import` | GV | Tải file mẫu, chọn file, xem trước, lưu, in thẻ |
| `/teacher/classes/[classId]/rewards` | GV | Danh mục quà và yêu cầu chờ duyệt |
| `/parent` | PH | Chọn con, tổng quan tiến độ, nút đăng xuất |

---

## 10. Yêu cầu phi chức năng

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| NFR-01 | Chrome, Safari, Edge bản mới; rộng từ 360 px; vùng chạm từ 48×48 px; chữ màn hình học sinh từ 18 px; không dùng màu làm tín hiệu duy nhất | P0 |
| NFR-02 | Trang luyện tập dùng được trong 3 giây trên 4G; chấm mỗi câu dưới 1 giây (trừ lần đầu sau khi cơ sở dữ liệu ngủ) | P0 |
| NFR-03 | Mật khẩu và PIN băm bằng bcrypt; cookie phiên `httpOnly`, `SameSite=Lax`, `Secure` (trên môi trường thật); cơ sở dữ liệu chỉ lưu SHA-256 của token; kiểm tra `Origin` với mọi yêu cầu ghi; kiểm tra dữ liệu vào bằng Zod; khóa bí mật không nằm trong mã nguồn | P0 |
| NFR-04 | Chấm và tính điểm trên máy chủ; thao tác điểm và quà dùng transaction | P0 |
| NFR-05 | Nhắc nghỉ sau 20 phút luyện liên tục | P1 |
| NFR-06 | Script xóa toàn bộ dữ liệu của một học sinh | P1 |
| NFR-07 | Thêm loại câu hỏi hoặc môn mới không phải sửa phần phiên, điểm, báo cáo | P0 |
| NFR-08 | Giao diện tiếng Việt; ngày dạng dd/mm/yyyy | P0 |

---

## 11. Giai đoạn 3: Nghe và nói (chưa code, chỉ chừa chỗ)

**Chừa sẵn từ bây giờ (P0):** `questions.type`, `payload`, `answer` dạng JSON; mỗi loại câu có một bộ chấm (`lib/practice`) và một bộ hiển thị (`components/`), đều đăng ký theo `type`. Thêm nghe và nói là thêm loại mới, không sửa phần phiên và điểm.

**FR-28 · Nghe (Tiếng Việt, Tiếng Anh)**
- `listen_choose`: nghe rồi chọn tranh hoặc từ. `listen_type`: nghe rồi gõ lại (chính tả).

**FR-29 · Nói (`speak_repeat`)**
- Mặc định **không lưu bản ghi âm**. Cần rà soát pháp lý theo Nghị định 356/2025/NĐ-CP trước khi triển khai thật.

---

## 12. Truy vết

| Yêu cầu | Màn hình | API | Kiểm thử |
|---|---|---|---|
| FR-01, FR-02, FR-04, FR-27 | `/login` | `auth/*` | E2E đăng nhập và truy cập trái quyền |
| FR-06, FR-07, FR-08 | `/teacher`, `.../import` | `classes`, `enrollments` | Unit tên đăng nhập; E2E nhập Excel |
| FR-10, FR-11, ANI-01–03 | `/student/practice` | `sessions` | Unit bộ sinh câu; E2E làm bài |
| FR-15, FR-16, FR-17 | `/student` | `sessions/[id]/finish` | Unit bảng ví dụ mục 5.1 |
| FR-18, FR-19 | `.../rewards` | `rewards`, `redemptions` | Unit chuyển trạng thái; E2E đổi quà |
| FR-21, FR-22 | `/teacher/classes`, `/parent` | Đọc qua service | E2E phụ huynh |
