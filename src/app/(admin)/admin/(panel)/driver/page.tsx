import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarOff, ChevronDown, UserCheck } from "lucide-react";
import { removeDriverOff } from "@/app/actions/fleet";
import { DriverForm, DriverOffForm } from "@/components/fleet-forms";
import { SubmitButton } from "@/components/forms";
import { Badge, Card, EmptyState, PageHeader, SectionTitle, Skeleton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { driverUsage, fleetToday, listDriverOffs, listDrivers } from "@/lib/fleet";
import { formatDateRange, formatMonth, shiftMonth, dayRange, startOfWibDay, todayWib } from "@/lib/time";

export const metadata: Metadata = { title: "Driver", robots: { index: false } };

export default function Page() {
  return (
    <>
      <PageHeader title="Driver" description="Kelola driver kantor dan tanggal mereka tidak bisa bertugas. Driver dipilih pegawai saat mengajukan dan dipastikan saat persetujuan." />
      <Suspense fallback={<Skeleton className="h-[600px]" />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  await requireAdmin();
  const today = todayWib();
  const month = today.slice(0, 7);
  const [all, fleet, offs, usage] = await Promise.all([
    listDrivers({ includeInactive: true }),
    fleetToday(today),
    listDriverOffs(today),
    driverUsage(startOfWibDay(`${month}-01`), startOfWibDay(`${shiftMonth(month, 1)}-01`)),
  ]);
  const now = new Map(fleet.drivers.map((d) => [d.driver.id, d]));
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
      <Card>
        <SectionTitle title="Daftar driver" description={`Jumlah tugas dihitung untuk ${formatMonth(month)}.`} />
        {all.length === 0 && <EmptyState icon={<UserCheck />} title="Belum ada driver">Tambahkan driver agar bisa dipilih pada formulir pengajuan.</EmptyState>}
        <ul className="divide-y divide-slate-100">
          {all.map((d) => {
            const s = now.get(d.id);
            return (
              <li key={d.id}>
                <details className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{d.name}</p>
                      <p className="truncate text-sm text-slate-500">{[d.phone, `${usage.get(d.id) ?? 0} tugas`].filter(Boolean).join(" · ")}</p>
                    </div>
                    {!d.active ? <Badge>Nonaktif</Badge> : s?.trip ? <Badge tone="warn">Bertugas</Badge> : s?.off ? <Badge>Tidak tersedia</Badge> : <Badge tone="ok">Siap</Badge>}
                    <ChevronDown className="size-4 shrink-0 text-slate-500 transition group-open:rotate-180" />
                  </summary>
                  <div className="mb-4 rounded-2xl bg-slate-50 p-4"><DriverForm driver={d} /></div>
                </details>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 border-t border-slate-200 pt-6">
          <h3 className="mb-3 font-bold">Tambah driver</h3>
          <DriverForm key={all.length} />
        </div>
      </Card>

      <Card>
        <SectionTitle title="Tidak tersedia" description="Cuti, sakit, atau tugas lain." />
        <DriverOffForm key={offs.length} today={today} drivers={all.filter((d) => d.active)} />
        {offs.length > 0 && (
          <ul className="mt-6 divide-y divide-slate-100 border-t border-slate-200">
            {offs.map((o) => {
              const r = dayRange(o.startDate, o.endDate)!;
              return (
                <li key={o.id} className="flex items-center gap-3 py-3">
                  <CalendarOff className="size-5 shrink-0 text-slate-500" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold">{all.find((d) => d.id === o.driverId)?.name}, {o.reason}</p>
                    <p className="text-slate-500">{formatDateRange(r.startAt, r.endAt)}</p>
                  </div>
                  <form action={removeDriverOff}>
                    <input type="hidden" name="id" value={o.id} />
                    <SubmitButton variant="ghost" className="text-rose-700">Hapus</SubmitButton>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
