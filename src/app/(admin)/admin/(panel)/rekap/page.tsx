import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CalendarDays, CheckCircle2, Download, KeyRound, ListChecks, Wrench } from "lucide-react";
import { DateField } from "@/components/pickers";
import { Card, Field, PageHeader, Select, Skeleton, StatusBadge, cn } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { CLEANLINESS_LABEL, ISSUE_LABEL } from "@/lib/constants";
import { buildRecap, parseRecapFilter } from "@/lib/rekap";
import { formatRange, formatShortDate, startOfWibDay } from "@/lib/time";

export const metadata: Metadata = { title: "Rekapitulasi", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/admin/rekap">) {
  return (
    <>
      <PageHeader
        title="Rekapitulasi Peminjaman"
        description="Rekap pemakaian dan kondisi pengembalian kendaraan dinas per periode. Unduh dalam format Excel untuk laporan."
      />
      <Suspense fallback={<Skeleton className="h-[800px]" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/rekap">["searchParams"] }) {
  await requireAdmin();
  await connection();
  const filter = parseRecapFilter(await searchParams);
  const { rows, vehicles, totals, allVehicles, today } = await buildRecap(filter);
  const qs = new URLSearchParams({ dari: filter.from, sampai: filter.to });
  if (filter.vehicleId) qs.set("kendaraan", String(filter.vehicleId));
  const month = today.slice(0, 7);

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <form className="grid gap-3 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end" action="/admin/rekap">
          {/* key: follow the filter when it changes through a link */}
          <Field label="Dari tanggal" name="dari"><DateField key={filter.from} name="dari" today={today} defaultValue={filter.from} /></Field>
          <Field label="Sampai tanggal" name="sampai"><DateField key={filter.to} name="sampai" today={today} defaultValue={filter.to} /></Field>
          <label className="text-sm font-medium text-slate-800">
            Kendaraan
            <Select name="kendaraan" defaultValue={filter.vehicleId ? String(filter.vehicleId) : ""} className="mt-1.5">
              <option value="">Semua kendaraan</option>
              {allVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                  {v.detail ? ` (${v.detail})` : ""}
                </option>
              ))}
            </Select>
          </label>
          <button className="rounded-lg min-h-11 bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">Tampilkan</button>
        </form>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap gap-2 text-sm">
            <QuickLink href={`/admin/rekap?bulan=${month}`}>Bulan ini</QuickLink>
            <QuickLink href={`/admin/rekap?dari=${month.slice(0, 4)}-01-01&sampai=${month.slice(0, 4)}-12-31`}>Tahun ini</QuickLink>
          </div>
          <a
            href={`/admin/rekap/excel?${qs}`}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Download className="size-4" /> Unduh Excel (.xlsx)
          </a>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat icon={ListChecks} label="Total pengajuan" value={totals.requests} sub={`${totals.pending} menunggu · ${totals.rejected} ditolak`} />
        <Stat icon={CheckCircle2} label="Disetujui" value={totals.approved} sub={`${totals.cancelled} dibatalkan`} tone="emerald" />
        <Stat icon={CalendarDays} label="Hari pemakaian" value={totals.days} tone="blue" />
        <Stat icon={KeyRound} label="Belum dikembalikan" value={totals.notReturned} sub={`${totals.returned} sudah`} tone={totals.notReturned ? "amber" : "slate"} />
        <Stat icon={Wrench} label="Perlu perbaikan" value={totals.needsRepair} tone={totals.needsRepair ? "rose" : "slate"} />
      </div>

      <Card flush className="overflow-hidden">
        <h2 className="p-5 pb-3 text-lg font-semibold sm:p-6 sm:pb-3">Rekap per Kendaraan</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="border-y border-slate-200 bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Kendaraan</th>
                {["Peminjaman", "Hari", "Dikembalikan", "Belum kembali", "Perlu perbaikan", "Kebersihan kurang", "Rem", "AC", "Lainnya"].map((h) => (
                  <th key={h} className="px-3 py-2 text-center font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((v) => (
                <tr key={v.resource.id}>
                  <td className="px-4 py-2.5">
                    <span className="flex items-center gap-2 font-medium">
                      <span className="size-2.5 rounded-full" style={{ background: v.resource.color }} /> {v.resource.name}
                    </span>
                    {v.resource.detail && <span className="pl-4.5 text-xs text-slate-500">{v.resource.detail}</span>}
                  </td>
                  <Num v={v.trips} />
                  <Num v={v.days} />
                  <Num v={v.returned} />
                  <Num v={v.notReturned} warn />
                  <Num v={v.needsRepair} bad />
                  <Num v={v.dirty} warn />
                  <Num v={v.rem} bad />
                  <Num v={v.ac} warn />
                  <Num v={v.other} warn />
                </tr>
              ))}
              {vehicles.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-6 text-center text-slate-500">Belum ada kendaraan.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card flush className="overflow-hidden">
        <h2 className="p-5 pb-3 text-lg font-semibold sm:p-6 sm:pb-3">
          Detail Peminjaman <span className="text-sm font-normal text-slate-500">({rows.length})</span>
        </h2>
        {rows.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-slate-500">Tidak ada pengajuan pada periode ini.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-sm">
              <thead className="border-y border-slate-200 bg-slate-50 text-left text-xs text-slate-500">
                <tr>
                  {["Tanggal", "Pegawai", "Dasar Penugasan / Tujuan", "Kendaraan", "Status", "Pengembalian"].map((h) => (
                    <th key={h} className="px-4 py-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {rows.map(({ booking: b, resource: r, ret, driverName }) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <Link href={`/admin/pengajuan/${b.id}`} className="font-mono text-xs text-brand-800 hover:underline">{b.code}</Link>
                      <p className="text-xs text-slate-600">{formatRange(b.startAt, b.endAt)}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{b.employeeName}</p>
                      <p className="text-xs text-slate-500">{b.unit}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <p>{b.activity}</p>
                      <p className="text-xs text-slate-500">{b.destination}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      {r.name}
                      {r.detail && <p className="text-xs text-slate-500">{r.detail}</p>}
                      {driverName && <p className="text-xs text-slate-500">Driver: {driverName}</p>}
                    </td>
                    <td className="px-4 py-2.5"><StatusBadge status={b.status} /></td>
                    <td className="px-4 py-2.5 text-xs">
                      {ret ? (
                        <>
                          <p className="font-medium text-slate-800">
                            {ret.returnedBy} · {formatShortDate(startOfWibDay(ret.returnDate))}
                          </p>
                          <p className="text-slate-600">
                            {CLEANLINESS_LABEL[ret.cleanliness]}
                            {ret.needsRepair && <span className="ml-1 font-semibold text-rose-700">· Perlu perbaikan</span>}
                          </p>
                          {ret.issues.length > 0 && <p className="text-amber-800">{ret.issues.map((i) => ISSUE_LABEL[i] ?? i).join(", ")}</p>}
                        </>
                      ) : (b.status === "disetujui" || b.status === "dialihkan") && b.startAt <= new Date() ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">Belum dikembalikan</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function QuickLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-10 items-center rounded-full px-4 text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
      {children}
    </Link>
  );
}

function Num({ v, warn, bad }: { v: number; warn?: boolean; bad?: boolean }) {
  return (
    <td className={cn("px-3 py-2.5 text-center tabular-nums", v === 0 ? "text-slate-400" : bad ? "font-semibold text-rose-700" : warn ? "font-semibold text-amber-700" : "font-medium")}>
      {v}
    </td>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  sub,
  tone = "slate",
}: {
  icon: typeof Wrench;
  label: string;
  value: number;
  sub?: string;
  tone?: "slate" | "emerald" | "blue" | "amber" | "rose";
}) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    emerald: "bg-emerald-100 text-emerald-700",
    blue: "bg-brand-100 text-brand-800",
    amber: "bg-amber-100 text-amber-700",
    rose: "bg-rose-100 text-rose-700",
  };
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <span className={cn("grid size-9 place-items-center rounded-lg", tones[tone])}>
        <Icon className="size-4" />
      </span>
      <p className="mt-3 text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}
