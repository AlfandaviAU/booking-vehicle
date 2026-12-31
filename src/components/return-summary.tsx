import { CheckCircle2, Hourglass, Wrench } from "lucide-react";
import type { VehicleReturn } from "@/db/schema";
import { CLEANLINESS_LABEL, ISSUE_LABEL, RATING_LABEL } from "@/lib/constants";
import { formatDate, formatShortDate, formatTime, startOfWibDay } from "@/lib/time";
import { cn } from "./ui";

/** Read-only view of a recorded vehicle return. */
export function ReturnSummary({ ret: r }: { ret: VehicleReturn }) {
  const rows: [string, React.ReactNode][] = [
    ["Dikembalikan oleh", r.returnedBy],
    ["Tanggal pengembalian", formatDate(startOfWibDay(r.returnDate))],
    [
      "Kebersihan",
      <Pill key="c" tone={r.cleanliness === "bersih" ? "ok" : "warn"}>{CLEANLINESS_LABEL[r.cleanliness] ?? r.cleanliness}</Pill>,
    ],
    ["Perlu perbaikan", <Pill key="p" tone={r.needsRepair ? "bad" : "ok"}>{r.needsRepair ? "Ya" : "Tidak"}</Pill>],
    [
      "Kendala selama pemakaian",
      r.issues.length ? r.issues.map((i) => ISSUE_LABEL[i] ?? i).join(", ") : <span className="text-slate-500">Tidak ada</span>,
    ],
  ];
  if (r.rating) rows.push(["Penilaian kendaraan", `${r.rating}/5 (${RATING_LABEL[r.rating]})`]);
  if (r.issueNotes) rows.push(["Keterangan", r.issueNotes]);
  rows.push(["Dicatat", `${r.recordedBy} · ${formatShortDate(r.createdAt)} ${formatTime(r.createdAt)} WIB`]);

  return (
    <div className="space-y-3">
      <p className={cn("flex items-center gap-2 text-sm font-medium", r.needsRepair ? "text-rose-700" : "text-emerald-700")}>
        {r.needsRepair ? <Wrench className="size-4" /> : <CheckCircle2 className="size-4" />}
        {r.needsRepair ? "Kendaraan sudah dikembalikan, dilaporkan perlu perbaikan" : "Kendaraan sudah dikembalikan"}
      </p>
      {!r.confirmedAt && (
        <p className="flex items-center gap-2 text-sm font-medium text-amber-800">
          <Hourglass className="size-4" /> Menunggu persetujuan admin atau operator
        </p>
      )}
      <dl className="divide-y divide-slate-100">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
            <dt className="text-sm text-slate-500">{k}</dt>
            <dd className="text-sm text-slate-900">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Pill({ tone, children }: { tone: "ok" | "warn" | "bad"; children: React.ReactNode }) {
  const t = {
    ok: "bg-emerald-100 text-emerald-800",
    warn: "bg-amber-100 text-amber-800",
    bad: "bg-rose-100 text-rose-800",
  }[tone];
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", t)}>{children}</span>;
}
