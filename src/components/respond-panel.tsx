"use client";

import { useActionState, useState } from "react";
import { respondComplaint } from "@/app/actions/complaints";
import type { FormState } from "@/app/actions/booking";
import { COMPLAINT_STATUSES, COMPLAINT_STATUS_LABEL } from "@/lib/constants";
import { SubmitButton } from "./forms";
import { Alert, Field, Textarea } from "./ui";

export function RespondPanel({ id, status, response }: { id: string; status: string; response: string | null }) {
  const [state, action] = useActionState<FormState, FormData>(respondComplaint, {});
  const [picked, setPicked] = useState(state.values?.status ?? (status === "diterima" ? "diproses" : status));
  const needsText = picked === "selesai" || picked === "ditolak";
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      {state.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>}
      <Field label="Status" name="status" required>
        <div className="grid grid-cols-2 gap-2">
          {COMPLAINT_STATUSES.map((s) => (
            <label
              key={s}
              className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-2 py-2 text-center text-xs font-medium ring-1 ring-slate-300 has-checked:bg-brand-50 has-checked:ring-2 has-checked:ring-brand-700 sm:text-sm"
            >
              <input type="radio" name="status" value={s} checked={picked === s} onChange={() => setPicked(s)} className="sr-only" />
              {COMPLAINT_STATUS_LABEL[s]}
            </label>
          ))}
        </div>
      </Field>
      <Field label={needsText ? "Tanggapan / tindak lanjut (wajib)" : "Tanggapan untuk pelapor (opsional)"} name="response" required={needsText}>
        <Textarea
          name="response"
          rows={5}
          maxLength={5000}
          defaultValue={state.values?.response ?? response ?? ""}
          placeholder="Jelaskan hasil klarifikasi dan tindak lanjut yang dilakukan."
        />
      </Field>
      <p className="text-xs text-slate-500">Pelapor menerima email setiap kali status atau tanggapan diperbarui.</p>
      <SubmitButton className="min-h-11 w-full">Simpan & Kirim ke Pelapor</SubmitButton>
    </form>
  );
}
