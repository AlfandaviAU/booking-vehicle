import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { StartRegistrationForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";
import { Skeleton } from "@/components/ui";
import { allowedDomainsText, registrationDomain } from "@/lib/auth";

export const metadata: Metadata = { title: "Daftar Akun", robots: { index: false } };

export default function RegisterPage() {
  return (
    <AuthShell title="Daftar Akun">
      <Suspense fallback={<Skeleton className="h-72" />}>
        <Body />
      </Suspense>
    </AuthShell>
  );
}

async function Body() {
  await connection(); // read the allowed domain at request time (env differs per deployment)
  return <StartRegistrationForm domain={registrationDomain()} domainText={allowedDomainsText()} />;
}
