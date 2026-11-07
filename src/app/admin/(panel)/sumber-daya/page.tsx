import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Car, Pencil, Plus, Wrench } from "lucide-react";
import { removeBlock } from "@/app/actions/admin";
import { SubmitButton } from "@/components/forms";
import { BlockForm, ResourceForm } from "@/components/resource-forms";
import { Card, PageHeader, Skeleton, cn } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { listBlocks, listResources, usageByResource } from "@/lib/data";
import { TYPE_LABEL } from "@/lib/constants";
import { formatMonth, formatRange, shiftMonth, startOfWibDay, todayWib } from "@/lib/time";

export const metadata: Metadata = { title: "Kendaraan", robots: { index: false } };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Kendaraan Dinas"
        description="Kelola daftar kendaraan dinas, pantau pemakaian, dan tandai tanggal tidak tersedia (servis, perbaikan, dipakai pimpinan)."
      />
      <Suspense fallback={<Skeleton className="h-[800px]" />}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await requireAdmin();
  await connection();
  const today = todayWib();
  const month = today.slice(0, 7);
  const [cars, usage, blocks] = await Promise.all([
    listResources("kendaraan", { includeInactive: true }),
    usageByResource(startOfWibDay(`${month}-01`), startOfWibDay(`${shiftMonth(month, 1)}-01`)),
    listBlocks(),
  ]);

  return (
    <div className="space-y-8">
      {([["kendaraan", cars, Car]] as const).map(([type, list, Icon]) => (
        <Card key={type}>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Icon className="size-5" /> {TYPE_LABEL[type]}
          </h2>
          <p className="mb-4 text-sm text-slate-500">Pemakaian dihitung untuk {formatMonth(month)} (jadwal disetujui).</p>
          <ul className="divide-y divide-slate-100">
            {list.map((r) => {
              const u = usage.get(r.id);
              return (
                <li key={r.id} className="py-1">
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-slate-50">
                      <span className="size-3 shrink-0 rounded-full" style={{ background: r.color }} />
                      <div className="min-w-0 flex-1">
                        <p className={cn("truncate font-medium", !r.active && "text-slate-400 line-through")}>{r.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {[r.detail, r.capacity && `${r.capacity} ${type === "kendaraan" ? "kursi" : "orang"}`].filter(Boolean).join(" · ") || "—"}
                        </p>
                      </div>
                      <div className="text-right text-xs text-slate-600 tabular-nums">
                        <p className="font-semibold">{u?.n ?? 0}× dipakai</p>
                        <p>{Math.round((u?.hours ?? 0) / 24)} hari</p>
                      </div>
                      {!r.active && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs">Nonaktif</span>}
                      <Pencil className="size-4 text-slate-400 group-open:text-blue-800" />
                    </summary>
                    <div className="mt-2 mb-4 rounded-xl bg-slate-50 p-4">
                      <ResourceForm type={type} resource={r} />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
          <details className="mt-4 rounded-xl ring-1 ring-dashed ring-slate-300">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium text-blue-800">
              <Plus className="size-4" /> Tambah kendaraan
            </summary>
            <div className="border-t border-slate-200 p-4">
              <ResourceForm type={type} />
            </div>
          </details>
        </Card>
      ))}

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
