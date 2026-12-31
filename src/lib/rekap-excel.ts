import "server-only";
import ExcelJS from "exceljs";
import { CLEANLINESS_LABEL, ISSUE_LABEL, OFFICE_NAME, STATUS_LABEL } from "./constants";
import type { buildRecap } from "./rekap";
import { daysWithin, formatDate, formatShortDate, formatTime, lastDay, startOfWibDay } from "./time";

type Recap = Awaited<ReturnType<typeof buildRecap>>;

const NAVY = "FF1A2445";
const BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

const d = (iso: string) => formatShortDate(startOfWibDay(iso));

/** Title block shared by every sheet. Returns the next free row number. */
function header(ws: ExcelJS.Worksheet, title: string, period: string, cols: number) {
  const lines: [string, Partial<ExcelJS.Font>][] = [
    [`Subbagian Umum ${OFFICE_NAME}`, { bold: true, size: 11, color: { argb: "FF475569" } }],
    [title, { bold: true, size: 14, color: { argb: NAVY } }],
    [`Periode: ${period}`, { size: 11 }],
    [`Dicetak: ${formatShortDate(new Date())} ${formatTime(new Date())} WIB`, { size: 9, italic: true, color: { argb: "FF64748B" } }],
  ];
  lines.forEach(([text, font], i) => {
    const row = ws.getRow(i + 1);
    row.getCell(1).value = text;
    row.getCell(1).font = font;
    ws.mergeCells(i + 1, 1, i + 1, cols);
  });
  return lines.length + 2;
}

function table(ws: ExcelJS.Worksheet, startRow: number, headers: { label: string; width: number }[], rows: (string | number)[][]) {
  headers.forEach((h, i) => (ws.getColumn(i + 1).width = h.width));
  const head = ws.getRow(startRow);
  headers.forEach((h, i) => {
    const c = head.getCell(i + 1);
    c.value = h.label;
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    c.border = BORDER;
  });
  head.height = 32;
  rows.forEach((values, r) => {
    const row = ws.getRow(startRow + 1 + r);
    values.forEach((v, i) => {
      const c = row.getCell(i + 1);
      c.value = v;
      c.border = BORDER;
      c.alignment = { vertical: "top", wrapText: true, horizontal: typeof v === "number" ? "center" : "left" };
      if (r % 2 === 1) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
    });
  });
  ws.views = [{ state: "frozen", ySplit: startRow }];
  ws.autoFilter = { from: { row: startRow, column: 1 }, to: { row: startRow + rows.length, column: headers.length } };
  return startRow + rows.length + 1;
}

export async function recapWorkbook(recap: Recap, filter: { from: string; to: string }) {
  const wb = new ExcelJS.Workbook();
  wb.creator = `Subbagian Umum ${OFFICE_NAME}`;
  wb.created = new Date();
  const period = filter.from === filter.to ? formatDate(startOfWibDay(filter.from)) : `${d(filter.from)} s.d. ${d(filter.to)}`;
  const page: Partial<ExcelJS.PageSetup> = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };

  /* Sheet 1: per vehicle */
  const s1 = wb.addWorksheet("Rekap per Kendaraan", { pageSetup: page });
  const h1 = [
    { label: "No", width: 5 },
    { label: "Kendaraan", width: 26 },
    { label: "Nomor Polisi", width: 15 },
    { label: "Jumlah Peminjaman", width: 13 },
    { label: "Hari Pemakaian", width: 11 },
    { label: "Sudah Dikembalikan", width: 13 },
    { label: "Belum Dikembalikan", width: 13 },
    { label: "Perlu Perbaikan", width: 12 },
    { label: "Kebersihan Kurang", width: 12 },
    { label: "Rem Kurang Pakem", width: 12 },
    { label: "AC Tidak Dingin", width: 12 },
    { label: "Kendala Lain", width: 11 },
  ];
  let row = header(s1, "Rekapitulasi Peminjaman Kendaraan Dinas Operasional", period, h1.length);
  const v = recap.vehicles;
  row = table(
    s1,
    row,
    h1,
    v.map((x, i) => [i + 1, x.resource.name, x.resource.detail ?? "-", x.trips, x.days, x.returned, x.notReturned, x.needsRepair, x.dirty, x.rem, x.ac, x.other]),
  );
  const total = s1.getRow(row);
  const sum = (k: keyof (typeof v)[number]) => v.reduce((a, x) => a + (x[k] as number), 0);
  ["", "JUMLAH", "", sum("trips"), sum("days"), sum("returned"), sum("notReturned"), sum("needsRepair"), sum("dirty"), sum("rem"), sum("ac"), sum("other")].forEach(
    (val, i) => {
      const c = total.getCell(i + 1);
      c.value = val;
      c.font = { bold: true };
      c.border = BORDER;
      c.alignment = { horizontal: i < 3 ? "left" : "center" };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };
    },
  );
  const t = recap.totals;
  const notes = [
    `Total pengajuan: ${t.requests} (disetujui ${t.approved}, menunggu ${t.pending}, ditolak ${t.rejected}, dibatalkan ${t.cancelled})`,
    "Hari pemakaian dihitung dari peminjaman yang disetujui, dalam periode laporan.",
  ];
  notes.forEach((n, i) => {
    const c = s1.getRow(row + 2 + i).getCell(1);
    c.value = n;
    c.font = { size: 9, italic: true, color: { argb: "FF64748B" } };
  });

  /* Sheet 2: every request with its return report */
  const s2 = wb.addWorksheet("Detail Peminjaman", { pageSetup: page });
  const h2 = [
    { label: "No", width: 5 },
    { label: "Kode", width: 16 },
    { label: "Tanggal Mulai", width: 14 },
    { label: "Tanggal Selesai", width: 14 },
    { label: "Lama (hari)", width: 8 },
    { label: "Nama Pegawai", width: 22 },
    { label: "Unit", width: 22 },
    { label: "Nomor Dasar Penugasan", width: 24 },
    { label: "Tujuan", width: 24 },
    { label: "Penumpang", width: 10 },
    { label: "Driver", width: 18 },
    { label: "Kendaraan", width: 20 },
    { label: "Nomor Polisi", width: 13 },
    { label: "Status", width: 14 },
    { label: "Dikembalikan Oleh", width: 20 },
    { label: "Tanggal Pengembalian", width: 14 },
    { label: "Kebersihan", width: 14 },
    { label: "Perlu Perbaikan", width: 10 },
    { label: "Penilaian (1-5)", width: 10 },
    { label: "Kendala Selama Pemakaian", width: 24 },
    { label: "Keterangan", width: 30 },
  ];
  row = header(s2, "Detail Peminjaman & Pengembalian Kendaraan Dinas", period, h2.length);
  table(
    s2,
    row,
    h2,
    recap.rows.map(({ booking: b, resource: r, ret, driverName }, i) => {
      const end = lastDay(b.endAt);
      const days = daysWithin(b.startAt, b.endAt, b.startAt, b.endAt);
      return [
        i + 1,
        b.code,
        formatShortDate(b.startAt),
        formatShortDate(startOfWibDay(end)),
        days,
        b.employeeName,
        b.unit,
        b.activity,
        b.destination ?? "-",
        b.participants,
        driverName ?? (b.needDriver ? "Belum ditentukan" : "Menyetir sendiri"),
        r.name,
        r.detail ?? "-",
        STATUS_LABEL[b.status],
        ret?.returnedBy ?? "-",
        ret ? d(ret.returnDate) : "-",
        ret ? (CLEANLINESS_LABEL[ret.cleanliness] ?? ret.cleanliness) : "-",
        ret ? (ret.needsRepair ? "Ya" : "Tidak") : "-",
        ret?.rating ?? "-",
        ret ? ret.issues.map((x) => ISSUE_LABEL[x] ?? x).join(", ") || "Tidak ada" : "-",
        ret?.issueNotes ?? "",
      ];
    }),
  );

  return Buffer.from(await wb.xlsx.writeBuffer());
}
