# TASKS – LittleLearn

Dự án portfolio cá nhân (1 người), thực hiện tuần tự từ `T00` đến `T20`. Mỗi task một commit có tiền tố mã task (ví dụ: `T01: scaffold Next.js 16 project and base config`).

---

## M0 – Nền tảng

- [x] **T00** Đọc SRS, rà soát và chốt các điểm chưa rõ / ràng buộc kỹ thuật (1 người, `point_transactions` khi `awarded = 0`, payload reload phiên, khóa dòng `enrollments` → `rewards`, thu hồi phiên khi `active = false`, `local_date` tại `finish`, reset lockout, giới hạn backend Excel, định nghĩa nhớ/mượn và `g3-mul-table`). *Xong khi:* đồng ý phạm vi P0 và cập nhật `SRS.md`.
- [x] **T01** Chạy `create-next-app` vào thư mục trống, sau đó chép `SRS.md`, `TASKS.md` và ghép `AGENTS.md` (giữ nguyên khối `nextjs-agent-rules`); cài thư viện cố định, thêm script, `.env.example`, cấu hình Vitest. *Xong khi:* `npm run dev`, `lint`, `typecheck`, `test` chạy được.
- [x] **T02** Tạo CSDL Neon (`littlelearn-db`), đưa trang trống lên Vercel (`https://littlelearn-eta.vercel.app`). *Xong khi:* có link online. (Gói Hobby của Vercel chỉ dành cho dự án phi thương mại.)
- [ ] **T03** Viết schema Drizzle theo SRS mục 7, script seed. *Xong khi:* `db:push` và `db:seed` chạy được; có môn và kỹ năng, 1 giáo viên, 1 phụ huynh, lớp 3A với 8 học sinh giả, 5 món quà, lịch sử luyện tập 7 ngày.
- [ ] **T04** Đăng nhập 3 vai trò, nút dùng thử, phân quyền (FR-01, 02, 04, 27). *Xong khi:* truy cập trái quyền nhận 404.
- [ ] **T05** Viết `lib/contracts.ts` cho toàn bộ API ở SRS mục 8, hàm `vnDate()`. *Xong khi:* kiểu dữ liệu vào/ra khớp SRS mục 8 và có unit test cho `vnDate()`.

## M1 – Vòng lõi

- [ ] **T06** Bộ sinh câu và bộ chấm, 5 kỹ năng P0 (SRS 5.3). *Xong khi:* test sinh 1000 bộ mỗi kỹ năng đều đúng điều kiện.
- [ ] **T07** API phiên luyện tập và tính điểm (FR-11, SRS 5.1, BR-10, BR-11). *Xong khi:* test đủ 6 dòng ví dụ; gọi finish hai lần không cộng thêm; `awarded = 0` không tạo dòng `point_transactions`.
- [ ] **T08** Trang chủ học sinh, màn hình làm bài, bàn phím số. *Xong khi:* làm trọn một phiên trên điện thoại; tải lại trang vẫn làm tiếp được (giữ gợi ý/đáp án đã giải quyết).
- [ ] **T09** Hoạt ảnh ANI-01 đến ANI-04 (phần P0). *Xong khi:* bỏ qua được, đúng các trường hợp ở ANI-03, chế độ giảm chuyển động hoạt động.
- [ ] **T10** Lớp và học sinh: tạo lớp, thêm, sửa, ngưng học, cấp lại PIN, in thẻ (FR-06, 08). *Xong khi:* học sinh mới đăng nhập được bằng thông tin trên thẻ; học sinh ngưng học bị thu hồi phiên ngay.
- [ ] **T11** Nhập Excel và file mẫu (FR-07). *Xong khi:* file 30 dòng có tên trùng, tên lỗi được xử lý đúng.
- [ ] **T12** Báo cáo lớp (FR-21), dùng dữ liệu seed. *Xong khi:* số liệu khớp khi tính tay cho 1 học sinh; chưa có phiên hoàn thành hiện `—`.

## M2 – Đổi quà và phụ huynh

- [ ] **T13** Cửa hàng quà, gửi và hủy yêu cầu (FR-19). *Xong khi:* đủ các nghiệm thu của FR-19, bấm hai lần chỉ tạo 1 yêu cầu.
- [ ] **T14** Danh mục quà; duyệt, từ chối, trao (FR-18, SRS 5.2). *Xong khi:* điểm và số lượng đúng sau mỗi bước.
- [ ] **T15** Trang phụ huynh (FR-22). *Xong khi:* phụ huynh mẫu chỉ thấy đúng con mình (`revoked_at IS NULL`).

## M3 – Hoàn thiện

- [ ] **T16** Rà giao diện 360 px, bàn phím, độ tương phản, trạng thái trống và lỗi.
- [ ] **T17** E2E cho luồng demo chính (SRS 1.1).
- [ ] **T18** Tự kiểm thử toàn bộ luồng + edge cases, sửa hết lỗi phát hiện.
- [ ] **T19** README: link demo, ảnh, sơ đồ kiến trúc, các quyết định kỹ thuật & bài học rút ra (phục vụ phỏng vấn).
- [ ] **T20** Quay video demo 3–5 phút.

---

## Làm thêm nếu còn thời gian (P1 / P2)

Theo thứ tự nên làm:

1. Âm thanh (ANI-04)
2. Kỹ năng lớp 3 và lớp 2 còn lại (SRS 5.3)
3. Phụ huynh đăng ký bằng mã mời (FR-03)
4. Tỉ lệ đúng theo kỹ năng cho cả lớp (FR-21)
5. Nhắc nghỉ, script xóa dữ liệu (NFR-05, 06)
6. Nhập danh sách từ ảnh (FR-09)

## Kịch bản demo 5 phút

Trước khi gửi link cho người xem: chạy `npm run db:seed`.

1. Dùng thử **Giáo viên**: xem lớp 3A, nhập thêm một file Excel.
2. Dùng thử **Học sinh**: chọn Bảng nhân, xem hoạt ảnh vào bài, cố ý sai một câu để thấy gợi ý, xem hoạt ảnh hoàn thành, xin đổi một món quà.
3. Quay lại **Giáo viên**: duyệt yêu cầu.
4. Dùng thử **Phụ huynh**: xem tiến độ vừa cập nhật.
