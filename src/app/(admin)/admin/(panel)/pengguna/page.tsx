import type { Metadata } from "next";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { ManageUserButtons, ResetPasswordButton } from "@/components/account-forms";
import { Alert, Badge, Button, Card, Input, PageHeader, Skeleton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { RESET_PASSWORD } from "@/lib/constants";
import { listUsers } from "@/lib/data";

export const metadata: Metadata = { title: "Pengguna", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/admin/pengguna">) {
  return (
    <>
      <PageHeader
        title="Pengguna"
        description="Daftar akun pegawai. Jika pegawai lupa password, reset passwordnya lalu minta pegawai segera menggantinya lewat menu Ganti Password. Nonaktifkan akun untuk memblokir akses tanpa menghapusnya. Operator menerima email setiap ada laporan Kendala Lapangan."
      />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/pengguna">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const rows = await listUsers(q);

  return (
    <Card className="space-y-4">
      <Alert tone="warning">
        Reset mengubah password akun menjadi <code className="font-semibold">{RESET_PASSWORD}</code>.
      </Alert>
      <form className="flex gap-2" role="search">
        <Input name="q" defaultValue={q} placeholder="Cari nama atau email" aria-label="Cari pengguna" />
        <Button type="submit" variant="secondary">
          <Search className="size-4" /> Cari
        </Button>
      </form>
      {rows.length ? (
        <ul className="divide-y divide-slate-100">
          {rows.map((u) => (
            <li key={u.id} className="flex flex-wrap items-start gap-3 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate font-medium">{u.name}</p>
                <p className="truncate text-sm text-slate-500">{u.email}</p>
                {(u.deactivatedAt || u.isOperator) && (
                  <div className="mt-1 flex gap-2">
                    {u.isOperator && <Badge tone="info">Operator</Badge>}
                    {u.deactivatedAt && <Badge>Nonaktif</Badge>}
                  </div>
                )}
              </div>
              {!u.deactivatedAt && <ResetPasswordButton id={u.id} email={u.email} />}
              <ManageUserButtons id={u.id} email={u.email} active={!u.deactivatedAt} operator={u.isOperator} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-slate-500">{q ? "Tidak ada pengguna yang cocok." : "Belum ada akun terdaftar."}</p>
      )}
    </Card>
  );
}
