import { Suspense } from "react";
import { signOut } from "@/app/actions/session";
import { AccountBox } from "@/components/account-box";
import { OperatorLinks, Shell } from "@/components/shell";
import { Skeleton } from "@/components/ui";
import { getUser } from "@/lib/auth";

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell kind="staff" account={<Suspense fallback={<Skeleton className="h-16" />}><Account /></Suspense>} extraNav={<Suspense><OperatorNav /></Suspense>}>
      {children}
    </Shell>
  );
}

async function OperatorNav() {
  return (await getUser())?.isOperator && <OperatorLinks />;
}

async function Account() {
  const user = await getUser();
  return user && <AccountBox name={user.name} detail={user.email} signOut={signOut} />;
}
