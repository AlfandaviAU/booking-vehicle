"use client";

import { useActionState, useState } from "react";
import { addDriverOff, closeMaintenance, createMaintenance, respondFieldReport, saveDriver, submitFieldReport } from "@/app/actions/fleet";
import type { FormState } from "@/app/actions/booking";
import { FIELD_CATEGORIES, MAINTENANCE_KINDS } from "@/lib/constants";
import { SubmitButton } from "./forms";
import { DateField } from "./pickers";
import { Alert, Field, Input, Select, Textarea, cn } from "./ui";

const Message = ({ state }: { state: FormState }) => state.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>;
const check = "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2 text-sm ring-1 ring-slate-300 has-checked:ring-2 has-checked:ring-brand-700";

/* ---------- employee: field report ---------- */

export function FieldReportForm({ trips, code }: { trips: { code: string; label: string }[]; code?: string }) {
  const [state, action] = useActionState<FormState, FormData>(submitFieldReport, {});
  const v = state.values ?? {};
  const [category, setCategory] = useState(v.category);
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <Message state={state} />
      <Field label="Perjalanan" name="code" required error={e.code}>
        <Select name="code" defaultValue={v.code ?? code ?? trips[0]?.code}>
          {trips.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}
        </Select>
      </Field>
      <Field label="Jenis kendala" name="category" required error={e.category}>
        <div className="grid gap-2 sm:grid-cols-2">
          {FIELD_CATEGORIES.map((c) => (
            <label key={c.value} className={check}>
              <input type="radio" name="category" value={c.value} defaultChecked={v.category === c.value} onChange={() => setCategory(c.value)} className="accent-brand" /> {c.label}
            </label>
          ))}
        </div>
      </Field>
      {category === "lainnya" && (
        <Field label="Sebutkan jenis kendala lainnya" name="categoryOther" required error={e.categoryOther}>
          <Input name="categoryOther" defaultValue={v.categoryOther} maxLength={100} placeholder="Misal: wiper tidak berfungsi" aria-invalid={!!e.categoryOther || undefined} />
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Lokasi saat ini" name="location" required error={e.location}>
          <Input name="location" defaultValue={v.location} placeholder="Jl. Raya Bedugul KM 12, dekat SPBU" />
        </Field>
        <Field label="Nomor telepon / WhatsApp" name="phone" required error={e.phone}>
          <Input name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} placeholder="081234567890" />
        </Field>
      </div>
      <Field label="Keterangan" name="description" required error={e.description}>
        <Textarea name="description" defaultValue={v.description} maxLength={1000} placeholder="Apa yang terjadi dan bantuan apa yang dibutuhkan?" />
      </Field>
      <label className={cn(check, "has-checked:bg-rose-50 has-checked:ring-rose-700")}>
        <input type="checkbox" name="urgent" defaultChecked={v.urgent === "on"} className="size-4 accent-rose-700" />
        <span><b>Darurat</b>, perjalanan tidak bisa dilanjutkan</span>
      </label>
      <SubmitButton className="w-full sm:w-auto">Kirim laporan</SubmitButton>
    </form>
  );
}

/* ---------- admin ---------- */

export function RespondReportForm({ id, response }: { id: string; response: string | null }) {
  const [state, action] = useActionState<FormState, FormData>(respondFieldReport, {});
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <Message state={state} />
      <Field label="Tanggapan untuk pegawai" name={`response-${id}`} required error={state.errors?.response}>
        <Textarea id={`response-${id}`} name="response" rows={2} maxLength={1000} defaultValue={v.response ?? response ?? ""} placeholder="Teknisi menuju lokasi, perkiraan 30 menit." />
      </Field>
      <div className="grid gap-2 sm:flex">
        <SubmitButton name="status" value="ditangani">Sedang ditangani</SubmitButton>
        <SubmitButton name="status" value="selesai" variant="success">Tandai selesai</SubmitButton>
      </div>
    </form>
  );
}

export function DriverForm({ driver }: { driver?: { id: number; name: string; phone: string | null; active: boolean } }) {
  const [state, action] = useActionState<FormState, FormData>(saveDriver, {});
  const v = state.values ?? {};
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-3">
      {driver && <input type="hidden" name="id" value={driver.id} />}
      <Message state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama driver" name="name" required error={e.name}><Input name="name" defaultValue={v.name ?? driver?.name} /></Field>
        <Field label="Nomor telepon" name="phone" error={e.phone}><Input name="phone" type="tel" defaultValue={v.phone ?? driver?.phone ?? ""} placeholder="081234567890" /></Field>
      </div>
      {driver && (
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" name="active" defaultChecked={driver.active} className="size-4 accent-brand" /> Aktif (bisa ditugaskan)
        </label>
      )}
      <SubmitButton>{driver ? "Simpan perubahan" : "Tambah driver"}</SubmitButton>
    </form>
  );
}

export function DriverOffForm({ drivers, today }: { drivers: { id: number; name: string }[]; today: string }) {
  const [state, action] = useActionState<FormState, FormData>(addDriverOff, {});
  const v = state.values ?? {};
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-3">
      <Message state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Driver" name="driverId" required error={e.driverId}>
          <Select name="driverId" defaultValue={v.driverId ?? ""}>
            <option value="" disabled>Pilih driver</option>
            {drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </Field>
        <Field label="Alasan" name="reason" required error={e.reason}><Input name="reason" defaultValue={v.reason} placeholder="Cuti, sakit, tugas lain" /></Field>
        <Field label="Mulai" name="startDate" required><DateField name="startDate" min={today} today={today} defaultValue={v.startDate ?? today} /></Field>
        <Field label="Selesai" name="endDate" required error={e.endDate}><DateField name="endDate" min={today} today={today} defaultValue={v.endDate ?? today} /></Field>
      </div>
      <SubmitButton variant="secondary">Tandai tidak tersedia</SubmitButton>
    </form>
  );
}

export type MaintenancePrefill = { resourceId?: string; kind?: string; title?: string; returnId?: string; reportId?: string };

export function MaintenanceForm({ vehicles, today, prefill = {} }: { vehicles: { id: number; name: string; detail: string | null }[]; today: string; prefill?: MaintenancePrefill }) {
  const [state, action] = useActionState<FormState, FormData>(createMaintenance, {});
  const v: Record<string, string | undefined> = state.values ?? prefill;
  const e = state.errors ?? {};
  if (state.ok) return <Message state={state} />;
  return (
    <form action={action} className="space-y-3" noValidate>
      <Message state={state} />
      <input type="hidden" name="returnId" value={prefill.returnId ?? ""} />
      <input type="hidden" name="reportId" value={prefill.reportId ?? ""} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Kendaraan" name="resourceId" required error={e.resourceId}>
          <Select name="resourceId" defaultValue={v.resourceId ?? ""}>
            <option value="" disabled>Pilih kendaraan</option>
            {vehicles.map((r) => <option key={r.id} value={r.id}>{r.name}{r.detail ? ` (${r.detail})` : ""}</option>)}
          </Select>
        </Field>
        <Field label="Jenis" name="kind" required error={e.kind}>
          <Select name="kind" defaultValue={v.kind ?? "servis"}>
            {Object.entries(MAINTENANCE_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Uraian pekerjaan" name="title" required error={e.title}><Input name="title" defaultValue={v.title} placeholder="Ganti oli dan kampas rem" /></Field>
        </div>
        <Field label="Mulai" name="startDate" required error={e.startDate}><DateField name="startDate" today={today} defaultValue={v.startDate ?? today} /></Field>
        <Field label="Perkiraan selesai" name="endDate" required error={e.endDate}><DateField name="endDate" today={today} defaultValue={v.endDate ?? today} /></Field>
        <Field label="Bengkel" name="workshop" error={e.workshop}><Input name="workshop" defaultValue={v.workshop} /></Field>
        <Field label="Catatan" name="notes" error={e.notes}><Input name="notes" defaultValue={v.notes} /></Field>
      </div>
      <label className={check}>
        <input type="checkbox" name="block" defaultChecked={state.values ? v.block === "on" : true} className="size-4 accent-brand" />
        Tandai kendaraan tidak tersedia pada tanggal ini
      </label>
      <SubmitButton>Jadwalkan pemeliharaan</SubmitButton>
    </form>
  );
}

export function CloseMaintenanceForm({ id, kind, today, workshop }: { id: number; kind: string; today: string; workshop: string | null }) {
  const [state, action] = useActionState<FormState, FormData>(closeMaintenance, {});
  const v = state.values ?? {};
  const e = state.errors ?? {};
  const [confirming, setConfirming] = useState(false);
  const next = kind === "servis" ? "Servis berikutnya" : kind === "pajak" ? "Jatuh tempo berikutnya" : null;
  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="id" value={id} />
      <Message state={state} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tanggal selesai" name="completedOn" required error={e.completedOn}><DateField name="completedOn" max={today} today={today} defaultValue={v.completedOn ?? today} /></Field>
        <Field label="Biaya (Rp)" name="cost" error={e.cost}><Input name="cost" inputMode="numeric" defaultValue={v.cost} placeholder="450.000" /></Field>
        <Field label="Bengkel" name="workshop"><Input name="workshop" defaultValue={v.workshop ?? workshop ?? ""} /></Field>
        {next && <Field label={next} name="nextDue" error={e.nextDue}><DateField name="nextDue" min={today} today={today} defaultValue={v.nextDue} clearable /></Field>}
      </div>
      <div className="grid gap-2 sm:flex">
        <SubmitButton name="outcome" value="selesai" variant="success">Selesai</SubmitButton>
        {confirming ? (
          <SubmitButton name="outcome" value="batal" variant="danger">Ya, batalkan pemeliharaan</SubmitButton>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="min-h-11 rounded-xl px-4 text-sm font-semibold text-rose-700 hover:bg-rose-50">Batalkan</button>
        )}
      </div>
    </form>
  );
}
