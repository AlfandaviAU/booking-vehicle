import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin-login-form";
import { Logo } from "@/components/logo";
import { Card } from "@/components/ui";

// Not linked anywhere; deliberately generic.
export const metadata: Metadata = { title: "Masuk", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <main id="konten" className="grid min-h-dvh place-items-center px-5 py-12">
      <div className="w-full max-w-sm">
        <Logo />
        <Card className="mt-6">
          <AdminLoginForm />
        </Card>
      </div>
    </main>
  );
}
