<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# AGENTS.md – LittleLearn

## Dự án

Web luyện Toán cho học sinh tiểu học: luyện tập, điểm đổi quà, giáo viên và phụ huynh theo dõi. Bản demo portfolio cá nhân, chỉ dùng dữ liệu giả.

## Đọc trước khi làm

1. `SRS.md` là nguồn sự thật. Không tự thêm tính năng ngoài SRS.
2. `TASKS.md` cho thứ tự làm. Mỗi lần chỉ làm một task.

## Công nghệ (không đổi, không tự nâng phiên bản)

Next.js 16 App Router · React 19 · TypeScript 5 · Tailwind CSS 4 · PostgreSQL (Neon) · Drizzle ORM + `drizzle-kit` + `pg` · `tsx` (chạy script) · Zod 4 · bcryptjs · `motion` · `canvas-confetti` · `read-excel-file` · `write-excel-file` · Vitest · Playwright

Muốn thêm thư viện khác thì hỏi trước, nêu lý do.

## Lệnh

```bash
npm run dev         # chạy máy chủ phát triển
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm run test        # vitest run
npm run test:e2e    # playwright test
npm run db:push     # drizzle-kit push
npm run db:seed     # xóa và tạo lại dữ liệu mẫu (chỉ chạy trên CSDL demo)
```

> Lưu ý trên Windows PowerShell khi ExecutionPolicy chặn `npm.ps1`: dùng `npm.cmd` / `npx.cmd`.

## Cấu trúc thư mục

```text
app/                  # trang và app/api/**/route.ts
components/ui/        # nút, thẻ, bàn phím số
components/animations/
components/mascot/
lib/db/               # schema.ts, client.ts
lib/services/         # nghiệp vụ, kiểm tra quyền
lib/practice/         # bộ sinh câu, bộ chấm, đăng ký theo type
lib/validators/       # schema Zod
lib/contracts.ts      # kiểu dữ liệu vào ra của API
scripts/              # seed.ts, make-template.ts
tests/                # e2e
public/templates/     # file Excel mẫu
proxy.ts
```

## Quy tắc bắt buộc

- Chấm đáp án và tính điểm **chỉ trên máy chủ**. Không gửi đáp án xuống trình duyệt trước khi câu được giải quyết.
- Mọi service nhận người dùng hiện tại và tự kiểm tra quyền sở hữu. `proxy.ts` chỉ chuyển hướng khi thiếu cookie, không thay cho kiểm tra quyền.
- Điểm và đổi quà luôn nằm trong transaction.
- "Ngày" tính theo `Asia/Ho_Chi_Minh` qua một hàm dùng chung `vnDate()`.
- Kiểm tra mọi dữ liệu vào bằng Zod.
- Chữ trên giao diện: tiếng Việt. Tên biến, hàm, bảng, comment: tiếng Anh.
- Không đưa `.env` vào git. Cập nhật `.env.example` khi thêm biến (`DATABASE_URL`, `DEMO_MODE`).
- Không dùng tên, ảnh hay dữ liệu của người thật.

## Lỗi hay gặp do kiến thức cũ

- Đọc tài liệu đi kèm trong `node_modules/next/dist/docs/` trước khi dùng API của Next.js.
- Next.js 16: dùng `proxy.ts`; `middleware.ts` đã lỗi thời.
- Tailwind 4: cấu hình trong CSS (`@import "tailwindcss"`, `@theme`), không tạo `tailwind.config.js`.
- Hoạt ảnh: `import { motion } from "motion/react"`, không cài `framer-motion`.
- Excel: `import { readSheet } from "read-excel-file/browser"`. Không cài gói `xlsx` từ npm (bản trên npm cũ, có lỗ hổng đã biết).
- Drizzle: dùng `drizzle-orm/node-postgres`. Không dùng `neon-http` vì không hỗ trợ transaction.
- Thư viện khác: đọc README và kiểu dữ liệu của đúng phiên bản trong `node_modules`, không viết theo trí nhớ.

## Cách làm một task

1. Nêu ngắn gọn kế hoạch và các file sẽ tạo hoặc sửa, chờ người dùng đồng ý.
2. Code, kèm test cho quy tắc nghiệp vụ liên quan.
3. Chạy `lint`, `typecheck`, `test`; sửa đến khi qua.
4. Báo lại: đã làm gì, cách tự kiểm tra trên trình duyệt, còn thiếu gì.
5. Gợi ý message commit có mã task, ví dụ `T07: add session scoring`.

SRS chưa rõ hoặc mâu thuẫn thì **hỏi**, không đoán.

## Định nghĩa "xong"

- Đạt tiêu chí nghiệm thu trong SRS và cột "Xong khi" của TASKS.
- `lint`, `typecheck`, `test` đều qua.
- Dùng được trên màn hình rộng 360 px.
- SRS được cập nhật nếu hành vi thay đổi.
