"use client";

import { useActionState } from "react";
import { confirmReturn } from "@/app/actions/returns";
import { SubmitButton } from "./forms";
import { Alert } from "./ui";

/** Admin or operator: approve a return the borrower reported. */
export function ConfirmReturnForm({ id }: { id: string }) {
  const [state, action] = useActionState(confirmReturn, {});
  return (
    <form action={action} className="mt-5 space-y-3 border-t border-slate-200 pt-5">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm text-slate-600">Periksa kendaraan dan kuncinya. Pegawai baru bisa meminjam lagi setelah pengembalian ini disetujui.</p>
      {state.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>}
      <SubmitButton>Setujui pengembalian</SubmitButton>
    </form>
  );
}
