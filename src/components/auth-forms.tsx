"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Check, Circle, Eye, EyeOff, MailCheck } from "lucide-react";
import { completeRegistration, login, startRegistration } from "@/app/actions/session";
import type { FormState } from "@/app/actions/booking";
import { SubmitButton } from "./forms";
import { Alert, Field, Input, cn } from "./ui";

export function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="pr-10" />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center text-slate-500 hover:text-slate-800"
        aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={action} className="space-y-4">
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <input type="hidden" name="next" value={next} />
      <Field label="Email" name="email" required>
        <Input name="email" type="email" autoComplete="email" defaultValue={state.values?.email} required autoFocus />
      </Field>
      <Field label="Password" name="password" required>
        <PasswordInput name="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton className="w-full">Masuk</SubmitButton>
      <p className="text-center text-sm">
        <Link href="/lupa-password" className="inline-block py-2 text-blue-800 hover:underline">Lupa password?</Link>
      </p>
      <p className="text-center text-sm text-slate-600">
        Belum punya akun?{" "}
        <Link href={`/daftar${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="inline-block py-2 font-semibold text-blue-800 hover:underline">
          Daftar
        </Link>
      </p>
    </form>
  );
}

/** Registration step 1: email only. With one allowed domain, the input shows a fixed "@domain" suffix. */
export function StartRegistrationForm({ domain, domainText }: { domain: string | null; domainText: string | null }) {
  const [state, action] = useActionState<FormState, FormData>(startRegistration, {});
  const e = state.errors ?? {};
  const [typed, setTyped] = useState(state.values?.email?.replace(`@${domain}`, "") ?? "");
  // Someone pasting a full address: drop the fixed suffix so the field doesn't read "x@y.com@domain".
  const showSuffix = !!domain && !typed.includes("@");
  if (state.ok)
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-100 text-emerald-700">
          <MailCheck className="size-7" />
        </span>
        <div>
          <p className="font-semibold">Cek email Anda</p>
          <p className="mt-1 text-sm break-all text-slate-600">{state.values?.email}</p>
        </div>
        <Alert tone="success">{state.message}</Alert>
        <p className="text-xs text-slate-500">Tidak menerima email? Periksa folder Spam/Junk, lalu coba lagi dalam beberapa menit.</p>
        <Link href="/login" className="inline-block py-2 text-sm font-semibold text-blue-800 hover:underline">
          Kembali ke halaman masuk
        </Link>
      </div>
    );
  return (
    <form action={action} className="space-y-4" noValidate>
      <Steps current={1} />
      {domainText && (
        <Alert tone="info">
          Pendaftaran hanya untuk pegawai dengan email <b>{domainText}</b>.
        </Alert>
      )}
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <Field label="Email kantor" name="email" required error={e.email} hint="Kami akan mengirim link verifikasi ke email ini.">
        {domain ? (
          <div
            className={cn(
              "flex rounded-lg bg-white shadow-sm ring-1 focus-within:ring-2",
              e.email ? "ring-rose-500 focus-within:ring-rose-500" : "ring-slate-300 focus-within:ring-blue-700",
            )}
          >
            <input
              id="email"
              name="email"
              type="text"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="nama.pegawai"
              value={typed}
              onChange={(ev) => setTyped(ev.target.value)}
              required
              autoFocus
              aria-invalid={!!e.email || undefined}
              className="min-w-0 flex-1 rounded-lg border-0 bg-transparent px-3 py-2 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:ring-0 sm:text-sm"
            />
            {showSuffix && (
              <span className="flex shrink-0 items-center rounded-r-lg border-l border-slate-200 bg-slate-50 px-3 text-sm text-slate-600">@{domain}</span>
            )}
          </div>
        ) : (
          <Input name="email" type="email" autoComplete="email" defaultValue={state.values?.email} required autoFocus aria-invalid={!!e.email || undefined} />
        )}
      </Field>
      <SubmitButton className="min-h-11 w-full">Kirim Link Verifikasi</SubmitButton>
      <p className="text-center text-sm text-slate-600">
        Sudah punya akun?{" "}
        <Link href="/login" className="inline-block py-2 font-semibold text-blue-800 hover:underline">
          Masuk
        </Link>
      </p>
    </form>
  );
}

/** Registration step 2 (from the email link): name + password. */
export function CompleteRegistrationForm({ token, email }: { token: string; email: string }) {
  const [state, action] = useActionState<FormState, FormData>(completeRegistration, {});
  const e = state.errors ?? {};
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const rules = [
    { ok: pw.length >= 8, label: "Minimal 8 karakter" },
    { ok: /[A-Za-z]/.test(pw) && /\d/.test(pw), label: "Kombinasi huruf dan angka" },
    { ok: !!pw && pw === confirm, label: "Konfirmasi sama" },
  ];
  return (
    <form action={action} className="space-y-4" noValidate>
      <Steps current={2} />
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <input type="hidden" name="token" value={token} />
      <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm ring-1 ring-emerald-200">
        <MailCheck className="size-5 shrink-0 text-emerald-700" />
        <span className="min-w-0">
          <span className="block text-emerald-800">Email terverifikasi</span>
          <span className="block font-medium break-all">{email}</span>
        </span>
      </div>
      <Field label="Nama Lengkap" name="name" required error={e.name}>
        <Input name="name" autoComplete="name" defaultValue={state.values?.name} required autoFocus aria-invalid={!!e.name || undefined} />
      </Field>
      <Field label="Password" name="password" required error={e.password}>
        <PasswordInput name="password" autoComplete="new-password" required value={pw} onChange={(ev) => setPw(ev.target.value)} aria-invalid={!!e.password || undefined} />
      </Field>
      <Field label="Ulangi Password" name="confirm" required error={e.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" required value={confirm} onChange={(ev) => setConfirm(ev.target.value)} aria-invalid={!!e.confirm || undefined} />
      </Field>
      <ul className="space-y-1 text-sm" aria-live="polite">
        {rules.map((r) => (
          <li key={r.label} className={r.ok ? "flex items-center gap-2 text-emerald-700" : "flex items-center gap-2 text-slate-500"}>
            {r.ok ? <Check className="size-4" /> : <Circle className="size-4" />} {r.label}
          </li>
        ))}
      </ul>
      <SubmitButton className="min-h-11 w-full">Buat Akun</SubmitButton>
    </form>
  );
}

function Steps({ current }: { current: 1 | 2 }) {
  const steps = ["Verifikasi email", "Buat password"];
  return (
    <ol className="flex items-center gap-2 text-xs font-medium" aria-label="Langkah pendaftaran">
      {steps.map((label, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "now" : "next";
        return (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={state === "now" ? "step" : undefined}>
            <span
              className={
                state === "next"
                  ? "grid size-6 shrink-0 place-items-center rounded-full bg-slate-200 text-slate-600"
                  : "grid size-6 shrink-0 place-items-center rounded-full bg-blue-900 text-white"
              }
            >
              {state === "done" ? <Check className="size-3.5" /> : n}
            </span>
            <span className={state === "next" ? "text-slate-500" : "text-slate-900"}>{label}</span>
            {n < steps.length && <span className="h-px flex-1 bg-slate-200" />}
          </li>
        );
      })}
    </ol>
  );
}
