import { Suspense } from "react";
import { connection } from "next/server";
import { KeyRound } from "lucide-react";
import { listResources, getBookingByCode } from "@/lib/data";
import { listDrivers, listOpenTrips } from "@/lib/fleet";
import { requireUser } from "@/lib/auth";
import { todayWib } from "@/lib/time";
import { BookingForm, type BookingPrefill } from "./booking-form";
import { Card, LinkButton, PageHeader, Skeleton } from "./ui";

type Search = Promise<{ id?: string; mulai?: string; selesai?: string; ulang?: string }>;

export function RequestPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Ajukan Peminjaman"
        description="Siapkan nomor dasar penugasan (Surat Tugas / Nota Dinas). Ketersediaan kendaraan dan driver langsung dicek saat Anda memilih tanggal."
        actions={<LinkButton href="/kendaraan" variant="secondary">Lihat jadwal</LinkButton>}
      />
      <Card>
        <Suspense fallback={<Skeleton className="h-[900px]" />}>
          <RequestFormLoader searchParams={searchParams} />
        </Suspense>
      </Card>
    </div>
  );
}

async function RequestFormLoader({ searchParams }: { searchParams: Search }) {
  await connection();
  const user = await requireUser("/kendaraan/ajukan");
  const [sp, resources, drivers, [open]] = await Promise.all([searchParams, listResources("kendaraan"), listDrivers(), listOpenTrips(user.email)]);
  if (open)
    return (
      <div className="py-6 text-center">
        <KeyRound className="mx-auto size-10 text-brand-800" aria-hidden />
        <h2 className="mt-4 text-lg font-bold text-balance">{open.returnId ? "Pengembalian Anda sedang diperiksa" : "Kembalikan kendaraan dulu"}</h2>
        <p className="mx-auto mt-2 max-w-md text-slate-600">
          {open.returnId
            ? `Anda dapat meminjam lagi setelah admin atau operator menyetujui pengembalian ${open.resource.name} (${open.booking.code}).`
            : `Anda masih memakai ${open.resource.name} (${open.booking.code}). Setelah dikembalikan dan disetujui admin atau operator, Anda dapat meminjam lagi.`}
        </p>
        <LinkButton href={`/pengajuan/${open.booking.code}`} className="mt-6">{open.returnId ? "Lihat status" : "Kembalikan kendaraan"}</LinkButton>
      </div>
    );
  if (resources.length === 0)
    return <p className="text-slate-600">Belum ada kendaraan yang bisa dipinjam. Hubungi Subbagian Umum.</p>;

  // "Ajukan lagi": copy one of the user's own earlier requests, except its dates.
  const today = todayWib();
  const from = typeof sp.ulang === "string" ? await getBookingByCode(sp.ulang) : null;
  const old = from && !from.booking.isBlock && from.booking.email === user.email ? from.booking : null;
  const date = (d: unknown) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= today ? d : undefined);
  const startDate = date(sp.mulai);
  const end = date(sp.selesai);
  const id = Number(sp.id ?? old?.requestedResourceId);
  const prefill: BookingPrefill = {
    ...(old && {
      activity: old.activity,
      destination: old.destination ?? "",
      participants: String(old.participants),
      needDriver: old.needDriver ? "ya" : "tidak",
      notes: old.notes ?? "",
    }),
    resourceId: resources.some((r) => r.id === id) ? String(id) : undefined,
    startDate,
    endDate: startDate && (end && end >= startDate ? end : startDate),
  };
  return (
    <BookingForm
      today={today}
      prefill={prefill}
      user={{ email: user.email, name: user.name }}
      drivers={drivers.map((d) => ({ id: d.id, name: d.name }))}
      resources={resources.map((r) => ({ id: r.id, name: r.name, detail: r.detail, capacity: r.capacity, kind: r.kind, transmission: r.transmission, photoAt: r.photoAt }))}
    />
  );
}
