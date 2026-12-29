import { z } from "zod";

const trimmedTitle = z
  .string()
  .transform((v) => v.normalize("NFC").trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(1, { message: "Vui lòng nhập tên món quà." })
      .max(60, { message: "Tên quà tối đa 60 ký tự." }),
  );

const trimmedDescription = z
  .string()
  .transform((v) => v.normalize("NFC").trim())
  .pipe(z.string().max(200, { message: "Mô tả quà tối đa 200 ký tự." }));

const trimmedIcon = z
  .string()
  .transform((v) => v.trim())
  .pipe(
    z
      .string()
      .min(1, { message: "Vui lòng chọn biểu tượng emoji cho quà." })
      .max(16, { message: "Biểu tượng emoji không hợp lệ." }),
  );

export const createRewardSchema = z.object({
  title: trimmedTitle,
  description: trimmedDescription.nullable().optional(),
  icon: trimmedIcon,
  cost: z
    .number({ message: "Giá điểm phải là số nguyên." })
    .int()
    .min(1, { message: "Giá quà từ 1 đến 1000 điểm." })
    .max(1000, { message: "Giá quà từ 1 đến 1000 điểm." }),
  stock: z
    .number({ message: "Số lượng phải là số nguyên." })
    .int()
    .min(0, { message: "Số lượng từ 0 đến 999." })
    .max(999, { message: "Số lượng từ 0 đến 999." }),
});

export const updateRewardSchema = z
  .object({
    title: trimmedTitle.optional(),
    description: trimmedDescription.nullable().optional(),
    icon: trimmedIcon.optional(),
    cost: z.number().int().min(1).max(1000).optional(),
    stock: z.number().int().min(0).max(999).optional(),
    active: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.icon !== undefined ||
      data.cost !== undefined ||
      data.stock !== undefined ||
      data.active !== undefined,
    { message: "Không có thông tin cần cập nhật." },
  );

export const createRedemptionSchema = z.object({
  rewardId: z.uuid({ message: "Mã món quà không hợp lệ." }),
});

export const rejectRedemptionSchema = z.object({
  reason: z
    .string()
    .transform((v) => v.normalize("NFC").trim())
    .pipe(
      z
        .string()
        .min(1, { message: "Vui lòng nhập lý do từ chối." })
        .max(200, { message: "Lý do từ chối tối đa 200 ký tự." }),
    ),
});
