import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ message: "Email chưa đúng định dạng." })),
  password: z
    .string()
    .min(8, { message: "Mật khẩu cần ít nhất 8 ký tự." })
    .max(128, { message: "Mật khẩu quá dài." }),
});

export const studentLoginSchema = z.object({
  classCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6}$/, { message: "Chưa đúng, con xem lại thẻ nhé" }),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, { message: "Chưa đúng, con xem lại thẻ nhé" })
    .max(40, { message: "Chưa đúng, con xem lại thẻ nhé" }),
  pin: z
    .string()
    .trim()
    .regex(/^\d{4}$/, { message: "Chưa đúng, con xem lại thẻ nhé" }),
});

export const demoLoginSchema = z.object({
  as: z.enum(["teacher", "student", "parent"], {
    message: "Vai trò dùng thử không hợp lệ.",
  }),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type StudentLoginInput = z.infer<typeof studentLoginSchema>;
export type DemoLoginInput = z.infer<typeof demoLoginSchema>;
