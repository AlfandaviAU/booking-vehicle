import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, MessageSquareReply } from "lucide-react";
import { ComplaintDetail, ComplaintFiles, ComplaintTimeline } from "@/components/complaint-detail";
import { Alert, Card, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { complaintDetail, getComplaintByCode } from "@/lib/complaints";
import { formatShortDate, formatTime } from "@/lib/time";

export const metadata: Metadata = { title: "Status Pengaduan", robots: { index: false } };

export default function Page(props: PageProps<"/pengaduan/[code]">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<Skeleton className="h-[600px]" />}>
        <Detail {...props} />
      </Suspense>
    </div>
  );
}

async function Detail({ params, searchParams }: PageProps<"/pengaduan/[code]">) {
  const { code } = await params;
  const user = await requireUser(`/pengaduan/${code}`);
  const sp = await searchParams;
  const c = await getComplaintByCode(code);
  if (!c || c.email !== user.email) notFound();
  const { files, events } = await complaintDetail(c.id);

  return (
    <div className="space-y-6">
      {sp.baru === "1" && (
        <Alert tone="success">
          <span className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>
              Pengaduan terkirim dengan kode <b className="font-mono">{c.code}</b>. Tanggapan akan dikirim ke email Anda dan tampil di halaman ini.
            </span>
          </span>
        </Alert>
      )}
      <h1 className="text-2xl font-bold">Status Pengaduan</h1>

      {c.response && (
        <Card className="ring-2 ring-brand-200">
          <h2 className="flex items-center gap-2 font-semibold text-brand-900">
            <MessageSquareReply className="size-5" /> Tanggapan Subbagian Umum
          </h2>
          <p className="mt-3 text-sm whitespace-pre-line text-slate-800">{c.response}</p>
          {c.respondedAt && (
            <p className="mt-3 text-xs text-slate-500">
              {formatShortDate(c.respondedAt)} {formatTime(c.respondedAt)} WIB
            </p>
          )}
        </Card>
      )}

      <Card>
        <ComplaintDetail complaint={c} />
      </Card>
      <Card>
        <h2 className="mb-4 font-semibold">Lampiran</h2>
        <ComplaintFiles files={files} base="/pengaduan/lampiran" />
      </Card>
      <Card>
        <h2 className="mb-4 font-semibold">Riwayat</h2>
        <ComplaintTimeline events={events} />
      </Card>
      <div className="flex flex-wrap gap-4 text-sm">
        <Link href="/pengaduan" className="text-brand-800 hover:underline">← Pengaduan Saya</Link>
        <Link href="/pengaduan/baru" className="text-brand-800 hover:underline">Buat pengaduan lain</Link>
      </div>
    </div>
  );
}
