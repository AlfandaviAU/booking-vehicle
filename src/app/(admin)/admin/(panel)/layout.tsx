import { Suspense } from "react";
import { adminLogout } from "@/app/actions/admin-session";
import { AccountBox } from "@/components/account-box";
import { Shell } from "@/components/shell";
import { Skeleton } from "@/components/ui";
import { getAdmin } from "@/lib/auth";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Shell kind="admin" account={<Suspense fallback={<Skeleton className="h-16" />}><Account /></Suspense>}>
      {children}
    </Shell>
  );
}

async function Account() {
  const admin = await getAdmin();
  return admin && <AccountBox name={admin.name} detail="Administrator" signOut={adminLogout} />;
}
