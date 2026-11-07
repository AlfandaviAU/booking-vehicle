import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin-login-form";
import { Card } from "@/components/ui";

// Not linked anywhere; deliberately generic.
export const metadata: Metadata = { title: "Masuk", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <div className="mx-auto mt-10 max-w-sm">
      <Card>
        <AdminLoginForm />
      </Card>
    </div>
  );
}
