import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { eq } from "drizzle-orm";
import { db, users } from "@/db";
import { CompleteRegistrationForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";
import { Alert, Skeleton } from "@/components/ui";
import { isAllowedEmail } from "@/lib/auth";
import { readRegisterToken } from "@/lib/register-token";

// Keep the token out of Referer headers sent to other sites.
export const metadata: Metadata = { title: "Lanjutkan Pendaftaran", robots: { index: false }, referrer: "no-referrer" };

export default function Page({ searchParams }: PageProps<"/daftar/lanjut">) {
  return (
    <AuthShell title="Lanjutkan Pendaftaran">
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/daftar/lanjut">["searchParams"] }) {
  await connection(); // the expiry check depends on the current time: always request-time
  const { token } = await searchParams;
  const t = typeof token === "string" ? readRegisterToken(token) : null;
  if (!t || !isAllowedEmail(t.email))
    return (
      <div className="space-y-4">
        <Alert tone="error">Link pendaftaran tidak valid atau sudah kedaluwarsa (berlaku 30 menit).</Alert>
        <p className="text-center text-sm">
          <Link href="/daftar" className="inline-block py-2 font-semibold text-brand-800 hover:underline">Daftar ulang</Link>
        </p>
      </div>
    );
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, t.email));
  if (existing)
    return (
      <div className="space-y-4">
        <Alert tone="info">Email {t.email} sudah terdaftar.</Alert>
        <p className="text-center text-sm">
          <Link href="/login" className="inline-block py-2 font-semibold text-brand-800 hover:underline">Masuk</Link>
        </p>
      </div>
    );
  return <CompleteRegistrationForm token={token as string} email={t.email} />;
}
