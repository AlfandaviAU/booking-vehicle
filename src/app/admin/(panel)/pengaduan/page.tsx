import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, Download, Lock, MessageSquareWarning, Paperclip, Search } from "lucide-react";
import { ComplaintStatusBadge, themeLabel } from "@/components/complaint-detail";
import { Card, Input, PageHeader, Skeleton, cn } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { adminListComplaints, countComplaintsByStatus } from "@/lib/complaints";
import { COMPLAINT_STATUSES, COMPLAINT_STATUS_LABEL, type ComplaintStatus } from "@/lib/constants";
import { formatShortDate } from "@/lib/time";

export const metadata: Metadata = { title: "Pengaduan", robots: { index: false } };

const TABS = [...COMPLAINT_STATUSES, "semua"] as const;

export default function Page({ searchParams }: PageProps<"/admin/pengaduan">) {
  return (
    <>
      <PageHeader
        title="Pengaduan Internal"
        description="Tindak lanjuti pengaduan pegawai. Identitas pelapor yang memilih dirahasiakan tidak ditampilkan."
        actions={
          <a href="/admin/pengaduan/excel" download className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
            <Download className="size-4" /> Unduh Excel
          </a>
        }
      />
      <Suspense fallback={<Skeleton className="h-[600px]" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/pengaduan">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const s = typeof sp.status === "string" ? sp.status : "";
  const status = (TABS as readonly string[]).includes(s) ? (s as ComplaintStatus | "semua") : "diterima";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) || undefined : undefined;
  const [rows, counts] = await Promise.all([adminListComplaints({ status, q }), countComplaintsByStatus()]);

  return (
    <div className="space-y-4">
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-1 rounded-xl bg-slate-200/60 p-1">
          {TABS.map((t) => (
            <Link
              key={t}
              href={`/admin/pengaduan?status=${t}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              aria-current={status === t ? "page" : undefined}
              className={cn("min-h-9 shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium", status === t ? "bg-white shadow-sm" : "text-slate-600 hover:text-slate-900")}
            >
              {t === "semua" ? "Semua" : COMPLAINT_STATUS_LABEL[t]}
              {t !== "semua" && <span className="ml-1.5 text-xs text-slate-500 tabular-nums">{counts[t] ?? 0}</span>}
            </Link>
          ))}
        </div>
      </div>
      <form className="flex gap-2" action="/admin/pengaduan" role="search">
        <input type="hidden" name="status" value={status} />
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
          <Input name="q" defaultValue={q} placeholder="Cari kode, perihal, uraian…" className="pl-9" aria-label="Cari pengaduan" />
        </div>
        <button className="min-h-10 rounded-lg bg-slate-800 px-4 text-sm font-medium text-white hover:bg-slate-900">Cari</button>
      </form>
      <Card className="p-0 sm:p-0">
        {rows.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">Tidak ada pengaduan.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/pengaduan/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50 sm:px-6">
                  <MessageSquareWarning className="size-5 shrink-0 text-blue-800" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {c.subject} <span className="ml-1 font-mono text-xs font-normal text-slate-400">{c.code}</span>
                    </p>
                    <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-slate-500">
                      <span>{themeLabel(c)}</span>·
                      {c.confidential ? (
                        <span className="inline-flex items-center gap-1"><Lock className="size-3" /> Dirahasiakan</span>
                      ) : (
                        <span>{c.reporterName}</span>
                      )}
                      · <span>{formatShortDate(c.createdAt)}</span>
                    </p>
                    <div className="mt-1 sm:hidden"><ComplaintStatusBadge status={c.status} /></div>
                  </div>
                  <div className="hidden sm:block"><ComplaintStatusBadge status={c.status} /></div>
                  <ChevronRight className="size-4 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="flex items-center gap-1.5 text-xs text-slate-500"><Paperclip className="size-3.5" /> Lampiran dibuka melalui halaman detail.</p>
    </div>
  );
}
