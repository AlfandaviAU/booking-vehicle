import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DeleteVehicleButton, VehicleForm } from "@/components/vehicle-form";
import { Skeleton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { getResource, vehicleHistory } from "@/lib/data";
import { todayWib } from "@/lib/time";

export const metadata: Metadata = { title: "Data Kendaraan", robots: { index: false } };

/** /admin/sumber-daya/baru adds a vehicle, /admin/sumber-daya/<id> edits one. */
export default function Page({ params }: PageProps<"/admin/sumber-daya/[id]">) {
  return (
    <div className="max-w-4xl">
      <Link href="/admin/sumber-daya" className="mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-800 hover:underline"><ArrowLeft className="size-4" /> Semua kendaraan</Link>
      <Suspense fallback={<Skeleton className="h-[900px]" />}><Content params={params} /></Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/admin/sumber-daya/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  const vehicle = id === "baru" ? undefined : /^\d{1,9}$/.test(id) ? await getResource(Number(id)) : null;
  if (vehicle === null || (vehicle && vehicle.type !== "kendaraan")) notFound();
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">{vehicle ? vehicle.name : "Tambah kendaraan"}</h1>
      <VehicleForm vehicle={vehicle} today={todayWib()} />
      {vehicle && (
        <div className="mt-6 flex flex-wrap items-center rounded-3xl bg-white py-3 pl-5 ring-1 ring-slate-200 sm:pl-6">
          <p className="min-w-0 flex-1 basis-64 text-sm text-slate-600">Menghapus kendaraan juga menghapus seluruh riwayatnya. Untuk sekadar menghentikan peminjaman, hilangkan centang Aktif.</p>
          <DeleteVehicleButton id={vehicle.id} name={vehicle.name} plate={vehicle.detail} history={(await vehicleHistory()).get(vehicle.id)} />
        </div>
      )}
    </>
  );
}
