import { Download, Eye, FileText, ImageIcon, Lock } from "lucide-react";
import type { Complaint, ComplaintFile } from "@/db/schema";
import { ATTACHMENT_KINDS, COMPLAINT_STATUS_LABEL, COMPLAINT_STATUS_STYLE, COMPLAINT_THEME_LABEL, type ComplaintStatus } from "@/lib/constants";
import { formatDate, formatShortDate, formatTime, startOfWibDay } from "@/lib/time";
import { cn } from "./ui";

export function ComplaintStatusBadge({ status }: { status: string }) {
  const s = status as ComplaintStatus;
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1", COMPLAINT_STATUS_STYLE[s] ?? "")}>
      {COMPLAINT_STATUS_LABEL[s] ?? status}
    </span>
  );
}

export const themeLabel = (c: Pick<Complaint, "theme" | "themeOther">) =>
  c.theme === "lainnya" ? `Lainnya: ${c.themeOther ?? "-"}` : (COMPLAINT_THEME_LABEL[c.theme] ?? c.theme);

const size = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** Complaint fields. `hideIdentity` masks the reporter for admin views of confidential complaints. */
export function ComplaintDetail({ complaint: c, hideIdentity }: { complaint: Complaint; hideIdentity?: boolean }) {
  const masked = hideIdentity && c.confidential;
  const rows: [string, React.ReactNode][] = [
    ["Kode", <span key="k" className="font-mono">{c.code}</span>],
    ["Status", <ComplaintStatusBadge key="s" status={c.status} />],
    ["Tema", themeLabel(c)],
    ["Perihal", <span key="p" className="font-medium">{c.subject}</span>],
    ["Uraian", <p key="u" className="whitespace-pre-line">{c.description}</p>],
  ];
  if (c.incidentDate) rows.push(["Tanggal Kejadian", formatDate(startOfWibDay(c.incidentDate))]);
  if (c.location) rows.push(["Layanan / Lokasi", c.location]);
  if (c.expectation) rows.push(["Harapan", <p key="h" className="whitespace-pre-line">{c.expectation}</p>]);
  if (masked)
    rows.push([
      "Pelapor",
      <span key="m" className="inline-flex items-center gap-1.5 text-slate-600">
        <Lock className="size-3.5" /> Identitas dirahasiakan
      </span>,
    ]);
  else {
    rows.push(["Pelapor", `${c.reporterName} · ${c.unit}`]);
    if (c.phone) rows.push(["No. HP", c.phone]);
    if (!hideIdentity) rows.push(["Kerahasiaan", c.confidential ? "Identitas dirahasiakan dari petugas" : "Tidak dirahasiakan"]);
    else rows.push(["Email", c.email]);
  }
  rows.push(["Dikirim", `${formatShortDate(c.createdAt)} ${formatTime(c.createdAt)} WIB`]);

  return (
    <dl className="divide-y divide-slate-100">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
          <dt className="text-sm text-slate-500">{k}</dt>
          <dd className="min-w-0 text-sm break-words text-slate-900">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Attachment list; `base` is the file route ("/pengaduan/lampiran" or "/admin/pengaduan/lampiran"). */
export function ComplaintFiles({ files, base }: { files: ComplaintFile[]; base: string }) {
  return (
    <div className="space-y-5">
      {(Object.keys(ATTACHMENT_KINDS) as (keyof typeof ATTACHMENT_KINDS)[]).map((k) => {
        const list = files.filter((f) => f.kind === k);
        return (
          <section key={k}>
            <h3 className="text-sm font-semibold text-slate-700">
              {ATTACHMENT_KINDS[k].label} <span className="font-normal text-slate-400">({list.length})</span>
            </h3>
            {list.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500">Tidak ada.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {list.map((f) => (
                  <li key={f.id} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
                    {f.contentType.startsWith("image/") ? <ImageIcon className="size-5 shrink-0 text-brand-700" /> : <FileText className="size-5 shrink-0 text-brand-700" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{f.filename}</span>
                      <span className="text-xs text-slate-500">{size(f.size)}</span>
                    </span>
                    <a href={`${base}/${f.id}`} target="_blank" rel="noopener" className="grid size-10 place-items-center rounded-lg text-brand-800 hover:bg-brand-50" aria-label={`Lihat ${f.filename}`}>
                      <Eye className="size-4" />
                    </a>
                    <a href={`${base}/${f.id}?unduh=1`} className="grid size-10 place-items-center rounded-lg text-brand-800 hover:bg-brand-50" aria-label={`Unduh ${f.filename}`}>
                      <Download className="size-4" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

const EV_LABEL: Record<string, string> = {
  diterima: "Pengaduan diterima",
  diproses: "Sedang ditindaklanjuti",
  selesai: "Selesai",
  ditolak: "Tidak dapat ditindaklanjuti",
};

export function ComplaintTimeline({ events }: { events: { id: number; action: string; actor: string; note: string | null; createdAt: Date }[] }) {
  return (
    <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute top-1 -left-[27px] size-3 rounded-full bg-brand-700 ring-4 ring-white" />
          <p className="text-sm">
            <span className="font-semibold">{EV_LABEL[e.action] ?? e.action}</span> <span className="text-slate-500">oleh {e.actor}</span>
          </p>
          <p className="text-xs text-slate-500">
            {formatShortDate(e.createdAt)} {formatTime(e.createdAt)} WIB
          </p>
          {e.note && <p className="mt-1 text-sm whitespace-pre-line text-slate-700">{e.note}</p>}
        </li>
      ))}
    </ol>
  );
}
