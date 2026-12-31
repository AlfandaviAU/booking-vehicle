"use client";

import { Suspense, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays, CalendarRange, Car, ClipboardCheck, ClipboardList, FilePlus2, FileSpreadsheet, Home, KeyRound, LayoutDashboard, Menu,
  MessageSquareWarning, PanelsTopLeft, Siren, UserCheck, Users, Wrench, X, type LucideIcon,
} from "lucide-react";
import { InstallApp } from "./install-app";
import { BrandLogo, Logo } from "./logo";
import { cn } from "./ui";

type Item = { href: string; label: string; short?: string; icon: LucideIcon };
type Group = { title: string; items: Item[] };

const STAFF: Group[] = [
  {
    title: "Kendaraan dinas",
    items: [
      { href: "/beranda", label: "Beranda", icon: Home },
      { href: "/kendaraan", label: "Jadwal Kendaraan", short: "Jadwal", icon: CalendarDays },
      { href: "/kendaraan/ajukan", label: "Ajukan Peminjaman", short: "Ajukan", icon: FilePlus2 },
      { href: "/saya", label: "Pengajuan Saya", short: "Pengajuan", icon: ClipboardList },
      { href: "/kendala", label: "Kendala Lapangan", icon: Siren },
    ],
  },
  {
    title: "Lainnya",
    items: [
      { href: "/pengaduan", label: "Pengaduan Internal", icon: MessageSquareWarning },
      { href: "/ganti-password", label: "Ganti Password", icon: KeyRound },
    ],
  },
];
const OPERATOR: Group[] = [{ title: "Operator", items: [{ href: "/pengembalian", label: "Cek Pengembalian", icon: ClipboardCheck }] }];
const ADMIN: Group[] = [
  {
    title: "Layanan",
    items: [
      { href: "/admin", label: "Dasbor", icon: LayoutDashboard },
      { href: "/admin/pengajuan", label: "Pengajuan", icon: ClipboardList },
      { href: "/admin/kalender", label: "Kalender", icon: CalendarRange },
      { href: "/admin/kendala", label: "Kendala Lapangan", short: "Kendala", icon: Siren },
      { href: "/admin/pengaduan", label: "Pengaduan", icon: MessageSquareWarning },
      { href: "/admin/rekap", label: "Rekapitulasi", icon: FileSpreadsheet },
    ],
  },
  {
    title: "Manajemen Armada",
    items: [
      { href: "/admin/sumber-daya", label: "Kendaraan", icon: Car },
      { href: "/admin/driver", label: "Driver", icon: UserCheck },
      { href: "/admin/pemeliharaan", label: "Pemeliharaan", short: "Perawatan", icon: Wrench },
    ],
  },
  {
    title: "Data",
    items: [
      { href: "/admin/pengguna", label: "Pengguna", icon: Users },
      { href: "/admin/halaman-depan", label: "Halaman Depan", icon: PanelsTopLeft },
    ],
  },
];
const pick = (groups: Group[], hrefs: string[]) => hrefs.map((h) => groups.flatMap((g) => g.items).find((i) => i.href === h)!);
const TABS = {
  staff: pick(STAFF, ["/beranda", "/kendaraan", "/kendaraan/ajukan", "/saya"]),
  admin: pick(ADMIN, ["/admin", "/admin/pengajuan", "/admin/kendala", "/admin/pemeliharaan"]),
};

/** "/admin" and "/kendaraan" are only active on themselves, not on the pages below them. */
const isActive = (path: string, href: string) => path === href || (href !== "/admin" && href !== "/kendaraan" && path.startsWith(`${href}/`));

/** The current path is unknown while a dynamic route prerenders, so links show without a highlight first. */
function WithPath({ render }: { render: (path: string) => ReactNode }) {
  return (
    <Suspense fallback={render("")}>
      <Path render={render} />
    </Suspense>
  );
}
function Path({ render }: { render: (path: string) => ReactNode }) {
  return render(usePathname());
}

function Links({ groups }: { groups: Group[] }) {
  return (
    <WithPath
      render={(path) =>
        groups.map((g) => (
          <div key={g.title} className="mb-5 flex flex-col gap-1">
            <p className="mb-1 px-3 text-xs font-semibold text-slate-500">{g.title}</p>
            {g.items.map(({ href, label, icon: Icon }) => {
              const active = isActive(path, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-2xl px-3 text-[15px] font-semibold transition",
                    active ? "bg-brand text-white" : "text-slate-600 hover:bg-slate-100",
                  )}
                >
                  <Icon className={cn("size-[18px] shrink-0", active && "text-gold")} aria-hidden /> {label}
                </Link>
              );
            })}
          </div>
        ))
      }
    />
  );
}

/** Extra menu entry for operators. */
export function OperatorLinks() {
  return <Links groups={OPERATOR} />;
}

/** App frame: sidebar on wide screens, top bar + bottom tabs on phones. `account` holds the signed-in user and sign-out. */
export function Shell({ kind, account, extraNav, children }: { kind: "staff" | "admin"; account: ReactNode; extraNav?: ReactNode; children: ReactNode }) {
  const groups = kind === "admin" ? ADMIN : STAFF;
  const home = kind === "admin" ? "/admin" : "/beranda";
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:flex">
        <Link href={home} className="px-2" aria-label="Beranda"><Logo /></Link>
        <nav aria-label="Menu utama" className="mt-7 min-h-0 flex-1 overflow-y-auto"><Links groups={groups} />{extraNav}</nav>
        {account}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
          <Link href={home} className="flex items-center gap-3">
            <BrandLogo className="h-7" />
            <span className="text-sm font-bold">{kind === "admin" ? "Admin" : "MANDARA RAJA"}</span>
          </Link>
        </header>
        <main id="konten" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 lg:px-8 lg:pt-8 lg:pb-12">{children}</main>
      </div>

      <nav aria-label="Menu cepat" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg px-1">
          <WithPath
            render={(path) =>
              TABS[kind].map(({ href, label, short, icon: Icon }) => {
                const active = isActive(path, href);
                return (
                  <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(tab, active ? "text-brand" : "text-slate-500")}>
                    <span className={cn("grid h-8 w-14 place-items-center rounded-full", active && "bg-brand text-gold")}><Icon className="size-5" aria-hidden /></span>
                    {short ?? label}
                  </Link>
                );
              })
            }
          />
          <button type="button" onClick={() => menu.current?.showModal()} className={cn(tab, "text-slate-500")}>
            <span className="grid h-8 w-14 place-items-center"><Menu className="size-5" aria-hidden /></span>
            Menu
          </button>
        </div>
      </nav>

      <dialog
        ref={menu}
        aria-label="Menu"
        onClick={(e) => {
          // the backdrop itself, or any link inside
          if (e.target === e.currentTarget || (e.target as Element).closest("a")) close();
        }}
        className="mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-lg rounded-t-3xl bg-white text-slate-900 backdrop:bg-brand-950/50 lg:hidden"
      >
        <div className="safe-bottom p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-lg font-bold">Menu</p>
            <button type="button" onClick={close} className="grid size-11 place-items-center rounded-full hover:bg-slate-100" aria-label="Tutup menu"><X className="size-5" /></button>
          </div>
          <nav aria-label="Semua menu"><Links groups={groups} />{extraNav}</nav>
          {kind === "staff" && <InstallApp className="mb-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-gold-soft px-3 text-[15px] font-semibold" />}
          {account}
        </div>
      </dialog>
    </div>
  );
}
const tab = "flex flex-1 flex-col items-center gap-0.5 py-1.5 text-xs font-semibold";
