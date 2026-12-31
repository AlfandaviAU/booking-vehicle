"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { CheckCircle2, Loader2, Send, TriangleAlert, UserRound } from "lucide-react";
import { checkAvailability, submitVehicle, type Availability, type FormState } from "@/app/actions/booking";
import { TRANSMISSIONS, UNITS, VEHICLE_KINDS, labelOf } from "@/lib/constants";
import { addDays } from "@/lib/time";
import { ChipPicker, DatePicker } from "./pickers";
import { VehiclePhoto } from "./vehicle-photo";
import { Alert, Badge, Button, Field, Input, Textarea, cn } from "./ui";

type Res = { id: number; name: string; detail: string | null; capacity: number | null; kind: string; transmission: string | null; photoAt: Date | null };
export type BookingPrefill = Partial<Record<"resourceId" | "driverId" | "activity" | "destination" | "participants" | "needDriver" | "notes" | "startDate" | "endDate", string>>;

const UNIT_KEY = "booking:unit";
const MAX_DAYS = 14;

export function BookingForm({
  resources,
  drivers,
  today,
  prefill,
  user,
}: {
  resources: Res[];
  drivers: { id: number; name: string }[];
  today: string;
  prefill: BookingPrefill;
  user: { email: string; name: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitVehicle, {});
  const v: Record<string, string | undefined> = state.values ?? prefill;
  const e = state.errors ?? {};

  // Controlled fields (custom pickers + live availability)
  const [unit, setUnit] = useState(v.unit ?? "");
  const [resourceId, setResourceId] = useState(v.resourceId ?? "");
  const [startDate, setStartDate] = useState(v.startDate ?? "");
  const [endDate, setEndDate] = useState(v.endDate ?? "");
  const [needDriver, setNeedDriver] = useState(v.needDriver ?? "");
  const [driverId, setDriverId] = useState(v.driverId ?? "");

  // Remember the unit on this device (name/email come from the account). Read after hydration,
  // because localStorage doesn't exist on the server.
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(UNIT_KEY);
    } catch {}
    if (!saved) return;
    const t = setTimeout(() => setUnit((u) => u || saved!), 0);
    return () => clearTimeout(t);
  }, []);

  // Live availability check
  const [avail, setAvail] = useState<Availability>({ state: "idle" });
  const [checking, startCheck] = useTransition();
  const ready = !!(startDate && endDate);
  const busy = (ready && "busy" in avail && avail.busy) || { vehicles: [], drivers: [] };
  const allDriversBusy = drivers.length > 0 && drivers.every((d) => busy.drivers.includes(d.id));
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      startCheck(async () => {
        setAvail(await checkAvailability({ resourceId: Number(resourceId), startDate, endDate }));
      });
    }, 250);
    return () => clearTimeout(t);
  }, [ready, resourceId, startDate, endDate]);

  const err = (k: string) => (e[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-error` } : {});

  return (
    <form
      action={action}
      onSubmit={() => {
        try {
          if (unit) localStorage.setItem(UNIT_KEY, unit);
        } catch {}
      }}
      className="space-y-8"
      noValidate
    >
      {state.message && <Alert tone="error">{state.message}</Alert>}

      <Section step={1} title="Data Pemohon">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
          <span className="grid size-9 place-items-center rounded-full bg-brand-100 text-brand-800">
            <UserRound className="size-5" />
          </span>
          <div className="min-w-0 text-sm">
            <p className="text-slate-500">Diajukan dengan akun</p>
            <p className="truncate font-medium">{user.email}</p>
          </div>
        </div>
        <Field label="Nama Pegawai" name="employeeName" required error={e.employeeName}>
          <Input name="employeeName" autoComplete="name" defaultValue={v.employeeName ?? user.name} required {...err("employeeName")} />
        </Field>
        <Field label="Unit" name="unit" required error={e.unit}>
          <ChipPicker name="unit" options={UNITS} value={unit} onChange={setUnit} otherPlaceholder="Tulis nama unit" invalid={!!e.unit} />
        </Field>
      </Section>

      <Section step={2} title="Tanggal & Kendaraan" description="Peminjaman dihitung per hari. Pilih tanggal mulai dan tanggal selesai (sama jika hanya 1 hari).">
        <div className="grid gap-4 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 sm:grid-cols-2">
          <DateCell
            label="Tanggal Mulai"
            name="startDate"
            value={startDate}
            onChange={(d) => {
              setStartDate(d);
              if (!endDate || endDate < d) setEndDate(d);
            }}
            today={today}
            min={today}
            max={addDays(today, 180)}
            error={e.startDate}
          />
          <DateCell
            label="Tanggal Selesai"
            name="endDate"
            value={endDate}
            onChange={setEndDate}
            today={today}
            min={startDate || today}
            max={addDays(startDate || today, MAX_DAYS - 1)}
            error={e.endDate}
          />
        </div>
        <Field label="Kendaraan" name="resourceId" required error={e.resourceId}>
          <input type="hidden" name="resourceId" value={resourceId} />
          <div role="radiogroup" id="resourceId" className="grid gap-2 sm:grid-cols-2">
            {resources.map((r) => {
              const sel = resourceId === String(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  onClick={() => setResourceId(String(r.id))}
                  className={cn(
                    "flex items-center gap-3 rounded-xl p-2.5 text-left ring-1 transition",
                    sel ? "bg-brand-50 ring-2 ring-brand-700" : "ring-slate-300 hover:bg-slate-50",
                    e.resourceId && !sel && "ring-rose-300",
                  )}
                >
                  <VehiclePhoto vehicle={r} className="h-14 w-20" />
                  <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-start justify-between gap-x-2 text-sm font-medium">
                    {r.name}
                    {ready && <Badge tone={busy.vehicles.includes(r.id) ? "warn" : "ok"}>{busy.vehicles.includes(r.id) ? "Terpakai" : "Tersedia"}</Badge>}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {[labelOf(VEHICLE_KINDS, r.kind), r.detail, r.capacity && `${r.capacity} kursi`, labelOf(TRANSMISSIONS, r.transmission)].filter(Boolean).join(" · ") || " "}
                  </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Field>
        <AvailabilityNote avail={ready ? avail : { state: "idle" }} checking={ready && checking} onPick={(id) => setResourceId(String(id))} />
      </Section>

      <Section step={3} title="Dasar Penugasan & Perjalanan">
        <Field
          label="Nomor Dasar Penugasan"
          name="activity"
          required
          error={e.activity}
          hint="Nomor Surat Tugas / Nota Dinas yang menjadi dasar penggunaan kendaraan."
        >
          <Input name="activity" defaultValue={v.activity} placeholder="ST-123/KNL.1405/2026" required {...err("activity")} />
        </Field>
        <Field label="Tujuan" name="destination" required error={e.destination}>
          <Input name="destination" defaultValue={v.destination} placeholder="Alamat / kota tujuan" required {...err("destination")} />
        </Field>
        <Field label="Jumlah Penumpang" name="participants" required error={e.participants}>
          <Input name="participants" type="number" min={1} inputMode="numeric" defaultValue={v.participants} className="max-w-40" required {...err("participants")} />
        </Field>
        <Field label="Memerlukan driver?" name="needDriver" required error={e.needDriver}>
          <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
            {[
              ["ya", "Ya, dengan driver"],
              ["tidak", "Tidak, menyetir sendiri"],
            ].map(([val, label]) => (
              <Choice key={val} name="needDriver" value={val} label={label} checked={needDriver === val} onChange={() => setNeedDriver(val)} />
            ))}
          </div>
        </Field>
        {needDriver === "ya" && drivers.length > 0 && (
          <Field label="Pilihan driver" name="driverId" error={e.driverId} hint="Subbagian Umum memastikan driver saat menyetujui pengajuan.">
            <div className="grid gap-2 sm:grid-cols-2">
              <Choice name="driverId" value="" label="Siapa saja yang tersedia" checked={!driverId || busy.drivers.includes(Number(driverId))} onChange={() => setDriverId("")} />
              {drivers.map((d) => {
                const taken = busy.drivers.includes(d.id);
                return (
                  <Choice
                    key={d.id}
                    name="driverId"
                    value={String(d.id)}
                    label={d.name}
                    hint={ready ? (taken ? "Tidak tersedia pada tanggal ini" : "Tersedia") : undefined}
                    disabled={taken}
                    checked={driverId === String(d.id) && !taken}
                    onChange={() => setDriverId(String(d.id))}
                  />
                );
              })}
            </div>
            {allDriversBusy && <p className="mt-2 text-sm text-amber-800">Semua driver sudah bertugas pada tanggal ini. Ubah tanggal, atau kirim pengajuan dan tunggu konfirmasi Subbagian Umum.</p>}
          </Field>
        )}
      </Section>

      <Section step={4} title="Lainnya">
        <Field label="Catatan tambahan" name="notes" hint="Opsional, misal titik penjemputan atau kebutuhan khusus.">
          <Textarea name="notes" defaultValue={v.notes} maxLength={500} />
        </Field>
      </Section>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          Pengajuan diproses oleh Subbagian Umum. Setelah kendaraan dipakai, isi form pengembalian di menu “Pengajuan Saya”.
        </p>
        <Button type="submit" disabled={pending || (ready && avail.state === "busy")} className="sm:min-w-44">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          {pending ? "Mengirim…" : "Kirim Pengajuan"}
        </Button>
      </div>
    </form>
  );
}

function DateCell(p: {
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  today: string;
  min: string;
  max: string;
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={p.name} className="block text-sm font-medium text-slate-800">
        {p.label} <span className="text-rose-600">*</span>
      </label>
      <DatePicker name={p.name} value={p.value} onChange={p.onChange} min={p.min} max={p.max} today={p.today} invalid={!!p.error} />
      {p.error && <p className="text-sm text-rose-600">{p.error}</p>}
    </div>
  );
}

function AvailabilityNote({ avail, checking, onPick }: { avail: Availability; checking: boolean; onPick: (id: number) => void }) {
  if (checking)
    return (
      <p className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 className="size-4 animate-spin" /> Mengecek ketersediaan…
      </p>
    );
  if (avail.state === "idle") return null;
  if (avail.state === "free")
    return (
      <Alert tone="success">
        <span className="flex items-center gap-2">
          <CheckCircle2 className="size-4" /> {avail.message}
        </span>
      </Alert>
    );
  if (avail.state === "invalid") return <Alert tone="warning">{avail.message}</Alert>;
  return (
    <Alert tone="error">
      <span className="flex items-start gap-2">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
        <span>
          {avail.message}{" "}
          {avail.alternatives.length ? (
            <>
              Yang tersedia:{" "}
              {avail.alternatives.map((a, i) => (
                <span key={a.id}>
                  {i > 0 && ", "}
                  <button type="button" onClick={() => onPick(a.id)} className="font-semibold underline underline-offset-2">
                    {a.name}
                  </button>
                </span>
              ))}
              .
            </>
          ) : (
            "Tidak ada kendaraan lain yang kosong pada tanggal ini, silakan ubah tanggal."
          )}
        </span>
      </span>
    </Alert>
  );
}

function Section({ step, title, description, children }: { step: number; title: string; description?: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-1 flex w-full items-start gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-900 text-xs font-bold text-white">{step}</span>
        <span>
          <span className="block text-base font-semibold text-slate-900">{title}</span>
          {description && <span className="mt-0.5 block text-sm text-slate-500">{description}</span>}
        </span>
      </legend>
      {children}
    </fieldset>
  );
}

function Choice({
  name,
  value,
  label,
  hint,
  ...rest
}: { name: string; value: string; label: string; hint?: string } & Omit<React.ComponentProps<"input">, "name" | "value" | "type">) {
  return (
    <label className="flex flex-1 cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 ring-1 ring-slate-300 has-checked:bg-brand-50 has-checked:ring-2 has-checked:ring-brand-700 has-disabled:cursor-not-allowed has-disabled:opacity-55">
      <input type="radio" name={name} value={value} className="mt-0.5 accent-brand-800" {...rest} />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-slate-500">{hint}</span>}
      </span>
    </label>
  );
}
