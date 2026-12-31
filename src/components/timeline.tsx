import type { BookingEvent } from "@/db/schema";
import { formatShortDate, formatTime } from "@/lib/time";
import { cn } from "./ui";

const LABEL: Record<string, string> = {
  diajukan: "Diajukan",
  disetujui: "Disetujui",
  dialihkan: "Dialihkan",
  ditolak: "Ditolak",
  dibatalkan: "Dibatalkan",
  diblokir: "Diblokir",
  dikembalikan: "Pengembalian dicatat",
  pengembalian_disetujui: "Pengembalian disetujui",
  driver: "Driver diperbarui",
};
const DOT: Record<string, string> = {
  diajukan: "bg-amber-500",
  disetujui: "bg-emerald-600",
  dialihkan: "bg-sky-600",
  ditolak: "bg-rose-600",
  dibatalkan: "bg-slate-500",
  diblokir: "bg-slate-600",
  dikembalikan: "bg-brand-700",
  pengembalian_disetujui: "bg-emerald-600",
};

/** Audit trail: who did what, and when. */
export function Timeline({ events }: { events: BookingEvent[] }) {
  if (!events.length) return null;
  return (
    <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className={cn("absolute top-1 -left-[27px] size-3 rounded-full ring-4 ring-white", DOT[e.action] ?? "bg-slate-400")} />
          <p className="text-sm">
            <span className="font-semibold">{LABEL[e.action] ?? e.action}</span>{" "}
            <span className="text-slate-500">oleh {e.actor}</span>
          </p>
          <p className="text-xs text-slate-500">
            {formatShortDate(e.createdAt)} {formatTime(e.createdAt)} WIB
          </p>
          {e.note && <p className="mt-1 text-sm text-slate-700">{e.note}</p>}
        </li>
      ))}
    </ol>
  );
}
