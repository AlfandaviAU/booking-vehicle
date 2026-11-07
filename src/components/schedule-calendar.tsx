"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarRange, ChevronLeft, ChevronRight, FileText, MapPin, Users } from "lucide-react";
import { addDays, dateToWib, formatDate, formatMonth, formatShortDate, formatTime, isWholeDays, lastDay, shiftMonth, startOfWibDay } from "@/lib/time";
import { cn } from "./ui";

export type CalendarEvent = {
  id: string;
  resourceId: number;
  resourceName: string;
  color: string;
  start: string; // ISO
  end: string; // ISO
  title: string;
  /** Nomor dasar penugasan (vehicle requests) */
  reference?: string;
  employee: string;
  unit: string;
  extra?: string;
  status: "disetujui" | "dialihkan" | "menunggu";
  isBlock?: boolean;
  /** Admin view: link to the booking detail */
  href?: string;
};

export type CalendarResource = { id: number; name: string; detail: string | null; color: string };

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function ScheduleCalendar({
  month,
  today,
  events,
  resources,
  basePath,
}: {
  month: string; // YYYY-MM
  today: string; // YYYY-MM-DD (WIB)
  events: CalendarEvent[];
  resources: CalendarResource[];
  basePath: string;
}) {
  const [filter, setFilter] = useState<number | "all">("all");
  const [selected, setSelected] = useState<string>(
    today.startsWith(month) ? today : `${month}-01`,
  );

  const parsed = useMemo(
    () => events.map((e) => ({ ...e, s: new Date(e.start), e: new Date(e.end) })),
    [events],
  );
  const visible = filter === "all" ? parsed : parsed.filter((e) => e.resourceId === filter);

  // Monday-first 6-week grid
  const first = `${month}-01`;
  const dow = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const gridStart = addDays(first, -dow);
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));

  const eventsOn = (day: string) => {
    const from = startOfWibDay(day);
    const to = startOfWibDay(addDays(day, 1));
    return visible.filter((e) => e.s < to && e.e > from);
  };

  const selectedEvents = eventsOn(selected);
  const shownResources = filter === "all" ? resources : resources.filter((r) => r.id === filter);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <section className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="flex items-center gap-1">
            <Link
              href={monthHref(basePath, shiftMonth(month, -1))}
              className="rounded-lg p-2 hover:bg-slate-100"
              aria-label="Bulan sebelumnya"
              scroll={false}
            >
              <ChevronLeft className="size-5" />
            </Link>
            <h2 className="min-w-40 text-center text-lg font-semibold capitalize">
              {formatMonth(month)}
            </h2>
            <Link
              href={monthHref(basePath, shiftMonth(month, 1))}
              className="rounded-lg p-2 hover:bg-slate-100"
              aria-label="Bulan berikutnya"
              scroll={false}
            >
              <ChevronRight className="size-5" />
            </Link>
            {!today.startsWith(month) && (
              <Link
                href={basePath}
                className="ml-1 rounded-lg px-3 py-1.5 text-sm ring-1 ring-slate-300 hover:bg-slate-50"
                scroll={false}
              >
                Hari ini
              </Link>
            )}
          </div>
          <select
            aria-label="Filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="min-h-10 rounded-lg border-0 py-1.5 pr-8 pl-3 text-base ring-1 ring-slate-300 sm:text-sm"
          >
            <option value="all">Semua ({resources.length})</option>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-7 border-b border-slate-200 text-center text-xs font-medium text-slate-500">
          {WEEKDAYS.map((d) => (
            <div key={d} className="py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day) => {
            const list = eventsOn(day);
            const inMonth = day.startsWith(month);
            const isSel = day === selected;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelected(day)}
                className={cn(
                  "flex min-h-16 flex-col items-stretch gap-1 border-r border-b border-slate-100 p-1 text-left transition sm:min-h-24 sm:p-1.5",
                  !inMonth && "bg-slate-50/70 text-slate-400",
                  isSel ? "bg-blue-50 ring-2 ring-blue-700 ring-inset" : "hover:bg-slate-50",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-full text-xs font-medium",
                    day === today && "bg-blue-800 text-white",
                  )}
                >
                  {Number(day.slice(8))}
                </span>
                <span className="hidden flex-col gap-0.5 sm:flex">
                  {list.slice(0, 3).map((e) => (
                    <span
                      key={e.id}
                      className={cn(
                        "truncate rounded px-1 py-0.5 text-[11px] leading-tight text-white",
                        e.status === "menunggu" && "opacity-55 outline-1 outline-dashed outline-slate-700",
                        e.isBlock && "line-through",
                      )}
                      style={{ background: e.isBlock ? "#475569" : e.color }}
                      title={`${e.resourceName}: ${e.title}`}
                    >
                      {isWholeDays(e.s, e.e) ? "" : `${formatTime(e.s)} `}{e.resourceName}
                    </span>
                  ))}
                  {list.length > 3 && (
                    <span className="px-1 text-[11px] text-slate-500">+{list.length - 3} lagi</span>
                  )}
                </span>
                {list.length > 0 && (
                  <span className="flex flex-wrap gap-0.5 sm:hidden">
                    {list.slice(0, 4).map((e) => (
                      <span key={e.id} className="size-1.5 rounded-full" style={{ background: e.color }} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <aside className="space-y-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <h3 className="font-semibold capitalize">{formatDate(startOfWibDay(selected))}</h3>
          <p className="text-sm text-slate-500">Ketersediaan kendaraan pada tanggal ini</p>
          <ul className="mt-4 space-y-2">
            {shownResources.map((r) => {
              const busy = selectedEvents.find((e) => e.resourceId === r.id && e.status !== "menunggu");
              return (
                <li key={r.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{r.name}</span>
                    {r.detail && <span className="block truncate text-xs text-slate-500">{r.detail}</span>}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                      !busy ? "bg-emerald-100 text-emerald-800" : busy.isBlock ? "bg-slate-600 text-white" : "bg-amber-100 text-amber-800",
                    )}
                  >
                    {!busy ? "Tersedia" : busy.isBlock ? "Tidak tersedia" : "Dipakai"}
                  </span>
                </li>
              );
            })}
            {shownResources.length === 0 && <p className="text-sm text-slate-500">Belum ada data.</p>}
          </ul>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <h3 className="font-semibold">Jadwal</h3>
          {selectedEvents.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Tidak ada jadwal pada tanggal ini.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {selectedEvents.map((e) => (
                <li key={e.id} className={cn("rounded-xl border-l-4 bg-slate-50 p-3", e.status === "menunggu" && "border-dashed opacity-75")} style={{ borderColor: e.isBlock ? "#475569" : e.color }}>
                  <p className="font-medium">
                    {e.isBlock && <span className="mr-1.5 rounded bg-slate-600 px-1.5 text-[11px] text-white">Tidak tersedia</span>}
                    {e.status === "menunggu" && <span className="mr-1.5 rounded bg-amber-100 px-1.5 text-[11px] text-amber-800">menunggu</span>}
                    {e.href ? <Link href={e.href} className="text-blue-800 hover:underline">{e.title}</Link> : e.title}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                    <MapPin className="size-3.5" /> {e.resourceName}
                    {e.status === "dialihkan" && (
                      <span className="rounded bg-sky-100 px-1.5 text-[11px] text-sky-800">dialihkan</span>
                    )}
                  </p>
                  <p className="flex items-center gap-1.5 text-sm text-slate-600">
                    <CalendarRange className="size-3.5" /> {rangeText(e.s, e.e, selected)}
                  </p>
                  {e.reference && (
                    <p className="flex items-center gap-1.5 text-sm text-slate-600">
                      <FileText className="size-3.5" /> {e.reference}
                    </p>
                  )}
                  {!e.isBlock && (
                    <p className="flex items-center gap-1.5 text-sm text-slate-600">
                      <Users className="size-3.5" /> {e.employee} · {e.unit}
                    </p>
                  )}
                  {e.extra && <p className="mt-1 text-xs text-slate-500">{e.extra}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}

function monthHref(basePath: string, month: string) {
  return `${basePath}${basePath.includes("?") ? "&" : "?"}bulan=${month}`;
}

function rangeText(s: Date, e: Date, day: string) {
  if (isWholeDays(s, e)) {
    const a = dateToWib(s).date;
    const b = lastDay(e);
    return a === b ? "1 hari" : `${formatShortDate(s)} – ${formatShortDate(startOfWibDay(b))}`;
  }
  const sd = dateToWib(s).date;
  const ed = dateToWib(e).date;
  const left = sd === day ? formatTime(s) : `${sd.slice(8)}/${sd.slice(5, 7)} ${formatTime(s)}`;
  const right = ed === day ? formatTime(e) : `${ed.slice(8)}/${ed.slice(5, 7)} ${formatTime(e)}`;
  return `${left} – ${right} WIB`;
}
