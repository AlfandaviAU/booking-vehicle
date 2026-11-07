"use client";

import { useActionState } from "react";
import { adminLogin } from "@/app/actions/admin-session";
import type { FormState } from "@/app/actions/booking";
import { SubmitButton } from "./forms";
import { Alert, Field, Input } from "./ui";

export function AdminLoginForm() {
  const [state, action] = useActionState<FormState, FormData>(adminLogin, {});
  return (
    <form action={action} className="space-y-4">
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <Field label="Email" name="email" required>
        <Input name="email" type="email" autoComplete="username" defaultValue={state.values?.email} required autoFocus />
      </Field>
      <Field label="Password" name="password" required>
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <SubmitButton className="w-full">Masuk</SubmitButton>
    </form>
  );
}
