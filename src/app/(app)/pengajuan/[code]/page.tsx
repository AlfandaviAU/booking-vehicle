import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, KeyRound, Siren } from "lucide-react";
import { cancelOwnBooking } from "@/app/actions/booking";
import { BookingDetail } from "@/components/booking-detail";
import { ReturnForm } from "@/components/return-form";
import { ReturnSummary } from "@/components/return-summary";
import { SubmitButton } from "@/components/forms";
import { VehiclePhoto } from "@/components/vehicle-photo";
import { Timeline } from "@/components/timeline";
import { Alert, Card, Input, LinkButton, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getBookingByCode, getResource, getReturn, listEvents } from "@/lib/data";
import { getDriver } from "@/lib/fleet";
import { canReturn } from "@/lib/returns";
import { dateToWib, todayWib } from "@/lib/time";
import { TYPE_PATH } from "@/lib/constants";

export const metadata: Metadata = { title: "Status Pengajuan", robots: { index: false } };

export default function Page(props: PageProps<"/pengajuan/[code]">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<Skeleton className="h-[600px]" />}>
        <Detail {...props} />
      </Suspense>
    </div>
  );
}

async function Detail({ params, searchParams }: PageProps<"/pengajuan/[code]">) {
  const { code } = await params;
  const user = await requireUser(`/pengajuan/${code}`);
  const sp = await searchParams;
  const row = await getBookingByCode(code);
  // Only the requester may see a request; others get a plain 404.
  if (!row || row.booking.isBlock || row.booking.email !== user.email) notFound();
  const { booking, resource } = row;
  const [requested, events, ret, driver] = await Promise.all([
    booking.requestedResourceId !== booking.resourceId ? getResource(booking.requestedResourceId) : null,
    listEvents(booking.id),
    getReturn(booking.id),
    getDriver(booking.driverId),
  ]);
  const today = todayWib();
  const returnable = !ret && canReturn(booking, today);
  const isOwner = booking.email === user.email;
  // Once the trip has started, the borrower returns the vehicle instead of cancelling.
  const cancellable =
    isOwner &&
    !ret &&
    ["menunggu", "disetujui", "dialihkan"].includes(booking.status) &&
    (booking.status === "menunggu" ? booking.endAt > new Date() : dateToWib(booking.startAt).date > today);

  return (
    <div className="space-y-6">
      {sp.baru === "1" && (
        <Alert tone="success">
          <span className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>
              Pengajuan terkirim dengan kode <b className="font-mono">{booking.code}</b>. Pantau statusnya di menu{" "}
              <Link href="/saya" className="font-semibold underline">Pengajuan Saya</Link>.
            </span>
          </span>
        </Alert>
      )}
      <div>
        <h1 className="text-2xl font-bold">Status Pengajuan</h1>
      </div>
      <Card>
        {resource.photoAt && <VehiclePhoto vehicle={resource} className="mb-5 aspect-[16/9] w-full" />}
        <BookingDetail booking={booking} resource={resource} requested={requested} driver={driver} />
      </Card>

      {returnable && (
        <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-semibold"><Siren className="size-5" /> Ada kendala di lapangan?</h2>
            <p className="mt-1 text-sm text-slate-600">Laporkan agar Subbagian Umum segera membantu.</p>
          </div>
          <LinkButton href={`/kendala?kode=${booking.code}`} variant="secondary" className="shrink-0">Lapor kendala</LinkButton>
        </Card>
      )}

      {(ret || returnable) && (
        <Card className={returnable ? "ring-2 ring-amber-300" : undefined}>
          <h2 className="flex items-center gap-2 font-semibold">
            <KeyRound className="size-5 text-brand-800" /> Pengembalian Kendaraan
          </h2>
          {ret ? (
            <div className="mt-4">
              <ReturnSummary ret={ret} />
            </div>
          ) : (
            <>
              <p className="mt-1 mb-5 text-sm text-slate-600">
                Setelah selesai dipakai, isi form ini saat menyerahkan kunci kendaraan ke Subbagian Umum. Anda dapat meminjam lagi setelah admin atau operator menyetujui pengembaliannya.
              </p>
              <ReturnForm code={booking.code} defaultName={booking.employeeName} startDate={dateToWib(booking.startAt).date} today={today} />
            </>
          )}
        </Card>
      )}

      <Card>
        <h2 className="mb-4 font-semibold">Riwayat</h2>
        <Timeline events={events} />
      </Card>

      {cancellable && (
        <Card>
          <h2 className="font-semibold">Batalkan pengajuan</h2>
          <p className="mt-1 text-sm text-slate-600">
            Jika kegiatan batal atau tidak jadi menggunakan, mohon batalkan agar bisa dipakai pegawai lain.
          </p>
          <form action={cancelOwnBooking} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input type="hidden" name="code" value={booking.code} />
            <Input name="reason" placeholder="Alasan pembatalan (opsional)" maxLength={300} />
            <SubmitButton variant="danger" className="shrink-0">Batalkan Pengajuan</SubmitButton>
          </form>
        </Card>
      )}

      <div className="flex flex-wrap gap-4 text-sm">
        <Link href="/saya" className="text-brand-800 hover:underline">← Pengajuan Saya</Link>
        <Link href={TYPE_PATH.kendaraan} className="text-brand-800 hover:underline">Lihat jadwal</Link>
        <Link href={`${TYPE_PATH.kendaraan}/ajukan?ulang=${booking.code}`} className="text-brand-800 hover:underline">Ajukan lagi</Link>
      </div>
    </div>
  );
}
