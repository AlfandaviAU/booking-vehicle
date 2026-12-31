import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ExternalLink } from "lucide-react";
import { resetLanding } from "@/app/actions/landing";
import { ConfirmButton } from "@/components/confirm-button";
import { LandingForm } from "@/components/landing-form";
import { Alert, LinkButton, PageHeader, Skeleton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { readLanding } from "@/lib/landing-content";
import { formatShortDate, formatTime } from "@/lib/time";

export const metadata: Metadata = { title: "Halaman Depan", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/admin/halaman-depan">) {
  return (
    <>
      <PageHeader
        title="Halaman Depan"
        description="Ubah tulisan di halaman depan portal, yang terlihat oleh semua orang tanpa perlu masuk. Perubahan langsung tampil setelah disimpan."
        actions={<LinkButton href="/" target="_blank" variant="secondary"><ExternalLink className="size-4" /> Lihat halaman</LinkButton>}
      />
      <Suspense fallback={<Skeleton className="h-[800px]" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/halaman-depan">["searchParams"] }) {
  await requireAdmin();
  await connection();
  const sp = await searchParams;
  const { content, updatedAt } = await readLanding();
  return (
    <div className="space-y-5">
      {sp.tersimpan && updatedAt && <Alert tone="success">Halaman depan tersimpan dan sudah tampil.</Alert>}
      {sp.direset && !updatedAt && <Alert tone="success">Halaman depan kembali memakai teks awal.</Alert>}
      {updatedAt && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">Terakhir diubah {formatShortDate(updatedAt)}, {formatTime(updatedAt)} WIB</p>
          <form action={resetLanding}>
            <ConfirmButton variant="secondary" danger title="Kembalikan teks awal?" body="Semua perubahan pada halaman depan akan dihapus dan diganti dengan teks bawaan. Tindakan ini tidak dapat dibatalkan." confirmLabel="Kembalikan teks awal">
              Kembalikan teks awal
            </ConfirmButton>
          </form>
        </div>
      )}
      {/* A save or reset starts the form again from the stored text. */}
      <LandingForm key={updatedAt?.getTime() ?? 0} initial={content} />
    </div>
  );
}
