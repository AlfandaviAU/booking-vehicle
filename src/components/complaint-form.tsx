"use client";

import { useActionState, useState } from "react";
import { Loader2, Lock, Send, UserRound } from "lucide-react";
import { submitComplaint } from "@/app/actions/complaints";
import type { FormState } from "@/app/actions/booking";
import { ATTACHMENT_KINDS, COMPLAINT_THEMES, UNITS } from "@/lib/constants";
import { AttachmentUploader, type UploadedFile } from "./attachment-uploader";
import { ChipPicker, DatePicker } from "./pickers";
import { Alert, Button, Field, Input, Textarea, cn } from "./ui";

export function ComplaintForm({ user, prefix, today }: { user: { email: string; name: string }; prefix: string; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitComplaint, {});
  const v = state.values ?? {};
  const e = state.errors ?? {};
  const [unit, setUnit] = useState(v.unit ?? "");
  const [theme, setTheme] = useState(v.theme ?? "");
  const [incidentDate, setIncidentDate] = useState(v.incidentDate ?? "");
  const [files, setFiles] = useState<UploadedFile[]>(() => {
    try {
      return v.attachments ? JSON.parse(v.attachments) : [];
    } catch {
      return [];
    }
  });
  const [busy, setBusy] = useState(0);
  const err = (k: string) => (e[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});

  return (
    <form action={action} className="space-y-8" noValidate>
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <input type="hidden" name="attachments" value={JSON.stringify(files)} />

      <Section step={1} title="Data Pelapor">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-800">
            <UserRound className="size-5" />
          </span>
          <div className="min-w-0 text-sm">
            <p className="text-slate-500">Dilaporkan dengan akun</p>
            <p className="truncate font-medium">{user.email}</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama Lengkap" name="reporterName" required error={e.reporterName}>
            <Input name="reporterName" autoComplete="name" defaultValue={v.reporterName ?? user.name} required {...err("reporterName")} />
          </Field>
          <Field label="No. HP / WhatsApp" name="phone" hint="Opsional, untuk konfirmasi tindak lanjut." error={e.phone}>
            <Input name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={v.phone} placeholder="08xx xxxx xxxx" {...err("phone")} />
          </Field>
        </div>
        <Field label="Unit" name="unit" required error={e.unit}>
          <ChipPicker name="unit" options={UNITS} value={unit} onChange={setUnit} otherPlaceholder="Tulis nama unit" invalid={!!e.unit} />
        </Field>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200 has-checked:bg-brand-50 has-checked:ring-brand-300">
          <input type="checkbox" name="confidential" defaultChecked={v.confidential === "on"} className="mt-0.5 size-5 shrink-0 accent-brand-800" />
          <span>
            <span className="flex items-center gap-1.5 text-sm font-medium">
              <Lock className="size-4" /> Rahasiakan identitas saya
            </span>
            <span className="block text-xs text-slate-500">
              Nama, unit, dan kontak Anda tidak ditampilkan kepada petugas yang menindaklanjuti. Anda tetap dapat memantau tanggapan.
            </span>
          </span>
        </label>
      </Section>

      <Section step={2} title="Tema & Uraian Pengaduan">
        <Field label="Tema Pengaduan" name="theme" required error={e.theme}>
          <input type="hidden" name="theme" value={theme} />
          <div role="radiogroup" id="theme" className="grid gap-2 sm:grid-cols-3">
            {COMPLAINT_THEMES.map((t) => {
              const sel = theme === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  onClick={() => setTheme(t.value)}
                  className={cn(
                    "min-h-12 rounded-lg px-3 py-2.5 text-left text-sm ring-1 transition",
                    sel ? "bg-brand-50 font-medium ring-2 ring-brand-700" : "ring-slate-300 hover:bg-slate-50",
                    e.theme && !sel && "ring-rose-300",
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          {theme === "lainnya" && (
            <div className="mt-2">
              <Input name="themeOther" defaultValue={v.themeOther} placeholder="Sebutkan tema pengaduan" autoFocus {...err("themeOther")} />
              {e.themeOther && <p className="mt-1 text-sm text-rose-600" id="themeOther-error">{e.themeOther}</p>}
            </div>
          )}
        </Field>
        <Field label="Perihal" name="subject" required error={e.subject}>
          <Input name="subject" defaultValue={v.subject} placeholder="Ringkasan singkat pengaduan" maxLength={200} required {...err("subject")} />
        </Field>
        <Field label="Uraian Pengaduan" name="description" required error={e.description} hint="Jelaskan apa yang terjadi, kapan, siapa yang terlibat, dan dampaknya.">
          <Textarea name="description" rows={6} defaultValue={v.description} maxLength={5000} required {...err("description")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tanggal Kejadian" name="incidentDate" error={e.incidentDate}>
            <DatePicker name="incidentDate" value={incidentDate} onChange={setIncidentDate} max={today} today={today} invalid={!!e.incidentDate} />
          </Field>
          <Field label="Layanan / Lokasi yang Diadukan" name="location" error={e.location}>
            <Input name="location" defaultValue={v.location} placeholder="Misal: Loket Pelayanan Lelang" maxLength={200} {...err("location")} />
          </Field>
        </div>
        <Field label="Harapan / Saran Penyelesaian" name="expectation" error={e.expectation}>
          <Textarea name="expectation" rows={3} defaultValue={v.expectation} maxLength={1000} placeholder="Opsional" {...err("expectation")} />
        </Field>
      </Section>

      <Section step={3} title="Bukti Pelayanan & Dokumen Pendukung">
        <div className="space-y-6 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
          {(Object.keys(ATTACHMENT_KINDS) as (keyof typeof ATTACHMENT_KINDS)[]).map((k) => (
            <AttachmentUploader
              key={k}
              kind={k}
              label={ATTACHMENT_KINDS[k].label}
              hint={ATTACHMENT_KINDS[k].hint}
              required={k === "bukti"}
              prefix={prefix}
              files={files}
              onChange={setFiles}
              onBusyChange={(d) => setBusy((b) => b + d)}
              error={e[k] ?? (k === "dokumen" ? e.attachments : undefined)}
            />
          ))}
        </div>
        <p className="text-xs text-slate-500">Lampiran disimpan secara privat dan hanya dapat dibuka oleh Anda dan petugas Subbagian Umum.</p>
      </Section>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">Pengaduan ditindaklanjuti oleh Subbagian Umum. Pantau tanggapannya di menu “Pengaduan”.</p>
        <Button type="submit" disabled={pending || busy > 0} className="min-h-11 sm:min-w-48">
          {pending || busy > 0 ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          {busy > 0 ? "Menunggu unggahan…" : pending ? "Mengirim…" : "Kirim Pengaduan"}
        </Button>
      </div>
    </form>
  );
}

function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-1 flex w-full items-center gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-900 text-xs font-bold text-white">{step}</span>
        <span className="text-base font-semibold text-slate-900">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}
