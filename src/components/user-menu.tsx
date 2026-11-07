import { CalendarDays, ClipboardList, FilePlus2, KeyRound, LogOut, MessageSquareWarning } from "lucide-react";
import { signOut } from "@/app/actions/session";
import { getUser } from "@/lib/auth";
import { MobileMenu, NavLink } from "./nav";

const nav = [
  { href: "/kendaraan", label: "Jadwal", icon: CalendarDays },
  { href: "/kendaraan/ajukan", label: "Ajukan", icon: FilePlus2 },
  { href: "/saya", label: "Pengajuan Saya", icon: ClipboardList },
  { href: "/pengaduan", label: "Pengaduan", icon: MessageSquareWarning },
] as const;

/** Header navigation, shown only when signed in. (No admin link: the admin area is hidden.) */
export async function UserMenu() {
  const user = await getUser();
  if (!user) return null;
  const items = nav.map(({ href, label, icon: Icon }) => ({ href, label, icon: <Icon className="size-4" aria-hidden /> }));
  return (
    <>
      {/* md and up: inline */}
      <div className="hidden items-center gap-1 md:flex">
        {items.map((i) => (
          <NavLink key={i.href} {...i} />
        ))}
        <NavLink href="/ganti-password" label="Ganti Password" icon={<KeyRound className="size-4" aria-hidden />} iconOnly />
        <span className="hidden max-w-40 truncate pl-2 text-xs text-blue-200 lg:block" title={user.email}>
          {user.name}
        </span>
        <form action={signOut}>
          <button className="flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-blue-100 hover:bg-white/10 hover:text-white" title="Keluar">
            <LogOut className="size-4" aria-hidden />
            <span className="hidden lg:inline">Keluar</span>
          </button>
        </form>
      </div>
      {/* phones: menu button */}
      <MobileMenu
        user={{ name: user.name, email: user.email }}
        items={[...items, { href: "/ganti-password", label: "Ganti Password", icon: <KeyRound className="size-4" aria-hidden /> }]}
        signOut={
          <form action={signOut}>
            <button className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-base text-rose-700 hover:bg-rose-50">
              <LogOut className="size-5" aria-hidden /> Keluar
            </button>
          </form>
        }
      />
    </>
  );
}
