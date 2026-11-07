import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Car, FilePlus2, KeyRound } from "lucide-react";
import { Card, LinkButton, PageHeader, Skeleton, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listMyBookings } from "@/lib/data";
import { canReturn } from "@/lib/returns";
import { formatRange, todayWib } from "@/lib/time";

export const metadata: Metadata = { title: "Pengajuan Saya", robots: { index: false } };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Pengajuan Saya"
        description="Semua pengajuan yang Anda kirim dengan akun ini."
        actions={
          <>
            <LinkButton href="/kendaraan/ajukan"><Car className="size-4" /> Ajukan Peminjaman</LinkButton>
          </>
        }
      />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const user = await requireUser("/saya");
  const rows = await listMyBookings(user.email);
  const now = new Date();
  const today = todayWib(now);
  const upcoming = rows.filter(({ booking: b }) => b.endAt >= now);
  const past = rows.filter(({ booking: b }) => b.endAt < now);

  if (!rows.length)
    return (
      <Card className="text-center">
        <FilePlus2 className="mx-auto size-10 text-slate-300" />
        <p className="mt-2 text-slate-600">Belum ada pengajuan.</p>
      </Card>
    );

  return (
    <div className="space-y-6">
      {[["Akan datang", upcoming], ["Selesai / lampau", past]].map(([title, list]) =>
        (list as typeof rows).length ? (
          <section key={title as string}>
            <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">{title as string}</h2>
            <Card className="p-0 sm:p-0">
              <ul className="divide-y divide-slate-100">
                {(list as typeof rows).map(({ booking: b, resource: r, returnId }) => (
                  <li key={b.id}>
                    <Link href={`/pengajuan/${b.code}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-slate-50 sm:px-6">
                      <Car className="size-5 shrink-0 text-blue-800" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{b.destination ?? b.activity}</p>
                        <p className="truncate text-sm text-slate-500">{r.name} · {formatRange(b.startAt, b.endAt)}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <StatusBadge status={b.status} />
                        {returnId ? (
                          <span className="text-xs text-emerald-700">Sudah dikembalikan</span>
                        ) : canReturn(b, today) ? (
                          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                            <KeyRound className="size-3" /> Isi pengembalian
                          </span>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        ) : null,
      )}
    </div>
  );
}
