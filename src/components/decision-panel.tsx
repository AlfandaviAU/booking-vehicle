"use client";

import { useActionState, useState } from "react";
import { ArrowRightLeft, Ban, Check, X } from "lucide-react";
import { assignDriver, decideBooking } from "@/app/actions/admin";
import type { FormState } from "@/app/actions/booking";
import { Alert, Field, Select, Textarea, cn } from "./ui";
import { SubmitButton } from "./forms";
import { DateField } from "./pickers";

type Mode = "disetujui" | "dialihkan" | "ditolak" | "dibatalkan";

export type DriverChoice = { requested: number | null; options: { id: number; name: string; free: boolean }[] };

function DriverSelect({ requested, options, later }: DriverChoice & { later: string }) {
  const pre = options.find((o) => o.id === requested && o.free);
  return (
    <Select name="driverId" defaultValue={pre ? String(pre.id) : ""} key={pre?.id ?? "none"} required>
      <option value="" disabled>Pilih driver</option>
      {options.map((o) => (
        <option key={o.id} value={o.id} disabled={!o.free}>
          {o.name} {o.id === requested ? "(diminta) " : ""}{o.free ? "" : "— tidak tersedia"}
        </option>
      ))}
      <option value="0">{later}</option>
    </Select>
  );
}

/** Change the driver of a trip that is already approved. */
export function AssignDriverForm({ id, ...choice }: { id: string } & DriverChoice) {
  const [state, action] = useActionState<FormState, FormData>(assignDriver, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      {state.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>}
      <Field label="Driver bertugas" name="driverId"><DriverSelect {...choice} later="Kosongkan driver" /></Field>
      <SubmitButton variant="secondary" className="w-full">Simpan driver</SubmitButton>
    </form>
  );
}

export function DecisionPanel({
  id,
  status,
  isBlock,
  resources,
  current,
  driver,
}: {
  id: string;
  status: string;
  isBlock: boolean;
  resources: { id: number; name: string; free: boolean }[];
  current: { resourceId: number; startDate: string; endDate: string; today: string };
  /** Set when the employee needs a driver. */
  driver?: DriverChoice;
}) {
  const [state, action] = useActionState<FormState, FormData>(decideBooking, {});
  const options: { mode: Mode; label: string; icon: typeof Check; show: boolean; style: string }[] = [
    { mode: "disetujui", label: "Setujui", icon: Check, show: status === "menunggu", style: "has-checked:bg-emerald-50 has-checked:ring-emerald-600" },
    { mode: "dialihkan", label: "Alihkan", icon: ArrowRightLeft, show: !isBlock && status !== "ditolak" && status !== "dibatalkan", style: "has-checked:bg-sky-50 has-checked:ring-sky-600" },
    { mode: "ditolak", label: "Tolak", icon: X, show: status === "menunggu", style: "has-checked:bg-rose-50 has-checked:ring-rose-600" },
    { mode: "dibatalkan", label: "Batalkan", icon: Ban, show: status === "disetujui" || status === "dialihkan", style: "has-checked:bg-slate-100 has-checked:ring-slate-600" },
  ];
  const visible = options.filter((o) => o.show);
  const [picked, setMode] = useState<Mode | null>(visible[0]?.mode ?? null);
  // After a decision the status changes, so fall back to the first still-valid action.
  const mode = visible.some((o) => o.mode === picked) ? picked : (visible[0]?.mode ?? null);
  const success = state.message?.startsWith("Berhasil");

  if (visible.length === 0)
    return (
      <div className="space-y-3">
        {state.message && <Alert tone={success ? "success" : "error"}>{state.message}</Alert>}
        <p className="text-sm text-slate-500">Pengajuan ini sudah selesai diproses; tidak ada aksi lagi.</p>
      </div>
    );

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      {state.message && <Alert tone={success ? "success" : "error"}>{state.message}</Alert>}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2">
        {visible.map((o) => (
          <label
            key={o.mode}
            className={cn(
              "flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ring-1 ring-slate-300 has-checked:ring-2",
              o.style,
            )}
          >
            <input type="radio" name="decision" value={o.mode} checked={mode === o.mode} onChange={() => setMode(o.mode)} className="sr-only" />
            <o.icon className="size-4" /> {o.label}
          </label>
        ))}
      </div>

      {mode === "dialihkan" && (
        <div className="space-y-3 rounded-xl bg-sky-50 p-4 ring-1 ring-sky-200">
          <Field label="Alihkan ke" name="resourceId" required>
            <Select name="resourceId" defaultValue={String(current.resourceId)}>
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} {r.free ? "— tersedia" : "— bentrok"}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Tanggal mulai" name="startDate"><DateField name="startDate" defaultValue={current.startDate} today={current.today} /></Field>
            <Field label="Tanggal selesai" name="endDate"><DateField name="endDate" defaultValue={current.endDate} today={current.today} /></Field>
          </div>
          <p className="text-xs text-sky-800">Status “tersedia” dihitung untuk tanggal yang diajukan semula.</p>
        </div>
      )}

      {driver && (mode === "disetujui" || mode === "dialihkan") && (
        <Field label="Driver" name="driverId" required hint={driver.options.length ? undefined : "Belum ada driver. Tambahkan di menu Driver."}>
          <DriverSelect {...driver} later="Tentukan nanti" />
        </Field>
      )}

      <Field
        label={mode === "ditolak" || mode === "dibatalkan" ? "Alasan (dikirim ke pemohon)" : "Catatan untuk pemohon (opsional)"}
        name="note"
        required={mode === "ditolak" || mode === "dibatalkan"}
      >
        <Textarea name="note" maxLength={500} placeholder={mode === "dialihkan" ? "Misal: Innova sedang servis, dialihkan ke Avanza." : ""} />
      </Field>

      <SubmitButton
        className="w-full"
        variant={mode === "disetujui" ? "success" : mode === "dialihkan" ? "info" : "danger"}
      >
        {mode === "disetujui" && "Setujui"}
        {mode === "dialihkan" && "Alihkan"}
        {mode === "ditolak" && "Tolak"}
        {mode === "dibatalkan" && (isBlock ? "Hapus blokir" : "Batalkan")}
      </SubmitButton>
    </form>
  );
}
