import type { Metadata } from "next";
import { Suspense } from "react";
import { MapPin, Siren } from "lucide-react";
import { FieldReportForm } from "@/components/fleet-forms";
import { Alert, Badge, Card, EmptyState, PageHeader, SectionTitle, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { FIELD_CATEGORY_LABEL, FIELD_STATUS_LABEL, FIELD_STATUS_TONE } from "@/lib/constants";
import { listFieldReports, listRunningTrips } from "@/lib/fleet";
import { formatShortDate, formatTime } from "@/lib/time";

export const metadata: Metadata = { title: "Kendala Lapangan" };

export default function Page({ searchParams }: PageProps<"/kendala">) {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Kendala Lapangan" description="Laporkan masalah saat memakai kendaraan dinas. Subbagian Umum langsung diberi tahu dan menghubungi Anda." />
      <Suspense fallback={<Skeleton className="h-[600px]" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/kendala">["searchParams"] }) {
  const user = await requireUser("/kendala");
  const sp = await searchParams;
  const [trips, reports] = await Promise.all([listRunningTrips(user.email), listFieldReports({ email: user.email })]);
  return (
    <div className="space-y-6">
      {sp.terkirim === "1" && <Alert tone="success">Laporan terkirim. Pastikan telepon Anda aktif, Subbagian Umum akan menghubungi Anda.</Alert>}
      <Card>
        {trips.length ? (
          <FieldReportForm
            key={reports.length}
            code={trips.find((t) => t.booking.code === sp.kode)?.booking.code}
            trips={trips.map(({ booking: b, resource: r }) => ({ code: b.code, label: `${r.name} ke ${b.destination ?? b.activity} (${b.code})` }))}
          />
        ) : (
          <EmptyState icon={<Siren />} title="Tidak ada perjalanan yang sedang berjalan">
            Laporan kendala bisa dikirim mulai hari pertama peminjaman sampai kendaraan dikembalikan.
          </EmptyState>
        )}
      </Card>
      {reports.length > 0 && (
        <section>
          <SectionTitle title="Laporan Anda" />
          <ul className="space-y-3">
            {reports.map(({ report: r, resource, booking }) => (
              <li key={r.id}>
                <Card>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{FIELD_CATEGORY_LABEL[r.category]}</p>
                      <p className="text-sm text-slate-500">{resource.name}, {booking.code}, {formatShortDate(r.createdAt)} {formatTime(r.createdAt)} WIB</p>
                    </div>
                    <Badge tone={FIELD_STATUS_TONE[r.status]}>{FIELD_STATUS_LABEL[r.status]}</Badge>
                  </div>
                  <p className="mt-3 text-sm break-words">{r.description}</p>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-500"><MapPin className="mt-0.5 size-4 shrink-0" /> {r.location}</p>
                  {r.response && <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm break-words"><b>Tanggapan Subbagian Umum:</b> {r.response}</p>}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
