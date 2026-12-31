import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ComplaintDetail, ComplaintFiles, ComplaintTimeline } from "@/components/complaint-detail";
import { RespondPanel } from "@/components/respond-panel";
import { Card, Skeleton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { complaintDetail, getComplaintById } from "@/lib/complaints";

export const metadata: Metadata = { title: "Detail Pengaduan", robots: { index: false } };

export default function Page({ params }: PageProps<"/admin/pengaduan/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[700px]" />}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/pengaduan/[id]">["params"] }) {
  await requireAdmin();
  const c = await getComplaintById((await params).id);
  if (!c) notFound();
  const { files, events } = await complaintDetail(c.id);
  return (
    <div className="space-y-6">
      <Link href="/admin/pengaduan" className="inline-flex min-h-10 items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="size-4" /> Kembali ke daftar
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <ComplaintDetail complaint={c} hideIdentity />
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Lampiran</h2>
            <ComplaintFiles files={files} base="/admin/pengaduan/lampiran" />
          </Card>
          <Card>
            <h2 className="mb-4 font-semibold">Riwayat</h2>
            <ComplaintTimeline events={events} />
          </Card>
        </div>
        <Card className="h-fit lg:sticky lg:top-24">
          <h2 className="mb-4 font-semibold">Tindak Lanjut</h2>
          <RespondPanel id={c.id} status={c.status} response={c.response} />
        </Card>
      </div>
    </div>
  );
}
