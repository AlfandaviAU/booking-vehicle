import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { AlertTriangle, ArrowRight, Car, Clock, Hourglass, KeyRound, MessageSquareWarning, Siren, Wrench } from "lucide-react";
import type { Booking } from "@/db/schema";
import { DriverList, VehicleList } from "@/components/readiness";
import { Card, LinkButton, PageHeader, SectionTitle, Skeleton, Stat, cn } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { dashboardData, returnsToCheckCount, unreturnedCount } from "@/lib/data";
import { countOpenReports, fleetToday, maintenanceQueue } from "@/lib/fleet";
import { countComplaintsByStatus } from "@/lib/complaints";
import { addDays, formatRange, formatShortDate, startOfWibDay, todayWib } from "@/lib/time";

export const metadata: Metadata = { title: "Dashboard Admin", robots: { index: false } };

export default function AdminDashboard() {
  return (
    <>
      <PageHeader title="Dasbor" description="Ringkasan peminjaman kendaraan, pengembalian, dan pengaduan internal." actions={<LinkButton href="/admin/sumber-daya"><Car className="size-4" /> Kelola armada</LinkButton>} />
      <Suspense fallback={<Skeleton className="h-[800px]" />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  await requireAdmin();
  await connection();
  const now = new Date();
  const today = todayWib(now);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const from = startOfWibDay(today);
  const to = startOfWibDay(addDays(today, 7));
  const [{ allResources, active, pending, counts }, unreturned, toCheck, complaintCounts, reportCounts, queue, fleet] = await Promise.all([
    dashboardData(from, to),
    unreturnedCount(),
    returnsToCheckCount(),
    countComplaintsByStatus(),
    countOpenReports(),
    maintenanceQueue(),
    fleetToday(today),
  ]);
  const openReports = (reportCounts.baru ?? 0) + (reportCounts.ditangani ?? 0);
  const resources = allResources.filter((r) => r.active);

  const byResource = new Map<number, Booking[]>();
  for (const b of active) byResource.set(b.resourceId, [...(byResource.get(b.resourceId) ?? []), b]);

  const todayEnd = startOfWibDay(addDays(today, 1));
  const inUse = resources.filter((r) => (byResource.get(r.id) ?? []).some((b) => b.startAt < todayEnd && b.endAt > from));

  const conflictsFor = (b: Booking) =>
    (byResource.get(b.resourceId) ?? []).some((a) => a.startAt < b.endAt && a.endAt > b.startAt);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <Stat icon={<Hourglass />} label="Menunggu persetujuan" value={counts.menunggu ?? 0} tone={counts.menunggu ? "warn" : "neutral"} href="/admin/pengajuan?status=menunggu" />
        <Stat icon={<Siren />} label="Kendala lapangan" value={openReports} tone={openReports ? "bad" : "neutral"} href="/admin/kendala" />
        <Stat icon={<Wrench />} label="Perlu tindak lanjut" value={queue.returns.length + queue.reports.length} tone={queue.returns.length + queue.reports.length ? "warn" : "neutral"} href="/admin/pemeliharaan" />
        <Stat icon={<Clock />} label="Dipakai hari ini" value={`${inUse.length}/${resources.length}`} tone="info" href="/admin/kalender" />
        <Stat icon={<KeyRound />} label="Belum dikembalikan" value={unreturned} tone={unreturned ? "warn" : "neutral"} href="/admin/rekap" />
        <Stat icon={<MessageSquareWarning />} label="Pengaduan baru" value={complaintCounts.diterima ?? 0} tone={complaintCounts.diterima ? "warn" : "neutral"} href="/admin/pengaduan?status=diterima" />
      </div>

      {toCheck > 0 && (
        <Link href="/admin/pengajuan?status=pengembalian" className="flex min-h-14 items-center gap-3 rounded-2xl bg-gold-soft px-5 py-3 font-semibold hover:brightness-[0.98]">
          <KeyRound className="size-5 shrink-0" />
          <span className="flex-1">{toCheck} pengembalian menunggu persetujuan Anda</span>
          <ArrowRight className="size-5 shrink-0" />
        </Link>
      )}

      {/* Pending queue */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Menunggu Persetujuan</h2>
          <Link href="/admin/pengajuan?status=menunggu" className="flex min-h-10 items-center gap-1 text-sm text-brand-800 hover:underline">
            Semua <ArrowRight className="size-4" />
          </Link>
        </div>
        {pending.length === 0 ? (
          <p className="text-sm text-slate-500">Tidak ada pengajuan yang menunggu.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {pending.slice(0, 8).map(({ booking: b, resource: r }) => (
              <li key={b.id}>
                <Link href={`/admin/pengajuan/${b.id}`} className="-mx-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg px-2 py-3 hover:bg-slate-50">
                  <Car className="size-5 text-brand-800" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{b.destination ?? b.activity}</p>
                    <p className="truncate text-sm text-slate-500">
                      {b.employeeName} · {b.unit} · <span className="font-medium text-slate-700">{r.name}</span> · {b.activity}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="text-slate-700">{formatRange(b.startAt, b.endAt)}</p>
                    {b.endAt < now ? (
                      <p className="text-xs text-rose-600">Waktu sudah lewat</p>
                    ) : conflictsFor(b) ? (
                      <p className="flex items-center justify-end gap-1 text-xs text-rose-600">
                        <AlertTriangle className="size-3" /> Bentrok — perlu dialihkan
                      </p>
                    ) : (
                      <p className="text-xs text-emerald-700">Tersedia</p>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Card>
          <SectionTitle title="Kesiapan kendaraan hari ini" action={<Link href="/admin/sumber-daya" className="-my-2 inline-flex min-h-11 items-center text-sm font-semibold text-brand-800 hover:underline">Kelola</Link>} />
          <VehicleList admin vehicles={fleet.vehicles} />
        </Card>
        <Card>
          <SectionTitle title="Kesiapan driver hari ini" action={<Link href="/admin/driver" className="-my-2 inline-flex min-h-11 items-center text-sm font-semibold text-brand-800 hover:underline">Kelola</Link>} />
          <DriverList drivers={fleet.drivers} />
        </Card>
      </div>

      {/* 7-day matrix */}
      <Card flush className="overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-2 p-5 pb-3 sm:p-6 sm:pb-3">
          <div>
            <h2 className="text-lg font-semibold">Ketersediaan 7 Hari ke Depan</h2>
            <p className="text-sm text-slate-500">Klik nama peminjam untuk membuka pengajuan.</p>
          </div>
          <Legend />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-left text-xs text-slate-500">
                <th className="sticky left-0 z-10 w-48 bg-slate-50 px-4 py-2 font-medium">Kendaraan</th>
                {days.map((d) => {
                  const dow = new Date(`${d}T00:00:00Z`).getUTCDay();
                  return (
                    <th key={d} className={cn("px-2 py-2 font-medium", (dow === 0 || dow === 6) && "text-rose-500")}>
                      {d === today ? "Hari ini" : new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`))}
                      <span className="block font-normal">{formatShortDate(startOfWibDay(d)).replace(/ \d{4}$/, "")}</span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {resources.map((r) => (
                <tr key={r.id} className="border-b border-slate-100">
                  <th className="sticky left-0 z-10 bg-white px-4 py-2 text-left font-medium">
                    <span className="flex items-center gap-2">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
                      <span className="truncate">{r.name}</span>
                    </span>
                    {r.detail && <span className="block pl-4.5 text-xs font-normal text-slate-500">{r.detail}</span>}
                  </th>
                  {days.map((d) => (
                    <DayCell key={d} day={d} bookings={byResource.get(r.id) ?? []} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function DayCell({ day, bookings }: { day: string; bookings: Booking[] }) {
  const dayStart = startOfWibDay(day);
  const dayEnd = startOfWibDay(addDays(day, 1));
  const list = bookings.filter((b) => b.startAt < dayEnd && b.endAt > dayStart);
  const blocked = list.some((b) => b.isBlock);
  const bg = blocked ? "bg-slate-600 text-white" : list.length ? "bg-amber-50" : "bg-emerald-50/60";

  return (
    <td className={cn("h-16 border-l border-slate-100 px-2 py-1.5 align-top", bg)}>
      {list.length === 0 ? (
        <span className="text-xs text-emerald-700">Tersedia</span>
      ) : (
        <ul className="space-y-0.5">
          {list.slice(0, 2).map((b) => (
            <li key={b.id} className="truncate text-xs" title={b.isBlock ? b.activity : `${b.employeeName} · ${b.destination ?? ""}`}>
              <Link href={`/admin/pengajuan/${b.id}`} className={cn("font-medium hover:underline", b.isBlock ? "text-white" : "text-amber-900")}>
                {b.isBlock ? "Tidak tersedia" : b.employeeName}
              </Link>
            </li>
          ))}
          {list.length > 2 && <li className="text-xs text-slate-500">+{list.length - 2}</li>}
        </ul>
      )}
    </td>
  );
}

function Legend() {
  const items = [
    ["bg-emerald-50 ring-1 ring-emerald-200", "Tersedia"],
    ["bg-amber-100", "Dipakai"],
    ["bg-slate-600", "Tidak tersedia"],
  ];
  return (
    <div className="flex flex-wrap gap-3 text-xs text-slate-600">
      {items.map(([c, l]) => (
        <span key={l} className="flex items-center gap-1.5">
          <span className={cn("size-3 rounded", c)} /> {l}
        </span>
      ))}
    </div>
  );
}
