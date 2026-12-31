import type { Metadata } from "next";
import { Suspense } from "react";
import { KeyRound } from "lucide-react";
import { ConfirmReturnForm } from "@/components/confirm-return-form";
import { ReturnSummary } from "@/components/return-summary";
import { Card, EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { requireOperator } from "@/lib/auth";
import { listReturnsToCheck } from "@/lib/data";
import { formatRange } from "@/lib/time";

export const metadata: Metadata = { title: "Cek Pengembalian" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      {/* Everything is behind the check, so others see nothing of this page. */}
      <Suspense fallback={<Skeleton className="h-[400px]" />}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const user = await requireOperator("/pengembalian");
  return (
    <>
      <PageHeader title="Cek Pengembalian" description="Periksa kendaraan yang dikembalikan pegawai, lalu setujui." />
      <List email={user.email} />
    </>
  );
}

async function List({ email }: { email: string }) {
  const rows = await listReturnsToCheck();
  if (!rows.length)
    return (
      <Card>
        <EmptyState icon={<KeyRound />} title="Tidak ada pengembalian yang menunggu">Pengembalian baru dari pegawai akan muncul di sini.</EmptyState>
      </Card>
    );
  return (
    <ul className="space-y-4">
      {rows.map(({ booking: b, resource: r, ret }) => (
        <li key={b.id}>
          <Card>
            <h2 className="text-lg font-bold">{r.name}{r.detail && ` (${r.detail})`}</h2>
            <p className="mt-1 mb-4 text-sm text-slate-600">{b.employeeName}, {b.unit}. {formatRange(b.startAt, b.endAt)}. <span className="font-mono">{b.code}</span></p>
            <ReturnSummary ret={ret} />
            {b.email === email ? (
              <p className="mt-5 border-t border-slate-200 pt-5 text-sm text-slate-600">Ini pengembalian Anda sendiri. Admin atau operator lain yang menyetujuinya.</p>
            ) : (
              <ConfirmReturnForm id={b.id} />
            )}
          </Card>
        </li>
      ))}
    </ul>
  );
}
