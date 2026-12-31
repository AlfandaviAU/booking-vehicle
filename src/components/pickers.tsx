"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type RefObject } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Clock } from "lucide-react";
import { addDays, shiftMonth } from "@/lib/time";
import { cn, inputClass } from "./ui";

/* ---------- shared popover ---------- */

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

/** Floats above everything (top layer, so no card can clip it), next to its anchor and always inside the screen. */
function Panel({ anchor, className, ...props }: ComponentProps<"div"> & { anchor: RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showPopover();
    const place = () => {
      const a = anchor.current!.getBoundingClientRect();
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      const below = window.innerHeight - a.bottom;
      const top = below < h + 16 && a.top > below ? a.top - h - 8 : a.bottom + 8;
      el.style.top = `${Math.max(8, top)}px`;
      el.style.left = `${Math.max(8, Math.min(a.left, window.innerWidth - w - 8))}px`;
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [anchor]);
  return <div ref={ref} popover="manual" role="dialog" className={cn("fixed inset-auto m-0 rounded-2xl bg-white p-3 text-slate-900 shadow-xl ring-1 ring-slate-200", className)} {...props} />;
}

const triggerClass = cn(
  inputClass,
  "flex items-center gap-2 text-left aria-expanded:ring-2 aria-expanded:ring-brand-700 data-invalid:ring-rose-500",
);

/* ---------- DatePicker ---------- */

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const longFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const fullFmt = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeZone: "UTC" });
const monthFmt = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const utc = (d: string) => new Date(`${d}T00:00:00Z`);

export function DatePicker({
  name,
  id,
  value,
  onChange,
  min,
  max,
  invalid,
  clearable,
  placeholder = "Pilih tanggal",
  today,
}: {
  name: string;
  id?: string;
  value: string;
  onChange: (v: string) => void;
  min?: string;
  max?: string;
  invalid?: boolean;
  /** Optional field: offers "Kosongkan". */
  clearable?: boolean;
  placeholder?: string;
  today: string;
}) {
  const { open, setOpen, ref } = usePopover();
  const [month, setMonth] = useState((value || min || today).slice(0, 7));
  const labelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const pick = (d: string) => {
    onChange(d);
    setOpen(false);
    trigger.current?.focus();
  };

  const first = `${month}-01`;
  const lead = (utc(first).getUTCDay() + 6) % 7;
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i - lead));
  const disabled = (d: string) => (!!min && d < min) || (!!max && d > max);

  return (
    <div ref={ref} className="relative">
      <input type="hidden" name={name} value={value} />
      <button
        ref={trigger}
        type="button"
        id={id ?? name}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-invalid={invalid || undefined}
        onClick={() => {
          if (!open) setMonth((value || min || today).slice(0, 7));
          setOpen(!open);
        }}
        className={triggerClass}
      >
        <CalendarDays className="size-4 shrink-0 text-slate-500" />
        <span className={cn("truncate", !value && "text-slate-400")}>
          {value ? longFmt.format(utc(value)) : placeholder}
        </span>
      </button>
      {open && (
        <Panel
          anchor={ref}
          aria-labelledby={labelId}
          className="w-[min(20rem,calc(100vw-1rem))]"
        >
          <div className="mb-2 flex items-center">
            <Nav label="Tahun sebelumnya" icon={ChevronsLeft} disabled={!!min && first <= min} onClick={() => setMonth(shiftMonth(month, -12))} />
            <Nav label="Bulan sebelumnya" icon={ChevronLeft} disabled={!!min && first <= min} onClick={() => setMonth(shiftMonth(month, -1))} />
            <span id={labelId} aria-live="polite" className="flex-1 text-center text-sm font-bold capitalize">
              {monthFmt.format(utc(first))}
            </span>
            <Nav label="Bulan berikutnya" icon={ChevronRight} disabled={!!max && `${shiftMonth(month, 1)}-01` > max} onClick={() => setMonth(shiftMonth(month, 1))} />
            <Nav label="Tahun berikutnya" icon={ChevronsRight} disabled={!!max && `${shiftMonth(month, 1)}-01` > max} onClick={() => setMonth(shiftMonth(month, 12))} />
          </div>
          <div className="grid grid-cols-7 text-center text-[11px] font-medium text-slate-500">
            {WEEKDAYS.map((d) => (
              <span key={d} className="py-1">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {days.map((d) => {
              const off = disabled(d);
              const sel = d === value;
              const weekend = [0, 6].includes(utc(d).getUTCDay());
              return (
                <button
                  key={d}
                  type="button"
                  disabled={off}
                  aria-label={fullFmt.format(utc(d))}
                  aria-current={d === today ? "date" : undefined}
                  aria-pressed={sel}
                  onClick={() => pick(d)}
                  className={cn(
                    "h-10 rounded-lg text-sm tabular-nums transition focus-visible:outline-2 focus-visible:outline-brand-700",
                    !d.startsWith(month) && "text-slate-300",
                    d.startsWith(month) && weekend && !sel && "text-rose-600",
                    d === today && !sel && "font-bold ring-1 ring-brand-700 ring-inset",
                    sel ? "bg-brand-800 font-semibold text-white" : "hover:bg-brand-50",
                    off && "cursor-not-allowed text-slate-300 line-through hover:bg-transparent",
                  )}
                >
                  {Number(d.slice(8))}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex gap-1 border-t border-slate-100 pt-2">
            {!disabled(today) && <button type="button" className={quick} onClick={() => pick(today)}>Hari ini</button>}
            {!disabled(addDays(today, 1)) && <button type="button" className={quick} onClick={() => pick(addDays(today, 1))}>Besok</button>}
            {clearable && value && <button type="button" className={cn(quick, "ml-auto text-rose-700 hover:bg-rose-50")} onClick={() => pick("")}>Kosongkan</button>}
          </div>
        </Panel>
      )}
    </div>
  );
}

const quick = "min-h-10 rounded-lg px-3 text-sm font-semibold text-brand-800 hover:bg-brand-50";

function Nav({ label, icon: Icon, ...props }: { label: string; icon: typeof ChevronLeft; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} className="grid size-10 place-items-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-30" {...props}>
      <Icon className="size-4" />
    </button>
  );
}

/* ---------- TimePicker ---------- */

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = ["00", "15", "30", "45"];

export function TimePicker({
  name,
  id,
  value,
  onChange,
  invalid,
  placeholder = "Pilih jam",
}: {
  name: string;
  id?: string;
  value: string; // "HH:MM"
  onChange: (v: string) => void;
  invalid?: boolean;
  placeholder?: string;
}) {
  const { open, setOpen, ref } = usePopover();
  const [hh, mm] = value ? value.split(":") : ["", ""];

  return (
    <div ref={ref} className="relative">
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        id={id ?? name}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-invalid={invalid || undefined}
        onClick={() => setOpen(!open)}
        className={triggerClass}
      >
        <Clock className="size-4 shrink-0 text-slate-500" />
        <span className={cn("tabular-nums", !value && "text-slate-400")}>
          {value ? `${hh}.${mm} WIB` : placeholder}
        </span>
      </button>
      {open && (
        <Panel anchor={ref} aria-label="Pilih jam" className="w-72">
          <p className="mb-1.5 text-xs font-medium text-slate-500">Jam</p>
          <div className="grid grid-cols-6 gap-1">
            {HOURS.map((h) => {
              const offHours = Number(h) < 6 || Number(h) > 21;
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => onChange(`${h}:${mm || "00"}`)}
                  className={cn(
                    "h-8 rounded-md text-sm tabular-nums",
                    h === hh ? "bg-brand-800 font-semibold text-white" : "hover:bg-brand-50",
                    offHours && h !== hh && "text-slate-400",
                  )}
                >
                  {h}
                </button>
              );
            })}
          </div>
          <p className="mt-3 mb-1.5 text-xs font-medium text-slate-500">Menit</p>
          <div className="grid grid-cols-4 gap-1">
            {MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                disabled={!hh}
                onClick={() => {
                  onChange(`${hh}:${m}`);
                  setOpen(false);
                }}
                className={cn(
                  "h-8 rounded-md text-sm tabular-nums disabled:opacity-40",
                  m === mm && hh ? "bg-brand-800 font-semibold text-white" : "ring-1 ring-slate-200 hover:bg-brand-50",
                )}
              >
                .{m}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate-500">Pilih jam, lalu menit. Format 24 jam (13.00 = pukul 1 siang).</p>
        </Panel>
      )}
    </div>
  );
}

/* ---------- Chip picker (Unit) ---------- */

export function ChipPicker({
  name,
  options,
  value,
  onChange,
  otherLabel = "Lainnya",
  otherPlaceholder = "Tulis di sini",
  invalid,
}: {
  name: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  otherLabel?: string;
  otherPlaceholder?: string;
  invalid?: boolean;
}) {
  const isOther = value !== "" && !options.includes(value);
  const [otherMode, setOtherMode] = useState(isOther);
  const showOther = otherMode || isOther;

  return (
    <div>
      <input type="hidden" name={name} value={value} />
      <div
        role="radiogroup"
        id={name}
        aria-invalid={invalid || undefined}
        className={cn("flex flex-wrap gap-2 rounded-lg", invalid && "p-1 ring-2 ring-rose-500")}
      >
        {options.map((o) => {
          const sel = !showOther && value === o;
          return (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={sel}
              onClick={() => {
                setOtherMode(false);
                onChange(o);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 min-h-11 rounded-full px-3.5 py-1.5 text-sm ring-1 transition",
                sel
                  ? "bg-brand-800 font-medium text-white ring-brand-800"
                  : "bg-white text-slate-700 ring-slate-300 hover:bg-brand-50 hover:ring-brand-300",
              )}
            >
              {sel && <Check className="size-3.5" />}
              {o}
            </button>
          );
        })}
        <button
          type="button"
          role="radio"
          aria-checked={showOther}
          onClick={() => {
            setOtherMode(true);
            if (!isOther) onChange("");
          }}
          className={cn(
            "min-h-11 rounded-full px-3.5 py-1.5 text-sm ring-1 ring-dashed transition",
            showOther ? "bg-brand-800 font-medium text-white ring-brand-800" : "text-slate-600 ring-slate-400 hover:bg-slate-50",
          )}
        >
          {otherLabel}…
        </button>
      </div>
      {showOther && (
        <input
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={otherPlaceholder}
          maxLength={120}
          className={cn(inputClass, "mt-2")}
        />
      )}
    </div>
  );
}

/* ---------- self-managed variants for simple (uncontrolled) forms ---------- */

export function DateField(props: { name: string; defaultValue?: string; min?: string; max?: string; today: string; clearable?: boolean }) {
  const [v, setV] = useState(props.defaultValue ?? "");
  return <DatePicker name={props.name} value={v} onChange={setV} min={props.min} max={props.max} today={props.today} clearable={props.clearable} />;
}

export function TimeField(props: { name: string; defaultValue?: string }) {
  const [v, setV] = useState(props.defaultValue ?? "");
  return <TimePicker name={props.name} value={v} onChange={setV} />;
}
