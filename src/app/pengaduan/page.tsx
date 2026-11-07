import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, MessageSquareWarning, Plus } from "lucide-react";
import { ComplaintStatusBadge, themeLabel } from "@/components/complaint-detail";
import { Card, LinkButton, PageHeader, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listMyComplaints } from "@/lib/complaints";
import { formatShortDate } from "@/lib/time";

export const metadata: Metadata = { title: "Pengaduan Saya", robots: { index: false } };

export default function Page() {
  return (
    <>
      <PageHeader
        title="Pengaduan Saya"
        description="Pengaduan internal yang Anda sampaikan dan tanggapan dari Subbagian Umum."
        actions={
          <LinkButton href="/pengaduan/baru" className="min-h-11">
            <Plus className="size-4" /> Buat Pengaduan
          </LinkButton>
        }
      />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const user = await requireUser("/pengaduan");
  const rows = await listMyComplaints(user.email);
  if (!rows.length)
    return (
      <Card className="text-center">
        <MessageSquareWarning className="mx-auto size-10 text-slate-300" />
        <p className="mt-2 text-slate-600">Belum ada pengaduan.</p>
        <LinkButton href="/pengaduan/baru" variant="secondary" className="mt-4">
          Buat Pengaduan
        </LinkButton>
      </Card>
    );
  return (
    <Card className="p-0 sm:p-0">
      <ul className="divide-y divide-slate-100">
        {rows.map((c) => (
          <li key={c.id}>
            <Link href={`/pengaduan/${c.code}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50 sm:px-6">
              <MessageSquareWarning className="size-5 shrink-0 text-blue-800" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{c.subject}</p>
                <p className="truncate text-sm text-slate-500">
                  {themeLabel(c)} · {formatShortDate(c.createdAt)}
                </p>
                <div className="mt-1 sm:hidden">
                  <ComplaintStatusBadge status={c.status} />
                </div>
              </div>
              <div className="hidden sm:block">
                <ComplaintStatusBadge status={c.status} />
              </div>
              <ChevronRight className="size-4 shrink-0 text-slate-400" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
