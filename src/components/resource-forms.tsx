"use client";

import { useActionState } from "react";
import { createBlock, saveResource } from "@/app/actions/admin";
import type { FormState } from "@/app/actions/booking";
import { RESOURCE_COLORS } from "@/lib/constants";
import { Alert, Field, Input, Select, Textarea } from "./ui";
import { SubmitButton } from "./forms";
import { DateField } from "./pickers";

type Res = {
  id: number;
  type: "kendaraan" | "ruangan";
  name: string;
  detail: string | null;
  capacity: number | null;
  color: string;
  active: boolean;
};

export function ResourceForm({ type, resource }: { type: Res["type"]; resource?: Res }) {
  const [state, action] = useActionState<FormState, FormData>(saveResource, {});
  const isCar = type === "kendaraan";
  const ok = state.message && !/wajib|tidak valid|harus/i.test(state.message);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="type" value={type} />
      {resource && <input type="hidden" name="id" value={resource.id} />}
      {state.message && (
        <div className="sm:col-span-2">
          <Alert tone={ok ? "success" : "error"}>{state.message}</Alert>
        </div>
      )}
      <Field label="Nama" name="name" required>
        <Input name="name" defaultValue={resource?.name} placeholder={isCar ? "Toyota Innova Zenix" : "Ruang Rapat Lt. 2"} required />
      </Field>
      <Field label={isCar ? "Nomor Polisi" : "Lokasi"} name="detail">
        <Input name="detail" defaultValue={resource?.detail ?? ""} placeholder={isCar ? "DK 1234 AB" : "Lantai 2"} />
      </Field>
      <Field label={isCar ? "Jumlah Kursi" : "Kapasitas (orang)"} name="capacity">
        <Input name="capacity" type="number" min={1} defaultValue={resource?.capacity ?? ""} />
      </Field>
      <Field label="Warna di kalender" name="color">
        <div className="flex flex-wrap items-center gap-2">
          {RESOURCE_COLORS.map((c) => (
            <label key={c} className="cursor-pointer">
              <input type="radio" name="color" value={c} defaultChecked={(resource?.color ?? RESOURCE_COLORS[0]) === c} className="peer sr-only" />
              <span className="block size-7 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-slate-900" style={{ background: c }} />
            </label>
          ))}
        </div>
      </Field>
      {resource && (
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="active" defaultChecked={resource.active} className="size-4 accent-blue-800" />
          Aktif (bisa dipilih pada form pengajuan)
        </label>
      )}
      <div className="sm:col-span-2">
        <SubmitButton>{resource ? "Simpan perubahan" : "Tambah"}</SubmitButton>
      </div>
    </form>
  );
}

export function BlockForm({ resources, today }: { resources: Pick<Res, "id" | "name" | "type">[]; today: string }) {
  const [state, action] = useActionState<FormState, FormData>(createBlock, {});
  const v = state.values ?? {};
  const ok = state.message && !state.values;
  return (
    <form action={action} className="space-y-3">
      {state.message && <Alert tone={ok ? "success" : "error"}>{state.message}</Alert>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Kendaraan" name="resourceId" required>
          <Select name="resourceId" defaultValue={v.resourceId ?? ""} required>
            <option value="" disabled>— Pilih kendaraan —</option>
            {resources.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </Select>
        </Field>
        <Field label="Alasan" name="reason" required>
          <Input name="reason" list="block-reasons" defaultValue={v.reason} placeholder="Servis berkala" required />
          <datalist id="block-reasons">
            <option value="Servis berkala" />
            <option value="Perbaikan" />
            <option value="Dipakai Kepala Kantor" />
            <option value="Kegiatan kantor" />
          </datalist>
        </Field>
        <Field label="Tanggal mulai" name="startDate" required>
          <DateField name="startDate" min={today} today={today} defaultValue={v.startDate ?? today} />
        </Field>
        <Field label="Tanggal selesai" name="endDate" required>
          <DateField name="endDate" min={today} today={today} defaultValue={v.endDate ?? today} />
        </Field>
      </div>
      <Field label="Keterangan (opsional)" name="notes">
        <Textarea name="notes" rows={2} defaultValue={v.notes} placeholder="Bengkel resmi, estimasi selesai 2 hari" />
      </Field>
      <SubmitButton variant="secondary">Tandai tidak tersedia</SubmitButton>
    </form>
  );
}
