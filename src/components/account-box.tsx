import { LogOut } from "lucide-react";

/** Signed-in account with a sign-out button, at the bottom of the sidebar and phone menu. */
export function AccountBox({ name, detail, signOut }: { name: string; detail: string; signOut: () => Promise<void> }) {
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-semibold" aria-hidden>{initials}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="truncate text-xs text-slate-500" title={detail}>{detail}</p>
      </div>
      <form action={signOut}>
        <button className="grid size-10 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-rose-700" aria-label="Keluar" title="Keluar">
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}
