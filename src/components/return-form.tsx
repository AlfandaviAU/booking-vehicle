"use client";

import { useActionState, useState } from "react";
import { adminRecordReturn, submitOwnReturn } from "@/app/actions/returns";
import type { FormState } from "@/app/actions/booking";
import { CLEANLINESS_OPTIONS, ISSUE_OPTIONS, RATING_LABEL } from "@/lib/constants";
import { SubmitButton } from "./forms";
import { DatePicker } from "./pickers";
import { Alert, Field, Input, Textarea } from "./ui";

/** Form pengembalian kendaraan. `code` for the borrower, `id` for the admin. */
export function ReturnForm({
  code,
  id,
  defaultName,
  startDate,
  today,
}: {
  code?: string;
  id?: string;
  defaultName: string;
  startDate: string;
  today: string;
}) {
  const [state, action] = useActionState<FormState, FormData>(id ? adminRecordReturn : submitOwnReturn, {});
  const v = state.values ?? {};
  const e = state.errors ?? {};
  const [returnDate, setReturnDate] = useState(v.returnDate ?? today);
  const [issues, setIssues] = useState<string[]>(v.issues ? v.issues.split(",") : []);

  if (state.ok) return <Alert tone="success">{state.message}</Alert>;

  return (
    <form action={action} className="space-y-5" noValidate>
      {state.message && <Alert tone="error">{state.message}</Alert>}
      {code && <input type="hidden" name="code" value={code} />}
      {id && <input type="hidden" name="id" value={id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Dikembalikan oleh" name="returnedBy" required error={e.returnedBy}>
          <Input name="returnedBy" defaultValue={v.returnedBy ?? defaultName} required aria-invalid={!!e.returnedBy || undefined} />
        </Field>
        <Field label="Tanggal Pengembalian" name="returnDate" required error={e.returnDate}>
          <DatePicker name="returnDate" value={returnDate} onChange={setReturnDate} min={startDate} max={today} today={today} invalid={!!e.returnDate} />
        </Field>
      </div>

      <fieldset className="space-y-4 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
        <legend className="px-1 text-sm font-semibold text-slate-900">Masukan untuk Kendaraan</legend>

        <Field label="Kebersihan kendaraan" name="cleanliness" required error={e.cleanliness}>
          <div className="grid gap-2 sm:grid-cols-3">
            {CLEANLINESS_OPTIONS.map((o) => (
              <Radio key={o.value} name="cleanliness" value={o.value} label={o.label} defaultChecked={v.cleanliness === o.value} />
            ))}
          </div>
        </Field>

        <Field label="Penilaian kendaraan" name="rating" hint="Opsional. Kondisi dan kenyamanan secara keseluruhan.">
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-lg bg-white px-1 text-center ring-1 ring-slate-300 has-checked:bg-gold-soft has-checked:ring-2 has-checked:ring-brand-700 has-focus-visible:outline-2">
                <input type="radio" name="rating" value={n} defaultChecked={v.rating === String(n)} className="sr-only" />
                <span className="font-bold">{n}</span>
                <span className="text-[11px] leading-tight text-slate-500">{RATING_LABEL[n]}</span>
              </label>
            ))}
          </div>
        </Field>

        <Field label="Perlu perbaikan?" name="needsRepair" required error={e.needsRepair}>
          <div className="grid gap-2 sm:grid-cols-2">
            <Radio name="needsRepair" value="tidak" label="Tidak perlu" defaultChecked={v.needsRepair === "tidak"} />
            <Radio name="needsRepair" value="ya" label="Ya, perlu perbaikan" defaultChecked={v.needsRepair === "ya"} />
          </div>
        </Field>

        <Field label="Kendala selama pemakaian" name="issues" hint="Centang jika ada. Kosongkan jika tidak ada kendala.">
          <div className="grid gap-2 sm:grid-cols-3">
            {ISSUE_OPTIONS.map((o) => (
              <label
                key={o.value}
                className="flex cursor-pointer items-center gap-3 rounded-lg bg-white px-3 py-2.5 text-sm ring-1 ring-slate-300 has-checked:bg-amber-50 has-checked:ring-2 has-checked:ring-amber-600"
              >
                <input
                  type="checkbox"
                  name="issues"
                  value={o.value}
                  checked={issues.includes(o.value)}
                  onChange={(ev) => setIssues((cur) => (ev.target.checked ? [...cur, o.value] : cur.filter((x) => x !== o.value)))}
                  className="size-4 accent-amber-600"
                />
                {o.label}
              </label>
            ))}
          </div>
        </Field>

        <Field
          label={issues.includes("lainnya") ? "Keterangan kendala lainnya" : "Keterangan (opsional)"}
          name="issueNotes"
          required={issues.includes("lainnya")}
          error={e.issueNotes}
        >
          <Textarea
            name="issueNotes"
            defaultValue={v.issueNotes}
            maxLength={1000}
            placeholder="Misal: lampu sein kiri mati, ban belakang kurang angin, bensin tersisa ¼ tangki"
            aria-invalid={!!e.issueNotes || undefined}
          />
        </Field>
      </fieldset>

      <SubmitButton className="w-full sm:w-auto">Simpan Pengembalian</SubmitButton>
    </form>
  );
}

function Radio({ name, value, label, defaultChecked }: { name: string; value: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg bg-white px-3 py-2.5 text-sm ring-1 ring-slate-300 has-checked:bg-brand-50 has-checked:ring-2 has-checked:ring-brand-700">
      <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className="accent-brand-800" />
      {label}
    </label>
  );
}
