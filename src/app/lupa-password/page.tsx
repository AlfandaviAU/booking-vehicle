import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/account-forms";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Lupa Password", robots: { index: false } };

export default function Page() {
  return (
    <AuthShell title="Lupa Password">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
