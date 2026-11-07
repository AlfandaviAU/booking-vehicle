import Link from "next/link";
import { CalendarRange, Car, ClipboardList, FileSpreadsheet, LayoutDashboard, LogOut, MessageSquareWarning, Users } from "lucide-react";
import { adminLogout } from "@/app/actions/admin-session";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/pengajuan", label: "Pengajuan", icon: ClipboardList },
  { href: "/admin/kalender", label: "Kalender", icon: CalendarRange },
  { href: "/admin/pengaduan", label: "Pengaduan", icon: MessageSquareWarning },
  { href: "/admin/rekap", label: "Rekapitulasi", icon: FileSpreadsheet },
  { href: "/admin/sumber-daya", label: "Kendaraan", icon: Car },
  { href: "/admin/pengguna", label: "Pengguna", icon: Users },
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div>
      <div className="-mx-4 mb-6 flex items-center gap-2 border-y border-slate-200 bg-white p-1.5 shadow-sm sm:mx-0 sm:mb-8 sm:rounded-xl sm:border-0 sm:ring-1 sm:ring-slate-200">
        <span className="hidden px-3 text-xs font-semibold tracking-wide text-slate-500 uppercase sm:block">Admin</span>
        <nav aria-label="Menu admin" className="flex min-w-0 flex-1 gap-1 overflow-x-auto [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:none] sm:[mask-image:none]">
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-slate-700 hover:bg-slate-100"
            >
              <Icon className="size-4" /> {label}
            </Link>
          ))}
        </nav>
        <form action={adminLogout}>
          <button className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100" title="Keluar admin">
            <LogOut className="size-4" /> <span className="hidden sm:inline">Keluar</span>
          </button>
        </form>
      </div>
      {children}
    </div>
  );
}
