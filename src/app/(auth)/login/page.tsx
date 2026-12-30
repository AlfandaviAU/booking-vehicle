import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth-forms";
import { AuthShell, safeNext } from "@/components/auth-shell";
import { Alert, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Masuk", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell title="Masuk" description="Gunakan email dan password akun Anda.">
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  return (
    <>
      {sp.keluar === "1" && <Alert tone="success">Anda sudah keluar.</Alert>}
      <LoginForm next={safeNext(sp.next)} />
    </>
  );
}
