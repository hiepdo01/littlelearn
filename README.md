# LittleLearn – Web Luyện Toán Tiểu Học

> **Bản demo portfolio cá nhân, chỉ sử dụng dữ liệu giả.**

**Link demo trực tuyến:** https://littlelearn-eta.vercel.app

LittleLearn là ứng dụng web luyện Toán cho học sinh tiểu học (mạch *Số và phép tính* lớp 3, Chương trình GDPT 2018), kết hợp cơ chế tích điểm đổi quà, nhập danh sách lớp từ Excel và theo dõi tiến độ cho giáo viên – phụ huynh.

---

## Tính năng chính (P0)

### Học sinh (`/student`)
- Đăng nhập bằng **Mã lớp (6 ký tự)** + **Tên đăng nhập** + **PIN (4 số)**, phiên 12 giờ.
- Luyện **5 kỹ năng Toán lớp 3**: *Cộng có nhớ*, *Trừ có nhớ*, *Bảng nhân*, *Bảng chia*, *Nhân với số có một chữ số* (10 câu không trùng mỗi phiên).
- **Hoạt ảnh học tập nhẹ nhàng** (`motion` + `canvas-confetti` tải động): vào bài `ANI-01` (bỏ qua bằng chạm/Enter), phản hồi câu `ANI-02`, hoàn thành `ANI-03` (tự động tôn trọng `prefers-reduced-motion`).
- Bàn phím số cảm ứng (`≥ 48×48 px`) **và** hỗ trợ bàn phím thật; tải lại trang vẫn làm tiếp câu đang dở và giữ nguyên gợi ý sau lần sai 1; mất mạng vẫn giữ nguyên đáp án kèm nút **Gửi lại**.
- Cơ chế điểm công bằng: đúng lần đầu **+1**, đúng từ 5 câu thưởng **+2**, tối đa **30 điểm/ngày** (theo giờ Việt Nam `Asia/Ho_Chi_Minh`). Đạt trần vẫn luyện tiếp được nhưng không cộng thêm.
- Cửa hàng quà của lớp: hiển thị `"Còn thiếu N điểm"`, `"Đã hết"`, `"Đang chờ duyệt"`, chống bấm đúp, cho phép hủy yêu cầu `pending` và hoàn điểm + tồn kho ngay.

### Giáo viên (`/teacher`)
- Tạo lớp (tự suy ra khối 1–5 từ chữ số đầu tên lớp), sinh mã lớp ngẫu nhiên.
- **Nhập danh sách từ Excel (`.xlsx`)** ngay trên trình duyệt bằng `read-excel-file/browser` (≤ 1 MB, tối đa 60 học sinh): chuẩn hóa Unicode NFC, kiểm tra lỗi độ dài, cảnh báo tên trùng, xác nhận rồi mới gửi tên lên máy chủ. Có sẵn file Excel mẫu.
- Thêm tay, sửa tên, ngưng học (thu hồi ngay phiên đăng nhập hiện tại), cấp lại PIN (đồng thời mở khóa nếu tài khoản bị tạm khóa) và **in thẻ đăng nhập**.
- **Báo cáo lớp 7 ngày**: điểm hiện có, số phiên hoàn thành, tỉ lệ đúng lần đầu (hiển thị `—` khi chưa có dữ liệu), ngày luyện gần nhất (`dd/mm/yyyy`), nhãn & bộ lọc **"Chưa luyện 7 ngày"**.
- Quản lý danh mục quà (emoji, giá 1–1000, số lượng 0–999, ẩn/hiện) và duyệt / từ chối (bắt buộc nhập lý do) / đánh dấu đã trao quà.

### Phụ huynh (`/parent`)
- Chỉ xem học sinh đã liên kết hợp lệ (`guardian_links.revoked_at IS NULL`).
- Điểm hiện có, số phiên luyện 7 ngày, tỉ lệ đúng theo kỹ năng, 10 thay đổi điểm gần nhất và lịch sử đổi quà.

---

## Tài khoản dùng thử (dữ liệu giả)

Khi `DEMO_MODE=true`, trang `/login` có sẵn 3 nút đăng nhập nhanh 1 chạm:

| Vai trò | Thông tin đăng nhập |
|---|---|
| Giáo viên | `giaovien@example.com` / `Demo@12345` |
| Phụ huynh | `phuhuynh@example.com` / `Demo@12345` *(liên kết Nguyễn Văn An)* |
| Học sinh | Mã lớp `LL3A26` · Tên đăng nhập `annv` · PIN `1234` |

---

## Kiến trúc & Công nghệ

- **Stack:** Next.js 16 (App Router) · React 19 · TypeScript 5 · Tailwind CSS 4 · PostgreSQL (Neon) · Drizzle ORM (`drizzle-orm/node-postgres` + `pg`) · Zod 4 · `bcryptjs` · `motion` · `canvas-confetti` · `read-excel-file` · `write-excel-file` · Vitest · Playwright · Vercel.

```mermaid
flowchart LR
    Browser["Trình duyệt (360px+)"] --> Proxy["proxy.ts (kiểm tra cookie lạc quan)"]
    Proxy --> RSC["Server Components (đọc qua lib/services)"]
    Browser --> API["Route Handlers (app/api/**)"]
    API --> Origin["Kiểm tra Origin (CSRF) + Zod 4"]
    Origin --> Services["lib/services/* (kiểm tra quyền + transaction)"]
    Services --> Practice["lib/practice/* (registry theo type)"]
    Services --> DB["PostgreSQL (Neon) qua pg Pool"]
```

### Quy trình trạng thái đổi quà

```mermaid
stateDiagram-v2
    [*] --> pending : Học sinh gửi yêu cầu (trừ điểm + giảm tồn kho)
    pending --> approved : Giáo viên duyệt
    pending --> rejected : Giáo viên từ chối (hoàn điểm + trả tồn kho)
    pending --> cancelled : Học sinh hủy (hoàn điểm + trả tồn kho)
    approved --> delivered : Giáo viên đã trao quà
```

---

## Các quyết định kỹ thuật đáng chú ý

1. **Chấm bài & tính điểm hoàn toàn trên máy chủ:** API `POST /api/sessions` không trả đáp án xuống trình duyệt trước khi câu được giải quyết; chỉ trả `hint` sau lần sai thứ 1 (giữ gợi ý khi F5) và `correctAnswer` khi câu đã `resolved`.
2. **Transaction & chống race condition:**
   - Dùng `drizzle-orm/node-postgres` (`pg`) thay vì `neon-http` để hỗ trợ transaction thực sự.
   - `finish` khóa dòng `enrollments` (`SELECT ... FOR UPDATE`) trước khi tính trần 30 điểm/ngày; gọi `finish` lần 2 trả kết quả cũ (idempotent).
   - Khi `pointsAwarded === 0` (đã đạt trần hoặc đúng 0 câu), **không chèn** dòng `point_transactions` để tuân thủ `CHECK (amount > 0)`.
   - Đổi/hủy/từ chối quà luôn khóa theo thứ tự cố định **`enrollments → rewards → redemptions`** để tránh deadlock và chống âm điểm / âm tồn kho.
   - Partial unique indexes (`one_open_session`, `one_pending_redemption`, `one_practice_txn`, `one_refund`) bảo vệ toàn vẹn ngay ở tầng PostgreSQL.
3. **Phân quyền defense-in-depth & HTTP `404` thật trên Next.js 16:**
   - `proxy.ts` chỉ làm kiểm tra chuyển hướng lạc quan khi thiếu cookie; mọi đọc/ghi đều tự xác thực phiên, trạng thái `active` và quyền sở hữu trong `lib/services/*`.
   - Chủ động tắt `cacheComponents` trong `next.config.ts`, không dùng `app/loading.tsx` toàn cục, và bắt `AppError(404)` trong Server Component động để gọi `notFound()` trước khi flush header — đảm bảo trả **đúng HTTP `404`** thay vì streaming HTTP `200` (khớp `SRS FR-04`).
4. **Múi giờ Việt Nam thống nhất (`lib/time.ts`):** Mọi phép tính "ngày" và trần điểm đều qua `vnDate()` (`Asia/Ho_Chi_Minh`), đảm bảo phiên hoàn thành `17:30 UTC` ngày 01 luôn tính vào ngày 02 VN.
5. **An toàn Excel:** Dùng `read-excel-file/browser` + `write-excel-file` thay vì gói `xlsx` cũ có lỗ hổng trên npm; file Excel không được upload lên server, chỉ danh sách tên đã duyệt mới gửi qua API (validate lại bằng Zod).
6. **Sẵn sàng mở rộng (NFR-07 / SRS mục 11):** `questions.type`, `payload`, `answer` lưu dạng `jsonb`; bộ chấm (`lib/practice/graders.ts`) và bộ hiển thị (`components/practice/QuestionRenderer.tsx`) đăng ký theo `type` để sau này thêm câu nghe/nói không phải sửa luồng phiên và tính điểm.

---

## Kiểm thử & Chạy cục bộ

### Yêu cầu môi trường
- Node.js ≥ 20.9
- Database PostgreSQL (Neon)

### Thiết lập nhanh

```bash
npm install
cp .env.example .env.local   # điền DATABASE_URL và DEMO_MODE=true
npm run db:push              # đẩy schema Drizzle
npm run db:seed              # xóa và tạo lại dữ liệu giả (chỉ dùng cho DB demo!)
npm run dev                  # http://localhost:3000
```

> Trên Windows PowerShell nếu ExecutionPolicy chặn `npm.ps1`, dùng `npm.cmd` / `npx.cmd`.

### Lệnh kiểm tra chất lượng

```bash
npm run lint                 # ESLint (Next.js 16 + React 19 rules)
npm run typecheck            # TypeScript strict (tsc --noEmit)
npm run test                 # Vitest (57 unit tests, gồm 50.000 câu hỏi sinh ngẫu nhiên)
npm run build                # Next.js production build
npm run test:e2e             # Playwright E2E (viewport 360×800)
```

---

## Kịch bản demo 5 phút

*(Trước khi gửi link cho nhà tuyển dụng, chạy `npm run db:seed` để dữ liệu về trạng thái sạch.)*

1. Bấm dùng thử **Giáo viên**: xem lớp `3A`, lọc **"Chưa luyện 7 ngày"**, nhập thử file Excel mẫu.
2. Đăng xuất → dùng thử **Học sinh**: chọn **Bảng nhân**, xem hoạt ảnh vào bài, cố ý sai câu 1 để thấy gợi ý (thử F5 để thấy gợi ý vẫn còn), hoàn thành 10 câu, xem hoạt ảnh hoàn thành, vào cửa hàng đổi **Bút chì hoạt hình**.
3. Quay lại **Giáo viên**: duyệt yêu cầu đổi quà vừa gửi.
4. Dùng thử **Phụ huynh**: xem điểm, tỉ lệ đúng theo kỹ năng và lịch sử đổi quà của con vừa cập nhật.

---

## Tài liệu liên quan
- [SRS.md](./SRS.md) – Đặc tả yêu cầu phần mềm (nguồn sự thật)
- [TASKS.md](./TASKS.md) – Tiến độ thực hiện tuần tự T00 → T20
- [AGENTS.md](./AGENTS.md) – Quy ước kỹ thuật & kiến trúc dự án
