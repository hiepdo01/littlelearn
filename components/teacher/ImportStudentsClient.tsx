"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ChangeEvent } from "react";
import { readSheet } from "read-excel-file/browser";
import type { CreatedStudentCard } from "@/lib/contracts";
import { MAX_IMPORT_FILE_BYTES, MAX_IMPORT_STUDENTS } from "@/lib/contracts";
import {
  buildImportPreview,
  extractNamesFromSheetRows,
  normalizeImportName,
} from "@/lib/excel/parse-names";
import { StudentLoginCards } from "./StudentLoginCards";

type ImportStudentsClientProps = {
  classId: string;
  existingNames: string[];
};

export function ImportStudentsClient({
  classId,
  existingNames,
}: ImportStudentsClientProps) {
  const router = useRouter();
  const [rawNames, setRawNames] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [confirmDuplicates, setConfirmDuplicates] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [issuedCards, setIssuedCards] = useState<CreatedStudentCard[]>([]);

  const preview = useMemo(
    () => buildImportPreview(rawNames, existingNames),
    [rawNames, existingNames],
  );

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setFileError(null);
    setSaveError(null);
    setConfirmDuplicates(false);
    setIssuedCards([]);

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setFileError("Vui lòng chọn file Excel định dạng .xlsx.");
      return;
    }
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setFileError("Dung lượng file vượt quá giới hạn 1 MB.");
      return;
    }

    setReading(true);
    try {
      // Read sheet 1 directly in the browser — only confirmed names are uploaded (SRS FR-07).
      const sheetRows = await readSheet(file);
      const extracted = extractNamesFromSheetRows(sheetRows);
      if (extracted.length === 0) {
        setFileError("Không tìm thấy họ tên nào ở cột A của sheet đầu.");
        setRawNames([]);
        setFileName(null);
        return;
      }
      setFileName(file.name);
      setRawNames(extracted);
    } catch {
      setFileError("Không đọc được file Excel. Vui lòng kiểm tra file mẫu.");
      setRawNames([]);
      setFileName(null);
    } finally {
      setReading(false);
    }
  }

  function handleEditRow(index: number, nextValue: string) {
    setRawNames((prev) => prev.map((v, i) => (i === index ? nextValue : v)));
    setConfirmDuplicates(false);
  }

  function handleRemoveRow(index: number) {
    setRawNames((prev) => prev.filter((_, i) => i !== index));
    setConfirmDuplicates(false);
  }

  const canSave =
    !saving &&
    preview.rows.length > 0 &&
    !preview.hasErrors &&
    !preview.tooMany &&
    (!preview.hasWarnings || confirmDuplicates);

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    setSaveError(null);
    try {
      const names = preview.rows.map((r) => normalizeImportName(r.normalized));
      const response = await fetch(`/api/classes/${classId}/students`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names }),
      });
      const data = (await response.json()) as {
        students?: CreatedStudentCard[];
        error?: { message?: string };
      };
      if (!response.ok || !data.students) {
        setSaveError(data.error?.message ?? "Chưa lưu được danh sách học sinh.");
        return;
      }
      setIssuedCards(data.students);
      setRawNames([]);
      setFileName(null);
      router.refresh();
    } catch {
      setSaveError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="no-print rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-extrabold text-slate-900">
          Bước 1: Tải file mẫu và chọn danh sách (.xlsx)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Đọc trực tiếp trên trình duyệt (tối đa 1 MB, sheet đầu, tối đa{" "}
          {MAX_IMPORT_STUDENTS} học sinh, cột A tiêu đề <strong>Họ và tên</strong>).
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href="/templates/mau-danh-sach-hoc-sinh.xlsx"
            download
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-sky-300 bg-sky-50 px-5 text-sm font-bold text-sky-900 hover:bg-sky-100"
          >
            ⬇ Tải file Excel mẫu
          </a>

          <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl bg-sky-600 px-5 text-sm font-bold text-white hover:bg-sky-700">
            <span>{reading ? "Đang đọc file..." : "📤 Chọn file .xlsx"}</span>
            <input
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => void handleFileChange(e)}
              disabled={reading || saving}
              className="sr-only"
            />
          </label>
        </div>

        {fileName && (
          <p className="mt-3 text-sm font-semibold text-slate-700">
            Đã chọn file: <span className="font-bold">{fileName}</span> (
            {preview.rows.length} dòng)
          </p>
        )}

        {fileError && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-orange-300 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-950"
          >
            {fileError}
          </p>
        )}
      </section>

      {preview.rows.length > 0 && (
        <section className="no-print rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-900">
              Bước 2: Xem trước và chỉnh sửa ({preview.rows.length} học sinh)
            </h2>
            <button
              type="button"
              onClick={() => {
                setRawNames([]);
                setFileName(null);
                setConfirmDuplicates(false);
              }}
              className="min-h-[48px] rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Xóa danh sách
            </button>
          </div>

          {preview.tooMany && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-orange-300 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-950"
            >
              File có {preview.rows.length} học sinh, vượt giới hạn tối đa{" "}
              {MAX_IMPORT_STUDENTS}. Vui lòng xóa bớt dòng.
            </p>
          )}

          {preview.hasErrors && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-orange-300 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-950"
            >
              Có dòng bị lỗi độ dài tên (cần 2–60 ký tự). Vui lòng sửa hoặc xóa
              trước khi lưu.
            </p>
          )}

          <ul className="mt-4 space-y-2">
            {preview.rows.map((row, idx) => (
              <li
                key={idx}
                className={`rounded-2xl border p-3 ${
                  row.error
                    ? "border-orange-400 bg-orange-50"
                    : row.warning
                      ? "border-amber-300 bg-amber-50"
                      : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-7 text-sm font-bold text-slate-500">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={rawNames[idx] ?? ""}
                    onChange={(e) => handleEditRow(idx, e.target.value)}
                    aria-label={`Họ và tên dòng ${idx + 1}`}
                    className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveRow(idx)}
                    className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Bỏ
                  </button>
                </div>
                {row.error && (
                  <p className="mt-1.5 pl-9 text-sm font-semibold text-orange-950">
                    ⚠️ Lỗi: {row.error}
                  </p>
                )}
                {!row.error && row.warning && (
                  <p className="mt-1.5 pl-9 text-sm font-semibold text-amber-950">
                    ⚠ Cảnh báo: {row.warning}
                  </p>
                )}
              </li>
            ))}
          </ul>

          {preview.hasWarnings && !preview.hasErrors && (
            <label className="mt-4 flex min-h-[48px] cursor-pointer items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950">
              <input
                type="checkbox"
                checked={confirmDuplicates}
                onChange={(e) => setConfirmDuplicates(e.target.checked)}
                className="h-5 w-5 accent-sky-600"
              />
              <span>
                Tôi xác nhận vẫn lưu các tên bị cảnh báo trùng (hệ thống sẽ tự
                thêm số vào tên đăng nhập để không trùng).
              </span>
            </label>
          )}

          {saveError && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-orange-300 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-950"
            >
              {saveError}
            </p>
          )}

          <div className="mt-5">
            <button
              type="button"
              disabled={!canSave}
              onClick={() => void handleSave()}
              className="min-h-[52px] w-full rounded-2xl bg-sky-600 px-6 text-base font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {saving
                ? "Đang lưu danh sách..."
                : `Lưu ${preview.rows.length} học sinh`}
            </button>
          </div>
        </section>
      )}

      <StudentLoginCards cards={issuedCards} />
    </div>
  );
}
