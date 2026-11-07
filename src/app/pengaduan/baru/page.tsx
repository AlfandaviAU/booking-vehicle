import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ShieldCheck } from "lucide-react";
import { ComplaintForm } from "@/components/complaint-form";
import { Card, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { uploadPrefix } from "@/lib/complaints";
import { OFFICE_NAME } from "@/lib/constants";
import { todayWib } from "@/lib/time";

export const metadata: Metadata = { title: "Buat Pengaduan", robots: { index: false } };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 overflow-hidden rounded-2xl bg-blue-900 text-white shadow-sm">
        <div className="h-2 bg-amber-400" />
        <div className="p-5 sm:p-6">
          <p className="text-xs font-semibold tracking-widest text-amber-300 uppercase">Formulir Pengaduan Internal</p>
          <h1 className="mt-1 text-2xl font-bold">Pengaduan {OFFICE_NAME}</h1>
          <p className="mt-2 text-blue-100">
            Sampaikan keluhan atau temuan terkait pelayanan dan lingkungan kerja. Sertakan bukti pelayanan dan dokumen pendukung agar dapat segera ditindaklanjuti.
          </p>
          <p className="mt-2 flex items-start gap-2 text-sm text-blue-200">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            Lampiran disimpan privat. Anda dapat merahasiakan identitas dari petugas yang menindaklanjuti.
          </p>
        </div>
      </div>
      <Card>
        <p className="mb-6 text-xs text-slate-500">
          <span className="text-rose-600">*</span> Wajib diisi
        </p>
        <Suspense fallback={<Skeleton className="h-[900px]" />}>
          <Loader />
        </Suspense>
      </Card>
    </div>
  );
}

async function Loader() {
  await connection();
  const user = await requireUser("/pengaduan/baru");
  return <ComplaintForm user={{ email: user.email, name: user.name }} prefix={uploadPrefix(user.email)} today={todayWib()} />;
}
