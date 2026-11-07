import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { CalendarDays, Info } from "lucide-react";
import { listResources } from "@/lib/data";
import { requireUser } from "@/lib/auth";
import { OFFICE_NAME } from "@/lib/constants";
import { todayWib } from "@/lib/time";
import { BookingForm } from "./booking-form";
import { Card, Skeleton } from "./ui";

export function RequestPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 overflow-hidden rounded-2xl bg-blue-900 text-white shadow-sm">
        <div className="h-2 bg-amber-400" />
        <div className="p-6">
          <p className="text-xs font-semibold tracking-widest text-amber-300 uppercase">Formulir Pengajuan</p>
          <h1 className="mt-1 text-2xl font-bold">Peminjaman Kendaraan Dinas Operasional</h1>
          <p className="mt-2 text-blue-100">
            Sebelum mengajukan, cek ketersediaan kendaraan pada menu{" "}
            <Link href="/kendaraan" className="font-semibold text-amber-300 underline underline-offset-2">
              Jadwal Kendaraan
            </Link>
            . Siapkan nomor dasar penugasan (Surat Tugas / Nota Dinas).
          </p>
          <p className="mt-2 flex items-start gap-2 text-sm text-blue-200">
            <Info className="mt-0.5 size-4 shrink-0" />
            Pengajuan diproses oleh Subbagian Umum {OFFICE_NAME}. Setelah dipakai, kendaraan wajib dikembalikan melalui form pengembalian.
          </p>
        </div>
      </div>
      <Card>
        <p className="mb-6 text-xs text-slate-500">
          <span className="text-rose-600">*</span> Wajib diisi
        </p>
        <Suspense fallback={<Skeleton className="h-[900px]" />}>
          <RequestFormLoader searchParams={searchParams} />
        </Suspense>
      </Card>
      <p className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500">
        <CalendarDays className="size-4" />
        <Link href="/kendaraan" className="hover:underline">
          Lihat jadwal kendaraan yang sudah disetujui
        </Link>
      </p>
    </div>
  );
}

async function RequestFormLoader({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await connection();
  const user = await requireUser("/kendaraan/ajukan");
  const [{ id }, resources] = await Promise.all([searchParams, listResources("kendaraan")]);
  if (resources.length === 0)
    return <p className="text-slate-600">Belum ada kendaraan yang bisa dipinjam. Hubungi Subbagian Umum.</p>;
  return (
    <BookingForm
      today={todayWib()}
      defaultResourceId={id ? Number(id) : undefined}
      user={{ email: user.email, name: user.name }}
      resources={resources.map((r) => ({ id: r.id, name: r.name, detail: r.detail, capacity: r.capacity }))}
    />
  );
}
