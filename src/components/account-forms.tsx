"use client";

import { useActionState } from "react";
import Link from "next/link";
import { changePassword, confirmPasswordReset, manageUser, requestPasswordReset, resetUserPassword } from "@/app/actions/account";
import type { FormState } from "@/app/actions/booking";
import { RESET_PASSWORD } from "@/lib/constants";
import { PasswordInput } from "./auth-forms";
import { ConfirmButton } from "./confirm-button";
import { SubmitButton } from "./forms";
import { Alert, Field, Input } from "./ui";

export function ChangePasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(changePassword, {});
  const e = state.errors ?? {};
  return (
    // key: clear the fields after a successful change
    <form key={state.ok ? "done" : "form"} action={action} className="space-y-4" noValidate>
      {state.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>}
      <Field label="Password Saat Ini" name="current" required error={e.current}>
        <PasswordInput name="current" autoComplete="current-password" required aria-invalid={!!e.current || undefined} />
      </Field>
      <Field label="Password Baru" name="password" required error={e.password} hint="Minimal 8 karakter, kombinasi huruf dan angka.">
        <PasswordInput name="password" autoComplete="new-password" required aria-invalid={!!e.password || undefined} />
      </Field>
      <Field label="Ulangi Password Baru" name="confirm" required error={e.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" required aria-invalid={!!e.confirm || undefined} />
      </Field>
      <SubmitButton className="w-full">Simpan Password</SubmitButton>
    </form>
  );
}

export function ResetPasswordButton({ id, email }: { id: number; email: string }) {
  const [state, action] = useActionState<FormState, FormData>(resetUserPassword, {});
  return (
    <form action={action} className="flex flex-col items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <ConfirmButton
        variant="secondary"
        title="Reset password akun ini?"
        body={<p>Password <b className="text-slate-900">{email}</b> menjadi <code className="font-semibold text-slate-900">{RESET_PASSWORD}</code> dan wajib diganti saat masuk. Semua perangkatnya dikeluarkan.</p>}
        confirmLabel="Reset password"
      >
        Reset Password
      </ConfirmButton>
      {state.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>}
    </form>
  );
}

export function ManageUserButtons({ id, email, active, operator }: { id: number; email: string; active: boolean; operator: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(manageUser, {});
  const who = <b className="text-slate-900">{email}</b>;
  return (
    <form action={action} className="flex flex-col items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap gap-2">
        {active && (
          <SubmitButton variant="secondary" name="intent" value={operator ? "bukan-operator" : "operator"}>
            {operator ? "Cabut Operator" : "Jadikan Operator"}
          </SubmitButton>
        )}
        {active ? (
          <ConfirmButton
            variant="secondary"
            name="intent"
            value="nonaktifkan"
            title="Nonaktifkan akun ini?"
            body={<p>{who} langsung dikeluarkan dan tidak bisa masuk sampai diaktifkan kembali.</p>}
            confirmLabel="Nonaktifkan akun"
          >
            Nonaktifkan
          </ConfirmButton>
        ) : (
          <SubmitButton variant="secondary" name="intent" value="aktifkan">Aktifkan</SubmitButton>
        )}
        <ConfirmButton
          variant="danger"
          danger
          name="intent"
          value="hapus"
          title="Hapus akun ini secara permanen?"
          body={
            <>
              <p>{who} dihapus. Riwayat pengajuan dan pengaduannya tetap tersimpan.</p>
              <p>Pengguna masih bisa mendaftar ulang. Untuk memblokirnya, pilih Nonaktifkan.</p>
            </>
          }
          confirmLabel="Hapus akun"
        >
          Hapus
        </ConfirmButton>
      </div>
      {state.message && <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert>}
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(requestPasswordReset, {});
  const e = state.errors ?? {};
  if (state.ok)
    return (
      <div className="space-y-4">
        <Alert tone="success">{state.message}</Alert>
        <BackToLogin />
      </div>
    );
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <p className="text-sm text-slate-600">
        Masukkan email akun Anda. Kami akan mengirim link untuk mereset password menjadi{" "}
        <code className="font-semibold">{RESET_PASSWORD}</code>, lalu Anda diminta menggantinya.
      </p>
      <Field label="Email" name="email" required error={e.email}>
        <Input name="email" type="email" autoComplete="email" defaultValue={state.values?.email} required autoFocus aria-invalid={!!e.email || undefined} />
      </Field>
      <SubmitButton className="w-full">Kirim Link Reset</SubmitButton>
      <BackToLogin />
    </form>
  );
}

export function ConfirmResetForm({ token }: { token: string }) {
  const [state, action] = useActionState<FormState, FormData>(confirmPasswordReset, {});
  return (
    <form action={action} className="space-y-4">
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <input type="hidden" name="token" value={token} />
      <p className="text-sm text-slate-600">
        Password akun Anda akan direset menjadi <code className="font-semibold">{RESET_PASSWORD}</code> dan Anda langsung
        masuk. Setelah itu, segera ganti password Anda.
      </p>
      <SubmitButton className="w-full">Reset Password Saya</SubmitButton>
      {state.message && (
        <p className="text-center text-sm">
          <Link href="/lupa-password" className="inline-block py-2 font-semibold text-brand-800 hover:underline">Minta link baru</Link>
        </p>
      )}
    </form>
  );
}

function BackToLogin() {
  return (
    <p className="text-center text-sm">
      <Link href="/login" className="inline-block py-2 font-semibold text-brand-800 hover:underline">Kembali ke halaman masuk</Link>
    </p>
  );
}
