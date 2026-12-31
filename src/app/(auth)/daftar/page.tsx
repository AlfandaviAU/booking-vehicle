import type { Metadata } from "next";
import { StartRegistrationForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";

export const metadata: Metadata = { title: "Daftar Akun", robots: { index: false } };

export default function RegisterPage() {
  return (
    <AuthShell title="Daftar Akun">
      <StartRegistrationForm />
    </AuthShell>
  );
}
