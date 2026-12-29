import { mkdir } from "node:fs/promises";
import path from "node:path";
import writeXlsxFile from "write-excel-file/node";

async function main() {
  const outDir = path.resolve("public/templates");
  await mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "mau-danh-sach-hoc-sinh.xlsx");

  const rows = [
    [{ value: "Họ và tên", fontWeight: "bold" as const }],
    [{ value: "Nguyễn Gia Bình" }],
    [{ value: "Trần Ngọc Diệp" }],
    [{ value: "Lê Hoàng Khang" }],
  ];

  await writeXlsxFile(rows, { columns: [{ width: 32 }] }).toFile(outPath);
  console.log(`Generated Excel template: ${outPath}`);
}

main().catch((error) => {
  console.error("Failed to generate Excel template:", error);
  process.exit(1);
});
