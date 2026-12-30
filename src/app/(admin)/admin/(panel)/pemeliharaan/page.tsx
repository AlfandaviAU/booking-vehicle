import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckCircle2, Star, Wrench } from "lucide-react";
import { CloseMaintenanceForm, MaintenanceForm, type MaintenancePrefill } from "@/components/fleet-forms";
import { Badge, Card, EmptyState, LinkButton, PageHeader, SectionTitle, Skeleton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { FIELD_CATEGORY_LABEL, ISSUE_LABEL, MAINTENANCE_KINDS, type MaintenanceKind } from "@/lib/constants";
import { fleetToday, listMaintenances, maintenanceQueue, vehicleEvaluation } from "@/lib/fleet";
import { dayRange, formatDateRange, formatShortDate, startOfWibDay, todayWib } from "@/lib/time";

export const metadata: Metadata = { title: "Pemeliharaan", robots: { index: false } };

const rp = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const day = (d: string) => formatShortDate(startOfWibDay(d));

export default function Page({ searchParams }: PageProps<"/admin/pemeliharaan">) {
  return (
    <>
      <PageHeader title="Evaluasi dan Pemeliharaan" description="Tindak lanjuti kerusakan, jadwalkan servis, dan pantau kondisi serta biaya tiap kendaraan." />
      <Suspense fallback={<Skeleton className="h-[800px]" />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/pemeliharaan">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const today = todayWib();
  const year = today.slice(0, 4);
  const [queue, all, fleet, evaluation] = await Promise.all([maintenanceQueue(), listMaintenances(), fleetToday(today), vehicleEvaluation(`${year}-01-01`)]);
  const open = all.filter((x) => x.m.status === "terjadwal");
  const closed = all.filter((x) => x.m.status !== "terjadwal").slice(0, 30);

  const items = [
    ...queue.reports.map(({ report: r, resource, booking }) => ({
      key: `kendala=${r.id}`,
      resource,
      title: FIELD_CATEGORY_LABEL[r.category],
      note: r.description,
      from: `Kendala lapangan, ${booking.employeeName}, ${formatShortDate(r.createdAt)}`,
      prefill: { reportId: r.id },
    })),
    ...queue.returns.map(({ ret: r, resource, booking }) => ({
      key: `retur=${r.id}`,
      resource,
      title: r.issues.map((i) => ISSUE_LABEL[i] ?? i).join(", ") || "Perlu perbaikan",
      note: r.issueNotes,
      from: `Pengembalian, ${booking.employeeName}, ${day(r.returnDate)}`,
      prefill: { returnId: String(r.id) },
    })),
  ];
  const picked = items.find((i) => i.key === `kendala=${sp.kendala}` || i.key === `retur=${sp.retur}`);
  const prefill: MaintenancePrefill = picked ? { ...picked.prefill, resourceId: String(picked.resource.id), kind: "perbaikan", title: `Perbaikan: ${picked.title}`.slice(0, 200) } : {};

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Card>
          <SectionTitle title="Perlu ditindaklanjuti" description="Dari laporan lapangan dan formulir pengembalian." />
          {items.length ? (
            <ul className="divide-y divide-slate-100">
              {items.map((i) => (
                <li key={i.key} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{i.resource.name}: {i.title}</p>
                    {i.note && <p className="text-sm break-words text-slate-600">{i.note}</p>}
                    <p className="text-sm text-slate-500">{i.from}</p>
                  </div>
                  <LinkButton href={`/admin/pemeliharaan?${i.key}#jadwal`} variant="secondary">Jadwalkan</LinkButton>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<CheckCircle2 />} title="Semua sudah ditindaklanjuti" />
          )}
        </Card>
        <Card id="jadwal" className="scroll-mt-20">
          <SectionTitle title="Jadwalkan pemeliharaan" />
          <MaintenanceForm key={`${picked?.key}-${all.length}`} today={today} prefill={prefill} vehicles={fleet.vehicles.map((v) => v.resource)} />
        </Card>
      </div>

      <Card>
        <SectionTitle title="Terjadwal dan dikerjakan" />
        {open.length ? (
          <ul className="grid gap-4 lg:grid-cols-2">
            {open.map(({ m, resource }) => {
              const r = dayRange(m.startDate, m.endDate)!;
              return (
                <li key={m.id} className="rounded-2xl p-4 ring-1 ring-slate-200">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{resource.name}: {m.title}</p>
                    <Badge tone={m.endDate < today ? "bad" : "info"}>{m.endDate < today ? "Lewat jadwal" : MAINTENANCE_KINDS[m.kind as MaintenanceKind]}</Badge>
                  </div>
                  <p className="mt-1 mb-4 text-sm text-slate-500">{formatDateRange(r.startAt, r.endAt)}{m.workshop && `, ${m.workshop}`}{m.notes && `. ${m.notes}`}</p>
                  <details>
                    <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand-800">Selesaikan atau batalkan</summary>
                    <div className="pt-3"><CloseMaintenanceForm id={m.id} kind={m.kind} today={today} workshop={m.workshop} /></div>
                  </details>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={<Wrench />} title="Belum ada pemeliharaan terjadwal" />
        )}
      </Card>

      <Card>
        <SectionTitle title="Evaluasi kendaraan" description={`Penilaian dari formulir pengembalian, biaya sepanjang ${year}.`} />
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {fleet.vehicles.map(({ resource: r, readiness }) => {
            const rating = evaluation.ratings.get(r.id);
            const cost = evaluation.costs.get(r.id);
            const rows = [
              ["Penilaian", rating ? <span key="r" className="inline-flex items-center gap-1"><Star className="size-4 fill-gold text-gold" /> {rating.avg.toLocaleString("id-ID", { maximumFractionDigits: 1 })} <span className="font-normal text-slate-500">({rating.n})</span></span> : "Belum ada"],
              ["Pemeliharaan selesai", `${cost?.n ?? 0} kali`],
              ["Biaya", rp.format(cost?.cost ?? 0)],
              ["Servis berikutnya", r.serviceDue ? day(r.serviceDue) : "Belum diisi"],
              ["Pajak/STNK", r.taxDue ? day(r.taxDue) : "Belum diisi"],
            ] as const;
            return (
              <li key={r.id} className="rounded-2xl p-4 ring-1 ring-slate-200">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold">{r.name}</p>
                  <Badge tone={readiness.level === "siap" ? "ok" : readiness.level === "perhatian" ? "warn" : "bad"}>{readiness.level === "siap" ? "Siap" : readiness.level === "perhatian" ? "Perlu dicek" : "Tidak siap"}</Badge>
                </div>
                <dl className="mt-3 space-y-1.5 text-sm">
                  {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
                </dl>
                {readiness.reasons.map((x) => <p key={x} className="mt-2 text-sm text-amber-800">{x}</p>)}
              </li>
            );
          })}
        </ul>
      </Card>

      {closed.length > 0 && (
        <Card>
          <SectionTitle title="Riwayat" />
          <ul className="divide-y divide-slate-100">
            {closed.map(({ m, resource }) => (
              <li key={m.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold">{resource.name}: {m.title}</p>
                  <p className="text-slate-500">{MAINTENANCE_KINDS[m.kind as MaintenanceKind]}, {day(m.completedOn ?? m.startDate)}{m.workshop && `, ${m.workshop}`}</p>
                </div>
                {m.status === "batal" ? <Badge>Dibatalkan</Badge> : <span className="shrink-0 font-semibold tabular-nums">{m.cost === null ? "Tanpa biaya" : rp.format(m.cost)}</span>}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
