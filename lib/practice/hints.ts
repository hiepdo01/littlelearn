import type { QuestionPayload } from "@/lib/contracts";

function readPayloadText(payload: QuestionPayload): string {
  const text = (payload as { text?: unknown }).text;
  return typeof text === "string" ? text : "";
}

/**
 * Derives the Vietnamese hint for a question from `skillCode` + `payload` (SRS 5.3).
 * Used both on wrong attempt 1 and when reloading an in-progress session.
 */
export function getHintForQuestion(
  skillCode: string,
  payload: QuestionPayload,
): string {
  const text = readPayloadText(payload);

  switch (skillCode) {
    case "g3-add":
      return "Cộng từ phải sang trái, đừng quên số nhớ";
    case "g3-sub":
      return "Trừ từ phải sang trái, đừng quên số nhớ";
    case "g3-mul-table": {
      const match = /^(\d+)\s*×\s*(\d+)$/.exec(text);
      const a = match?.[1] ?? "";
      return a
        ? `Đọc lại bảng nhân ${a} nhé`
        : "Đọc lại bảng nhân tương ứng nhé";
    }
    case "g3-div-table": {
      const match = /^([\d\s]+)\s*:\s*(\d+)$/.exec(text);
      const n = match?.[1]?.trim() ?? "";
      const d = match?.[2] ?? "";
      return n && d
        ? `${d} nhân mấy thì được ${n}?`
        : "Số chia nhân mấy thì được số bị chia?";
    }
    case "g3-mul-1digit":
      return "Nhân từ phải sang trái, cộng thêm số nhớ";
    case "g3-div-1digit":
      return "Chia lần lượt từ trái sang phải";
    case "g3-div-rem":
      return "Số dư luôn bé hơn số chia";
    case "g3-expr":
      return "Nhân chia trước, cộng trừ sau";
    default:
      return "Con tính cẩn thận lại một lần nữa nhé";
  }
}
