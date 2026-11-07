import ExcelJS from "exceljs";
import { getAdmin } from "@/lib/auth";
import { adminListComplaints } from "@/lib/complaints";
import { COMPLAINT_STATUS_LABEL, COMPLAINT_THEME_LABEL, OFFICE_NAME, type ComplaintStatus } from "@/lib/constants";
import { formatShortDate, formatTime, startOfWibDay, todayWib } from "@/lib/time";

/** All complaints as .xlsx (confidential reporters stay masked). */
export async function GET() {
  if (!(await getAdmin())) return new Response("Not found", { status: 404 });
  const rows = await adminListComplaints({ status: "semua" });
  const wb = new ExcelJS.Workbook();
  wb.creator = `Subbagian Umum ${OFFICE_NAME}`;
  const ws = wb.addWorksheet("Pengaduan", { pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 } });
  const cols = [
    ["No", 5], ["Kode", 16], ["Tanggal Masuk", 14], ["Tema", 24], ["Perihal", 30], ["Uraian", 50], ["Tanggal Kejadian", 14],
    ["Layanan / Lokasi", 22], ["Pelapor", 22], ["Unit", 22], ["Status", 18], ["Tanggapan", 45], ["Ditanggapi", 18],
  ] as const;
  [`Subbagian Umum ${OFFICE_NAME}`, "Rekapitulasi Pengaduan Internal", `Dicetak: ${formatShortDate(new Date())} ${formatTime(new Date())} WIB`].forEach((t, i) => {
    ws.getRow(i + 1).getCell(1).value = t;
    ws.getRow(i + 1).getCell(1).font = i === 1 ? { bold: true, size: 14, color: { argb: "FF1E3A8A" } } : { size: 10, color: { argb: "FF475569" } };
    ws.mergeCells(i + 1, 1, i + 1, cols.length);
  });
  const head = ws.getRow(5);
  cols.forEach(([label, width], i) => {
    ws.getColumn(i + 1).width = width;
    const c = head.getCell(i + 1);
    c.value = label;
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } };
    c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  });
  head.height = 30;
  rows.forEach((c, i) => {
    const r = ws.getRow(6 + i);
    [
      i + 1,
      c.code,
      formatShortDate(c.createdAt),
      c.theme === "lainnya" ? `Lainnya: ${c.themeOther ?? ""}` : (COMPLAINT_THEME_LABEL[c.theme] ?? c.theme),
      c.subject,
      c.description,
      c.incidentDate ? formatShortDate(startOfWibDay(c.incidentDate)) : "-",
      c.location ?? "-",
      c.confidential ? "Dirahasiakan" : c.reporterName,
      c.confidential ? "Dirahasiakan" : c.unit,
      COMPLAINT_STATUS_LABEL[c.status as ComplaintStatus] ?? c.status,
      c.response ?? "",
      c.respondedAt ? `${c.respondedBy ?? ""} · ${formatShortDate(c.respondedAt)}` : "-",
    ].forEach((v, j) => {
      const cell = r.getCell(j + 1);
      cell.value = v;
      cell.alignment = { vertical: "top", wrapText: true };
      cell.border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
    });
  });
  ws.views = [{ state: "frozen", ySplit: 5 }];
  ws.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5 + rows.length, column: cols.length } };
  const buf = await wb.xlsx.writeBuffer();
  return new Response(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Rekap-Pengaduan_${todayWib()}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
