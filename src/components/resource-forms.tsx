"use client";

import { useActionState } from "react";
import { createBlock } from "@/app/actions/admin";
import type { FormState } from "@/app/actions/booking";
import { Alert, Field, Input, Select, Textarea } from "./ui";
import { SubmitButton } from "./forms";
import { DateField } from "./pickers";

export function BlockForm({ resources, today }: { resources: { id: number; name: string; detail: string | null }[]; today: string }) {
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
            {resources.map((r) => <option key={r.id} value={r.id}>{r.name}{r.detail ? ` (${r.detail})` : ""}</option>)}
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
