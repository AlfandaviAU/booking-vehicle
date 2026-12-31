import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ConfirmResetForm } from "@/components/account-forms";
import { AuthShell } from "@/components/auth-shell";
import { Alert, Skeleton } from "@/components/ui";
import { readResetToken } from "@/lib/password-reset";

// Keep the token out of Referer headers sent to other sites.
export const metadata: Metadata = { title: "Reset Password", robots: { index: false }, referrer: "no-referrer" };

export default function Page({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthShell title="Reset Password">
      <Suspense fallback={<Skeleton className="h-40" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  await connection(); // the expiry check depends on the current time: always request-time
  const { token } = await searchParams;
  // Cheap pre-check (decrypt + expiry) so a dead link says so right away. The action checks everything again.
  if (typeof token !== "string" || !readResetToken(token))
    return (
      <div className="space-y-4">
        <Alert tone="error">Link reset tidak valid atau sudah kedaluwarsa.</Alert>
        <p className="text-center text-sm">
          <Link href="/lupa-password" className="font-semibold text-brand-800 hover:underline">Minta link baru</Link>
        </p>
      </div>
    );
  return <ConfirmResetForm token={token} />;
}
