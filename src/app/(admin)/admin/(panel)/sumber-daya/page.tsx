import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { Car, Plus, Wrench } from "lucide-react";
import { removeBlock } from "@/app/actions/admin";
import { SubmitButton } from "@/components/forms";
import { BlockForm } from "@/components/resource-forms";
import { DeleteVehicleButton } from "@/components/vehicle-form";
import { VehiclePhoto } from "@/components/vehicle-photo";
import { Alert, Badge, Card, EmptyState, LinkButton, PageHeader, Skeleton, cn } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { fleetToday } from "@/lib/fleet";
import { listBlocks, listResources, usageByResource, vehicleHistory } from "@/lib/data";
import { FUELS, TRANSMISSIONS, VEHICLE_KINDS, labelOf } from "@/lib/constants";
import { formatRange, formatShortDate, shiftMonth, startOfWibDay, todayWib } from "@/lib/time";

export const metadata: Metadata = { title: "Manajemen Armada", robots: { index: false } };

const SORTS = {
  terlama: "Terlama ditambahkan",
  terbaru: "Terbaru ditambahkan",
  nama: "Nama A-Z",
  pemakaian: "Paling sering dipakai",
};
type Sort = keyof typeof SORTS;

export default function Page({ searchParams }: PageProps<"/admin/sumber-daya">) {
  return (
    <>
      <PageHeader title="Manajemen Armada" description="Kelola data dan foto kendaraan, pantau pemakaian, dan tandai tanggal tidak tersedia." actions={<LinkButton href="/admin/sumber-daya/baru"><Plus className="size-4" /> Tambah kendaraan</LinkButton>} />
      <Suspense fallback={<Skeleton className="h-[800px]" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/sumber-daya">["searchParams"] }) {
  await requireAdmin();
  await connection();
  const sp = await searchParams;
  const today = todayWib();
  const month = today.slice(0, 7);
  const [cars, usage, blocks, fleet, history] = await Promise.all([
    listResources("kendaraan", { includeInactive: true }),
    usageByResource(startOfWibDay(`${month}-01`), startOfWibDay(`${shiftMonth(month, 1)}-01`)),
    listBlocks(),
    fleetToday(today),
    vehicleHistory(),
  ]);
  const saved = cars.find((r) => String(r.id) === sp.tersimpan);
  const now = new Map(fleet.vehicles.map((v) => [v.resource.id, v]));
  const sort: Sort = typeof sp.urut === "string" && Object.hasOwn(SORTS, sp.urut) ? (sp.urut as Sort) : "terlama";
  const oldest = (a: (typeof cars)[number], b: (typeof cars)[number]) => +a.createdAt - +b.createdAt || a.id - b.id;
  const list = [...cars].sort((a, b) =>
    sort === "terbaru" ? oldest(b, a)
    : sort === "nama" ? a.name.localeCompare(b.name, "id") || oldest(a, b)
    : sort === "pemakaian" ? (usage.get(b.id)?.n ?? 0) - (usage.get(a.id)?.n ?? 0) || oldest(a, b)
    : oldest(a, b),
  );

  return (
    <div className="space-y-6">
      {saved && <Alert tone="success">Data {saved.name} ({saved.detail}) tersimpan.</Alert>}
      {sp.terhapus === "1" && <Alert tone="success">Kendaraan dan seluruh riwayatnya dihapus.</Alert>}
      {list.length === 0 && <Card><EmptyState icon={<Car />} title="Belum ada kendaraan">Tambahkan kendaraan pertama agar pegawai bisa meminjam.</EmptyState></Card>}
      {list.length > 1 && (
        <nav aria-label="Urutkan kendaraan" className="flex gap-2 overflow-x-auto p-1">
          {(Object.keys(SORTS) as Sort[]).map((k) => (
            <Link key={k} href={k === "terlama" ? "/admin/sumber-daya" : `/admin/sumber-daya?urut=${k}`} aria-current={sort === k ? "page" : undefined} className={cn("flex min-h-11 shrink-0 items-center rounded-xl px-4 text-sm font-semibold", sort === k ? "bg-brand text-white" : "bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-100")}>{SORTS[k]}</Link>
          ))}
        </nav>
      )}
      {list.length > 0 && <Card flush className="overflow-hidden"><ul className="divide-y divide-slate-100">
        {list.map((r) => {
          const u = usage.get(r.id);
          const v = now.get(r.id);
          return (
            <li key={r.id} className="flex flex-wrap items-center hover:bg-slate-50">
              <Link href={`/admin/sumber-daya/${r.id}`} className={cn("flex min-w-0 flex-1 basis-72 gap-4 px-4 py-4 sm:px-6", !r.active && "opacity-65")}>
                <VehiclePhoto admin vehicle={r} className="h-20 w-28 sm:h-24 sm:w-36" />
                <span className="grid min-w-0 flex-1 gap-x-6 gap-y-1 sm:grid-cols-[1fr_auto]">
                  <span className="min-w-0">
                    <b className="block text-lg leading-snug">{r.name}</b>
                    <span className="block text-sm font-semibold text-slate-700">{r.detail ?? "Nomor polisi belum diisi"}</span>
                    <span className="block text-sm text-slate-500">{[labelOf(VEHICLE_KINDS, r.kind), r.year, r.paint, r.capacity && `${r.capacity} kursi`, labelOf(TRANSMISSIONS, r.transmission), labelOf(FUELS, r.fuel)].filter(Boolean).join(" · ")}</span>
                    {v?.readiness.reasons.map((x) => <span key={x} className="block text-sm text-amber-800">{x}</span>)}
                  </span>
                  <span className="sm:text-right">
                    {!v ? <Badge>Nonaktif</Badge> : v.readiness.level === "tidak_siap" ? <Badge tone="bad">Tidak tersedia</Badge> : v.current ? <Badge tone="warn">Dipakai</Badge> : <Badge tone="ok">Kosong</Badge>}
                    <span className="mt-1 block text-xs text-slate-500">{u?.n ?? 0} perjalanan bulan ini</span>
                    {r.odometer !== null && <span className="mt-1 block text-xs text-slate-500">{r.odometer.toLocaleString("id-ID")} km{r.odometerDate && ` per ${formatShortDate(startOfWibDay(r.odometerDate))}`}</span>}
                  </span>
                </span>
              </Link>
              <DeleteVehicleButton id={r.id} name={r.name} plate={r.detail} history={history.get(r.id)} />
            </li>
          );
        })}
      </ul></Card>}

      <Card>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Wrench className="size-5" /> Tanggal Tidak Tersedia
        </h2>
        <p className="mb-4 text-sm text-slate-500">
          Blokir tanggal ketika kendaraan diservis, diperbaiki, atau dipakai pimpinan. Tampil di kalender sebagai “Tidak tersedia” dan mencegah pengajuan yang bentrok.
        </p>
        <BlockForm today={today} resources={cars.filter((r) => r.active)} />
        {blocks.length > 0 && (
          <ul className="mt-6 divide-y divide-slate-100 border-t border-slate-200">
            {blocks.map(({ booking: b, resource: r }) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="size-2.5 rounded-full" style={{ background: r.color }} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {r.name} — {b.activity}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatRange(b.startAt, b.endAt)}
                    {b.notes && ` · ${b.notes}`}
                  </p>
                </div>
                <form action={removeBlock}>
                  <input type="hidden" name="id" value={b.id} />
                  <SubmitButton variant="ghost" className="text-rose-700">Hapus</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
