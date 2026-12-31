import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, Car, ClipboardList, KeyRound, MessageSquareWarning, Search, Siren, UserCheck } from "lucide-react";
import { CandiBentar, Tumpal } from "@/components/bali";
import { FleetDrive } from "@/components/fleet-drive";
import { InstallApp } from "@/components/install-app";
import { DriverList, VehicleList } from "@/components/readiness";
import { DateField } from "@/components/pickers";
import { Card, Field, LinkButton, SectionTitle, Skeleton, Stat, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listMyBookings, returnsToCheckCount } from "@/lib/data";
import { fleetToday, listRunningTrips } from "@/lib/fleet";
import { formatDate, formatRange, startOfWibDay, todayWib } from "@/lib/time";

export const metadata: Metadata = { title: "Beranda" };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-[800px]" />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const user = await requireUser("/beranda");
  const today = todayWib();
  const [fleet, mine, running, toCheck] = await Promise.all([fleetToday(today), listMyBookings(user.email), listRunningTrips(user.email, today), user.isOperator ? returnsToCheckCount() : 0]);
  const free = fleet.vehicles.filter((v) => !v.current && v.readiness.level !== "tidak_siap").length;
  const freeDrivers = fleet.drivers.filter((d) => !d.trip && !d.off).length;
  const waiting = mine.filter((m) => m.booking.status === "menunggu").length;
  const now = new Date();
  const upcoming = mine.filter((m) => m.booking.endAt > now && ["menunggu", "disetujui", "dialihkan"].includes(m.booking.status)).reverse().slice(0, 4);

  return (
    <div className="space-y-6">
      <section className="hero relative overflow-hidden rounded-3xl text-white">
        <CandiBentar />
        <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[1fr_360px] lg:items-center">
          <div>
            <p className="text-sm text-white/75">{formatDate(startOfWibDay(today))}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-balance sm:text-3xl">Selamat datang, {user.name}</h1>
            <p className="mt-2 text-white/80">Butuh kendaraan dinas? Pilih tanggal untuk melihat kendaraan dan driver yang tersedia.</p>
          </div>
          <form action="/kendaraan/ajukan" className="rounded-2xl bg-white p-4 text-slate-900">
            <div className="grid gap-3 min-[440px]:grid-cols-2">
              <Field label="Mulai" name="mulai"><DateField name="mulai" min={today} today={today} defaultValue={today} /></Field>
              <Field label="Selesai" name="selesai"><DateField name="selesai" min={today} today={today} defaultValue={today} /></Field>
            </div>
            <button className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 font-bold text-brand hover:brightness-105">
              <Search className="size-4" /> Cek dan ajukan
            </button>
          </form>
        </div>
        <FleetDrive />
        <Tumpal />
      </section>

      <InstallApp className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 font-semibold ring-1 ring-slate-300 hover:bg-slate-50 lg:hidden" />

      {toCheck > 0 && (
        <Link href="/pengembalian" className="flex min-h-14 items-center gap-3 rounded-2xl bg-gold-soft px-5 py-3 font-semibold hover:brightness-[0.98]">
          <KeyRound className="size-5 shrink-0" />
          <span className="flex-1">{toCheck} pengembalian menunggu persetujuan operator</span>
          <ArrowRight className="size-5 shrink-0" />
        </Link>
      )}

      {running.map(({ booking: b, resource: r }) => (
        <Card key={b.id} className="border-l-4 border-gold">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-500">Perjalanan berjalan</p>
              <p className="mt-1 text-lg font-bold">{r.name} ke {b.destination ?? b.activity}</p>
              <p className="text-sm text-slate-600">{formatRange(b.startAt, b.endAt)}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <LinkButton href={`/kendala?kode=${b.code}`} variant="secondary"><Siren className="size-4" /> Kendala</LinkButton>
              <LinkButton href={`/pengajuan/${b.code}`}><KeyRound className="size-4" /> Kembalikan</LinkButton>
            </div>
          </div>
        </Card>
      ))}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat icon={<Car />} label="Kendaraan siap" value={`${free}/${fleet.vehicles.length}`} sub="hari ini" tone="ok" href="/kendaraan" />
        <Stat icon={<UserCheck />} label="Driver siap" value={`${freeDrivers}/${fleet.drivers.length}`} sub="hari ini" tone="ok" />
        <Stat icon={<ClipboardList />} label="Menunggu" value={waiting} sub="pengajuan Anda" tone={waiting ? "warn" : "neutral"} href="/saya" />
        <Stat icon={<KeyRound />} label="Belum kembali" value={running.length} sub="kendaraan Anda pakai" tone={running.length ? "warn" : "neutral"} href="/saya" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Kendaraan hari ini" action={<More href="/kendaraan">Jadwal</More>} />
          <VehicleList vehicles={fleet.vehicles} />
        </Card>
        <div className="space-y-6">
          <Card>
            <SectionTitle title="Driver hari ini" />
            <DriverList drivers={fleet.drivers} />
          </Card>
          <Card>
            <SectionTitle title="Pengajuan Anda" action={<More href="/saya">Semua</More>} />
            {upcoming.length ? (
              <ul className="divide-y divide-slate-100">
                {upcoming.map(({ booking: b, resource: r }) => (
                  <li key={b.id}>
                    <Link href={`/pengajuan/${b.code}`} className="-mx-2 flex items-start gap-3 rounded-xl px-2 py-3 hover:bg-slate-50">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{b.destination ?? b.activity}</p>
                        <p className="text-sm text-slate-500">{r.name}, {formatRange(b.startAt, b.endAt)}</p>
                      </div>
                      <StatusBadge status={b.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Belum ada pengajuan yang akan datang.</p>
            )}
          </Card>
        </div>
      </div>

      <Link href="/pengaduan" className="flex items-center gap-4 rounded-3xl bg-gold-soft p-5 hover:brightness-[0.98]">
        <MessageSquareWarning className="size-6 shrink-0" />
        <span className="min-w-0 flex-1"><b className="block">Pengaduan internal</b><span className="text-sm text-slate-600">Sampaikan keluhan pelayanan dan lingkungan kerja. Identitas dapat dirahasiakan.</span></span>
        <ArrowRight className="size-5 shrink-0" />
      </Link>
    </div>
  );
}

function More({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="-my-2 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-800 hover:underline">{children} <ArrowRight className="size-4" /></Link>;
}
