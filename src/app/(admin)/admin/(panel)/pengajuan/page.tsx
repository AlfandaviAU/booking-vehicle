import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Car, Search } from "lucide-react";
import type { BookingStatus } from "@/db/schema";
import { Card, Input, PageHeader, Skeleton, StatusBadge, cn } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { adminListBookings, countByStatus, returnsToCheckCount } from "@/lib/data";
import { STATUS_LABEL } from "@/lib/constants";
import { formatRange } from "@/lib/time";

export const metadata: Metadata = { title: "Pengajuan", robots: { index: false } };

type Tab = BookingStatus | "semua" | "pengembalian";
const TABS: Tab[] = ["menunggu", "pengembalian", "disetujui", "dialihkan", "ditolak", "dibatalkan", "semua"];

export default function Page({ searchParams }: PageProps<"/admin/pengajuan">) {
  return (
    <>
      <PageHeader title="Daftar Pengajuan" description="Klik pengajuan untuk menyetujui, mengalihkan, menolak, atau membatalkan." />
      <Suspense fallback={<Skeleton className="h-[600px]" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/pengajuan">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const status = (TABS as string[]).includes(str(sp.status) ?? "") ? (str(sp.status) as Tab) : "menunggu";
  const q = str(sp.q)?.trim().slice(0, 80) || undefined;

  const [rows, byStatus, toCheck] = await Promise.all([adminListBookings({ status, q }), countByStatus(), returnsToCheckCount()]);
  const counts: Partial<Record<Tab, number>> = { ...byStatus, pengembalian: toCheck };
  const qs = (s: string) => {
    const p = new URLSearchParams({ status: s });
    if (q) p.set("q", q);
    return `?${p}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-200/60 p-1">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/admin/pengajuan${qs(t)}`}
            className={cn(
              "flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm font-semibold",
              status === t ? "bg-white" : "text-slate-600 hover:text-slate-900",
            )}
          >
            {t === "semua" ? "Semua" : t === "pengembalian" ? "Cek Pengembalian" : STATUS_LABEL[t]}
            {t !== "semua" && <span className="ml-1.5 text-xs text-slate-500 tabular-nums">{counts[t] ?? 0}</span>}
          </Link>
        ))}
      </div>

      <form className="flex flex-col gap-2 sm:flex-row" action="/admin/pengajuan">
        <input type="hidden" name="status" value={status} />
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
          <Input name="q" defaultValue={q} placeholder="Cari kode, nama, email, unit, nomor dasar penugasan…" className="pl-9" />
        </div>
        <button className="rounded-lg min-h-11 bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">Terapkan</button>
      </form>

      <Card flush>
        {rows.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">Tidak ada pengajuan.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map(({ booking: b, resource: r }) => (
              <li key={b.id}>
                <Link href={`/admin/pengajuan/${b.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-slate-50 sm:px-6">
                  <Car className="size-5 shrink-0 text-brand-800" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {b.destination ?? b.activity} <span className="ml-1 font-mono text-xs font-normal text-slate-400">{b.code}</span>
                    </p>
                    <p className="truncate text-sm text-slate-500">
                      {b.employeeName} · {b.unit} · <span className="text-slate-700">{r.name}</span> · {b.activity}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 text-right">
                    <StatusBadge status={b.status} />
                    <span className="text-xs text-slate-600">{formatRange(b.startAt, b.endAt)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
