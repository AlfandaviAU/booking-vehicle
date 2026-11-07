"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "./ui";

type Item = { href: string; label: string; icon: React.ReactNode };

/** "/kendaraan" is only active on itself, so it doesn't light up on "/kendaraan/ajukan". */
const isActive = (path: string, href: string) => path === href || (href !== "/kendaraan" && path.startsWith(`${href}/`));

export function NavLink({ href, label, icon, iconOnly }: Item & { iconOnly?: boolean }) {
  const path = usePathname();
  const active = isActive(path, href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      title={iconOnly ? label : undefined}
      className={cn(
        "flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm hover:bg-white/10 hover:text-white",
        active ? "bg-white/15 font-medium text-white" : "text-blue-100",
      )}
    >
      {icon}
      {iconOnly ? <span className="sr-only">{label}</span> : label}
    </Link>
  );
}

/** Phone menu: full-width panel with large tap targets; closes on navigation and Escape. */
export function MobileMenu({ user, items, signOut }: { user: { name: string; email: string }; items: Item[]; signOut: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const button = useRef<HTMLButtonElement>(null);
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) {
    setLastPath(path);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="grid size-11 place-items-center rounded-lg text-white hover:bg-white/10"
      >
        {open ? <X className="size-6" /> : <Menu className="size-6" />}
        <span className="sr-only">{open ? "Tutup menu" : "Buka menu"}</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 top-[var(--header-h,64px)] z-40 bg-slate-900/40" onClick={() => setOpen(false)} aria-hidden />
          <nav
            id="mobile-menu"
            aria-label="Menu utama"
            className="fixed inset-x-0 top-[var(--header-h,64px)] z-50 max-h-[calc(100dvh-var(--header-h,64px))] overflow-y-auto rounded-b-2xl bg-white p-3 text-slate-900 shadow-xl"
          >
            <div className="mb-2 rounded-xl bg-slate-50 px-3 py-2.5">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
            <ul className="space-y-1">
              {items.map((i) => {
                const active = isActive(path, i.href);
                return (
                  <li key={i.href}>
                    <Link
                      href={i.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-12 items-center gap-3 rounded-lg px-3 text-base [&_svg]:size-5",
                        active ? "bg-blue-50 font-semibold text-blue-900" : "hover:bg-slate-50",
                      )}
                    >
                      {i.icon} {i.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-2 border-t border-slate-100 pt-2">{signOut}</div>
          </nav>
        </>
      )}
    </div>
  );
}
