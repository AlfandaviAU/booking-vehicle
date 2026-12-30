import type { Booking, Driver, Resource } from "@/db/schema";
import { NATURE_LABEL, TYPE_LABEL } from "@/lib/constants";
import { formatRange, formatShortDate, formatTime } from "@/lib/time";
import { StatusBadge } from "./ui";

export function BookingDetail({
  booking: b,
  resource,
  requested,
  driver,
  showEmail = true,
}: {
  booking: Booking;
  resource: Resource;
  requested?: Resource | null;
  driver?: Driver | null;
  showEmail?: boolean;
}) {
  const isRoom = b.type === "ruangan";
  const rows: [string, React.ReactNode][] = [
    ["Kode", <span key="c" className="font-mono">{b.code}</span>],
    ["Status", <StatusBadge key="s" status={b.status} />],
    ["Jenis", TYPE_LABEL[b.type]],
    [
      isRoom ? "Ruang Rapat" : "Kendaraan",
      <span key="r">
        {resource.name}
        {resource.detail && <span className="text-slate-500"> · {resource.detail}</span>}
        {requested && requested.id !== resource.id && (
          <span className="block text-xs text-sky-700">Diajukan: {requested.name} (dialihkan)</span>
        )}
      </span>,
    ],
    ["Tanggal Peminjaman", formatRange(b.startAt, b.endAt)],
  ];
  if (!b.isBlock) {
    rows.push(["Nama Pegawai", b.employeeName], ["Unit", b.unit]);
    if (showEmail) rows.push(["Email", b.email]);
  }
  rows.push([b.isBlock ? "Alasan" : isRoom ? "Nama Kegiatan" : "Nomor Dasar Penugasan", b.activity]);
  if (b.destination) rows.push(["Tujuan", b.destination]);
  if (!b.isBlock) rows.push([isRoom ? "Estimasi Peserta" : "Jumlah Penumpang", `${b.participants} orang`]);
  if (b.needDriver !== null && !isRoom && !b.isBlock) rows.push(["Driver", b.needDriver || driver ? <DriverLine key="d" driver={driver} status={b.status} /> : "Menyetir sendiri"]);
  if (b.nature)
    rows.push(["Sifat Kegiatan", b.nature === "lainnya" ? `Lainnya: ${b.natureOther ?? "-"}` : NATURE_LABEL[b.nature]]);
  if (b.notes) rows.push(["Catatan", b.notes]);
  if (b.adminNote) rows.push(["Catatan Subbag Umum", <span key="n" className="font-medium">{b.adminNote}</span>]);
  rows.push([
    "Diajukan",
    `${formatShortDate(b.createdAt)} ${formatTime(b.createdAt)} WIB`,
  ]);
  if (b.decidedAt) rows.push(["Diproses", `${formatShortDate(b.decidedAt)} ${formatTime(b.decidedAt)} WIB`]);

  return (
    <dl className="divide-y divide-slate-100">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
          <dt className="text-sm text-slate-500">{k}</dt>
          <dd className="text-sm text-slate-900">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function DriverLine({ driver, status }: { driver?: Driver | null; status: Booking["status"] }) {
  if (!driver) return <span className="text-slate-500">Perlu driver, belum ditentukan</span>;
  const confirmed = status === "disetujui" || status === "dialihkan";
  return (
    <>
      {driver.name}
      {confirmed ? (
        driver.phone && <a href={`tel:${driver.phone.replace(/[^\d+]/g, "")}`} className="ml-2 font-semibold text-brand-800 underline underline-offset-2">{driver.phone}</a>
      ) : (
        <span className="text-slate-500"> (diminta)</span>
      )}
    </>
  );
}
