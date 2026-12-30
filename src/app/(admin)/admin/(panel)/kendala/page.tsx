import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, MessageCircle, Phone, Wrench } from "lucide-react";
import { RespondReportForm } from "@/components/fleet-forms";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Skeleton, cn } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { FIELD_CATEGORY_LABEL, FIELD_STATUSES, FIELD_STATUS_LABEL, FIELD_STATUS_TONE } from "@/lib/constants";
import { countOpenReports, listFieldReports } from "@/lib/fleet";
import { formatShortDate, formatTime } from "@/lib/time";

export const metadata: Metadata = { title: "Kendala Lapangan", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/admin/kendala">) {
  return (
    <>
      <PageHeader title="Kendala Lapangan" description="Laporan pegawai saat memakai kendaraan dinas. Hubungi pelapor, lalu catat tanggapannya di sini." />
      <Suspense fallback={<Skeleton className="h-[600px]" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const digits = (p: string) => p.replace(/[^\d+]/g, "");
/** 0812… or +62812… as wa.me expects: 62812… */
const wa = (p: string) => digits(p).replace(/^\+/, "").replace(/^0/, "62");
const minutes = (a: Date, b: Date) => {
  const m = Math.max(1, Math.round((+b - +a) / 60000));
  return m < 60 ? `${m} menit` : m < 1440 ? `${Math.round(m / 60)} jam` : `${Math.round(m / 1440)} hari`;
};

async function List({ searchParams }: { searchParams: PageProps<"/admin/kendala">["searchParams"] }) {
  await requireAdmin();
  const { status: s } = await searchParams;
  const status = FIELD_STATUSES.find((x) => x === s);
  const [rows, counts] = await Promise.all([listFieldReports({ status }), countOpenReports()]);
  return (
    <div className="space-y-4">
      <nav aria-label="Filter status" className="flex gap-1 overflow-x-auto rounded-xl bg-slate-200/60 p-1">
        {[undefined, ...FIELD_STATUSES].map((x) => (
          <Link key={x ?? "semua"} href={x ? `/admin/kendala?status=${x}` : "/admin/kendala"} aria-current={status === x ? "page" : undefined} className={cn("flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm font-semibold", status === x ? "bg-white" : "text-slate-600")}>
            {x ? `${FIELD_STATUS_LABEL[x]} ${counts[x] ?? 0}` : "Semua"}
          </Link>
        ))}
      </nav>
      {!rows.length && <Card><EmptyState icon={<CheckCircle2 />} title="Tidak ada laporan kendala" /></Card>}
      {rows.map(({ report: r, booking: b, resource }) => (
        <Card key={r.id} className={cn(r.urgent && r.status !== "selesai" && "border-l-4 border-rose-700")}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-bold">{FIELD_CATEGORY_LABEL[r.category]}</h2>
              <p className="text-sm text-slate-500">
                {resource.name}{resource.detail && ` (${resource.detail})`}, <Link href={`/admin/pengajuan/${b.id}`} className="font-semibold text-brand-800 underline underline-offset-2">{b.code}</Link>
              </p>
            </div>
            <div className="flex gap-2">
              {r.urgent && <Badge tone="bad">Darurat</Badge>}
              <Badge tone={FIELD_STATUS_TONE[r.status]}>{FIELD_STATUS_LABEL[r.status]}</Badge>
            </div>
          </div>
          <p className="mt-3 break-words">{r.description}</p>
          <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600"><MapPin className="mt-0.5 size-4 shrink-0" /> {r.location}</p>
          <p className="mt-1 text-sm text-slate-500">
            {b.employeeName}, {b.unit}. Dilaporkan {formatShortDate(r.createdAt)} {formatTime(r.createdAt)} WIB
            {r.respondedAt && `, ditanggapi dalam ${minutes(r.createdAt, r.respondedAt)}`}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
            <a href={`tel:${digits(r.phone)}`} className={contact}><Phone className="size-4" /> Telepon</a>
            <a href={`https://wa.me/${wa(r.phone)}`} target="_blank" rel="noreferrer" className={contact}><MessageCircle className="size-4" /> WhatsApp</a>
            {r.status !== "selesai" && r.category !== "perjalanan" && (
              <LinkButton href={`/admin/pemeliharaan?kendala=${r.id}`} variant="secondary" className="col-span-2"><Wrench className="size-4" /> Jadwalkan perbaikan</LinkButton>
            )}
          </div>
          {r.status !== "selesai" ? (
            <div className="mt-5 border-t border-slate-200 pt-5"><RespondReportForm key={r.status} id={r.id} response={r.response} /></div>
          ) : (
            r.response && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm break-words"><b>Tanggapan:</b> {r.response}</p>
          )}
        </Card>
      ))}
    </div>
  );
}
const contact = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold ring-1 ring-slate-300 hover:bg-slate-100";
