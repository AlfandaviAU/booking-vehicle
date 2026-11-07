import type { Metadata } from "next";
import { Suspense } from "react";
import { ChangePasswordForm } from "@/components/account-forms";
import { AuthShell } from "@/components/auth-shell";
import { Alert, Skeleton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { RESET_PASSWORD } from "@/lib/constants";

export const metadata: Metadata = { title: "Ganti Password", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/ganti-password">) {
  return (
    <AuthShell title="Ganti Password">
      <Suspense fallback={<Skeleton className="h-72" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/ganti-password">["searchParams"] }) {
  const user = await requireUser("/ganti-password");
  const { reset } = await searchParams;
  return (
    <>
      {(reset === "1" || user.mustChangePassword) && (
        <Alert tone="warning">
          Password Anda sudah direset menjadi <code className="font-semibold">{RESET_PASSWORD}</code>. Isi itu sebagai
          password saat ini, lalu buat password baru. Menu lain dapat dipakai setelah password diganti.
        </Alert>
      )}
      <p className="text-sm text-slate-600">
        Akun: <span className="font-medium text-slate-900">{user.email}</span>
      </p>
      <ChangePasswordForm />
    </>
  );
}
