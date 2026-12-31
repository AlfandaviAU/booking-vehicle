import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, KeyRound } from "lucide-react";
import { BookingDetail } from "@/components/booking-detail";
import { AssignDriverForm, DecisionPanel } from "@/components/decision-panel";
import { ConfirmReturnForm } from "@/components/confirm-return-form";
import { ReturnForm } from "@/components/return-form";
import { ReturnSummary } from "@/components/return-summary";
import { Alert, Card, Skeleton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { findConflicts, findPendingOverlaps, getBookingById, getResource, getReturn, listEvents, listResources, scheduleBetween } from "@/lib/data";
import { busyDriverIds, getDriver, listDrivers } from "@/lib/fleet";
import { canReturn } from "@/lib/returns";
import { dateToWib, formatRange, lastDay, todayWib } from "@/lib/time";
import { Timeline } from "@/components/timeline";

export const metadata: Metadata = { title: "Detail Pengajuan", robots: { index: false } };

export default function Page({ params }: PageProps<"/admin/pengajuan/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[700px]" />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/pengajuan/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  const row = await getBookingById(id);
  if (!row) notFound();
  const { booking: b, resource } = row;

  const [requested, conflicts, pendingOverlaps, sameType, busy, events, ret, driver, drivers, busyDrivers] = await Promise.all([
    b.requestedResourceId !== b.resourceId ? getResource(b.requestedResourceId) : null,
    b.status === "menunggu" ? findConflicts(b.resourceId, b.startAt, b.endAt, b.id) : [],
    b.status === "menunggu" ? findPendingOverlaps(b.resourceId, b.startAt, b.endAt, b.id) : [],
    listResources(b.type),
    scheduleBetween(b.type, b.startAt, b.endAt),
    listEvents(b.id),
    getReturn(b.id),
    getDriver(b.driverId),
    listDrivers(),
    busyDriverIds(b.startAt, b.endAt, b.id),
  ]);
  const today = todayWib();
  const returnable = !ret && canReturn(b, today);
  const busyIds = new Set(busy.filter((x) => x.booking.id !== b.id).map((x) => x.resource.id));
  const alternatives = sameType.filter((r) => r.id !== b.resourceId && !busyIds.has(r.id));
  const startDate = dateToWib(b.startAt).date;
  const driverChoice = { requested: b.driverId, options: drivers.map((d) => ({ id: d.id, name: d.name, free: !busyDrivers.has(d.id) })) };
  const approved = b.status === "disetujui" || b.status === "dialihkan";

  return (
    <div className="space-y-6">
      <Link href="/admin/pengajuan" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="size-4" /> Kembali ke daftar
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {conflicts.length > 0 && (
            <Alert tone="error">
              <p className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="size-4" /> Bentrok dengan jadwal yang sudah disetujui
              </p>
              <ul className="mt-1 list-disc pl-6">
                {conflicts.map((c) => (
                  <li key={c.id}>
                    <Link href={`/admin/pengajuan/${c.id}`} className="underline">{c.code}</Link> — {c.employeeName}: {c.activity} ({formatRange(c.startAt, c.endAt)})
                  </li>
                ))}
              </ul>
              {alternatives.length > 0 && <p className="mt-2">Pilihan yang tersedia: <b>{alternatives.map((a) => a.name).join(", ")}</b>. Gunakan “Alihkan”.</p>}
            </Alert>
          )}
          {pendingOverlaps.length > 0 && (
            <Alert tone="warning">
              Ada {pendingOverlaps.length} pengajuan lain yang menunggu pada tanggal dan kendaraan yang sama:{" "}
              {pendingOverlaps.map((p, i) => (
                <span key={p.id}>
                  {i > 0 && ", "}
                  <Link href={`/admin/pengajuan/${p.id}`} className="font-medium underline">{p.code}</Link> ({p.employeeName})
                </span>
              ))}
            </Alert>
          )}
          <Card>
            <BookingDetail booking={b} resource={resource} requested={requested} driver={driver} />
          </Card>
          {(ret || returnable) && (
            <Card>
              <h2 className="mb-4 flex items-center gap-2 font-semibold">
                <KeyRound className="size-5 text-brand-800" /> Pengembalian Kendaraan
              </h2>
              {ret ? (
                <>
                  <ReturnSummary ret={ret} />
                  {!ret.confirmedAt && <ConfirmReturnForm id={b.id} />}
                </>
              ) : (
                <>
                  <p className="-mt-2 mb-5 text-sm text-slate-600">Belum dikembalikan. Catat di sini jika kunci diserahkan langsung ke Subbagian Umum.</p>
                  <ReturnForm id={b.id} defaultName={b.employeeName} startDate={startDate} today={today} />
                </>
              )}
            </Card>
          )}
          <Card>
            <h2 className="mb-4 font-semibold">Riwayat</h2>
            <Timeline events={events} />
          </Card>
        </div>
        <Card className="h-fit lg:sticky lg:top-8">
          <h2 className="mb-4 font-semibold">Proses Pengajuan</h2>
          <DecisionPanel
            id={b.id}
            status={b.status}
            isBlock={b.isBlock}
            resources={sameType.map((r) => ({ id: r.id, name: r.name, free: r.id === b.resourceId ? conflicts.length === 0 : !busyIds.has(r.id) }))}
            current={{ resourceId: b.resourceId, startDate, endDate: lastDay(b.endAt), today }}
            driver={b.needDriver ? driverChoice : undefined}
          />
          {approved && b.needDriver && !ret && (
            <div className="mt-6 border-t border-slate-200 pt-6"><AssignDriverForm id={b.id} {...driverChoice} /></div>
          )}
        </Card>
      </div>
    </div>
  );
}
