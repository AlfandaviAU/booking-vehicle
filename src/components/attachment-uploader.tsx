"use client";

import { useId, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { FileText, ImageIcon, Loader2, Paperclip, Trash2, TriangleAlert } from "lucide-react";
import { ALLOWED_FILE_ACCEPT, ALLOWED_FILE_TYPES, MAX_FILES_PER_KIND, MAX_FILE_MB, type AttachmentKind } from "@/lib/constants";
import { cn } from "./ui";

export type UploadedFile = { kind: AttachmentKind; pathname: string; filename: string; size: number; contentType: string };
type Pending = { key: string; filename: string; progress: number; error?: string };

export const formatSize = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** Uploads straight to the private Blob store; the parent keeps the list and submits it with the form. */
export function AttachmentUploader({
  kind,
  label,
  hint,
  required,
  prefix,
  files,
  onChange,
  onBusyChange,
  error,
}: {
  kind: AttachmentKind;
  label: string;
  hint: string;
  required?: boolean;
  prefix: string;
  files: UploadedFile[];
  onChange: (update: (all: UploadedFile[]) => UploadedFile[]) => void;
  onBusyChange: (delta: number) => void;
  error?: string;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const mine = files.filter((f) => f.kind === kind);
  const slots = MAX_FILES_PER_KIND - mine.length - pending.filter((p) => !p.error).length;

  async function add(list: FileList | null) {
    if (!list) return;
    const chosen = [...list].slice(0, Math.max(0, slots));
    for (const file of chosen) {
      const key = `${file.name}-${file.size}-${Math.random()}`;
      const problem = !ALLOWED_FILE_TYPES.includes(file.type)
        ? "Format tidak didukung (gunakan JPG, PNG, PDF, Word, atau Excel)"
        : file.size > MAX_FILE_MB * 1024 * 1024
          ? `Ukuran melebihi ${MAX_FILE_MB} MB`
          : null;
      if (problem) {
        setPending((p) => [...p, { key, filename: file.name, progress: 0, error: problem }]);
        continue;
      }
      setPending((p) => [...p, { key, filename: file.name, progress: 0 }]);
      onBusyChange(1);
      try {
        const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-80) || "lampiran";
        const blob = await upload(`${prefix}${kind}/${safe}`, file, {
          access: "private",
          handleUploadUrl: "/api/pengaduan/upload",
          contentType: file.type,
          onUploadProgress: ({ percentage }) =>
            setPending((p) => p.map((x) => (x.key === key ? { ...x, progress: percentage } : x))),
        });
        onChange((all) => [...all, { kind, pathname: blob.pathname, filename: file.name, size: file.size, contentType: file.type }]);
        setPending((p) => p.filter((x) => x.key !== key));
      } catch (e) {
        const msg = e instanceof Error ? e.message.replace(/^Vercel Blob: /, "") : "Gagal mengunggah";
        setPending((p) => p.map((x) => (x.key === key ? { ...x, error: msg } : x)));
      } finally {
        onBusyChange(-1);
      }
    }
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <label htmlFor={inputId} className="block text-sm font-medium text-slate-800">
        {label} {required && <span className="text-rose-600">*</span>}
      </label>
      <p className="mt-0.5 text-xs text-slate-500">
        {hint} Maks. {MAX_FILES_PER_KIND} file, {MAX_FILE_MB} MB per file.
      </p>

      <ul className="mt-2 space-y-2" aria-live="polite">
        {mine.map((f) => (
          <li key={f.pathname} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
            {f.contentType.startsWith("image/") ? <ImageIcon className="size-5 shrink-0 text-brand-700" /> : <FileText className="size-5 shrink-0 text-brand-700" />}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{f.filename}</span>
              <span className="text-xs text-slate-500">{formatSize(f.size)} · terunggah</span>
            </span>
            <button
              type="button"
              onClick={() => onChange((all) => all.filter((x) => x.pathname !== f.pathname))}
              className="grid size-10 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700"
              aria-label={`Hapus ${f.filename}`}
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
        {pending.map((p) => (
          <li key={p.key} className={cn("rounded-lg px-3 py-2 ring-1", p.error ? "bg-rose-50 ring-rose-200" : "bg-white ring-slate-200")}>
            <div className="flex items-center gap-3">
              {p.error ? <TriangleAlert className="size-5 shrink-0 text-rose-600" /> : <Loader2 className="size-5 shrink-0 animate-spin text-brand-700" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{p.filename}</span>
                <span className={cn("text-xs", p.error ? "text-rose-700" : "text-slate-500")}>{p.error ?? `Mengunggah… ${Math.round(p.progress)}%`}</span>
              </span>
              {p.error && (
                <button
                  type="button"
                  onClick={() => setPending((x) => x.filter((y) => y.key !== p.key))}
                  className="grid size-10 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-rose-100"
                  aria-label="Tutup"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
            {!p.error && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full bg-brand-700 transition-all" style={{ width: `${p.progress}%` }} />
              </div>
            )}
          </li>
        ))}
      </ul>

      {slots > 0 && (
        <label
          htmlFor={inputId}
          className={cn(
            "mt-2 flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-3 text-sm font-medium transition hover:bg-brand-50",
            error ? "border-rose-300 text-rose-700" : "border-slate-300 text-brand-800",
          )}
        >
          <Paperclip className="size-4" /> Pilih file atau ambil foto
        </label>
      )}
      <input
        ref={input}
        id={inputId}
        type="file"
        multiple
        accept={ALLOWED_FILE_ACCEPT}
        className="sr-only"
        onChange={(e) => add(e.target.files)}
        aria-describedby={error ? `${kind}-error` : undefined}
      />
      {error && (
        <p id={`${kind}-error`} className="mt-1 text-sm text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
