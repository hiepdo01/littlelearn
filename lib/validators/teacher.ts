import { z } from "zod";
import { normalizeFullName } from "@/lib/codes";
import { MAX_IMPORT_STUDENTS } from "@/lib/contracts";

export const createClassSchema = z.object({
  name: z
    .string()
    .transform((v) => v.normalize("NFC").trim().replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(1, { message: "Vui lòng nhập tên lớp." })
        .max(30, { message: "Tên lớp tối đa 30 ký tự." }),
    ),
  grade: z
    .number({ message: "Vui lòng chọn khối 1–5." })
    .int()
    .min(1, { message: "Khối phải từ 1 đến 5." })
    .max(5, { message: "Khối phải từ 1 đến 5." }),
  schoolYear: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{4}$/, { message: "Năm học dạng YYYY-YYYY (vd: 2026-2027)." })
    .refine(
      (val) => {
        const [start, end] = val.split("-").map(Number);
        return end === start + 1;
      },
      { message: "Năm kết thúc phải lớn hơn năm bắt đầu 1 năm." },
    ),
});

export const normalizedStudentNameSchema = z
  .string()
  .transform(normalizeFullName)
  .pipe(
    z
      .string()
      .min(2, { message: "Họ và tên phải có từ 2 đến 60 ký tự." })
      .max(60, { message: "Họ và tên phải có từ 2 đến 60 ký tự." }),
  );

export const createStudentsSchema = z.object({
  names: z
    .array(normalizedStudentNameSchema)
    .min(1, { message: "Vui lòng nhập ít nhất 1 học sinh." })
    .max(MAX_IMPORT_STUDENTS, {
      message: `Mỗi lần chỉ nhập tối đa ${MAX_IMPORT_STUDENTS} học sinh.`,
    }),
});

export const updateEnrollmentSchema = z
  .object({
    fullName: normalizedStudentNameSchema.optional(),
    active: z.boolean().optional(),
  })
  .refine((data) => data.fullName !== undefined || data.active !== undefined, {
    message: "Không có thông tin cần cập nhật.",
  });
