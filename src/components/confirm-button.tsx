"use client";

import { useId, useRef, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { CircleHelp, Loader2, TriangleAlert } from "lucide-react";
import { SubmitButton } from "./forms";
import { Button, cn } from "./ui";

type Variant = ComponentProps<typeof Button>["variant"];

/**
 * Submit button that asks first, in the app's own dialog. Put it inside the form: the confirm button in the
 * dialog submits that form, with `name`/`value` if given.
 */
export function ConfirmButton({
  children,
  variant,
  className,
  title,
  body,
  confirmLabel,
  danger,
  name,
  value,
}: {
  children: ReactNode;
  variant?: Variant;
  className?: string;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  name?: string;
  value?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const { pending } = useFormStatus();
  const close = () => dialog.current?.close();
  const Icon = danger ? TriangleAlert : CircleHelp;
  return (
    <>
      <Button type="button" variant={variant} className={className} disabled={pending} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        {pending && <Loader2 className="size-4 animate-spin" />}
        {children}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-body`}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white text-left text-slate-900 shadow-2xl transition duration-150 backdrop:bg-brand-950/50 open:starting:scale-95 open:starting:opacity-0 motion-reduce:transition-none"
      >
        <div className="p-6">
          <span className={cn("grid size-12 place-items-center rounded-full", danger ? "bg-rose-100 text-rose-700" : "bg-brand-100 text-brand-800")}>
            <Icon className="size-6" aria-hidden />
          </span>
          <h2 id={`${id}-title`} className="mt-4 text-lg font-bold text-balance break-words">{title}</h2>
          <div id={`${id}-body`} className="mt-2 space-y-3 text-sm leading-relaxed break-words text-slate-600">{body}</div>
          {/* Cancel comes first so it has the focus when the dialog opens. */}
          <div className="mt-6 grid gap-2 sm:flex sm:justify-end">
            <Button type="button" variant="secondary" onClick={close}>Batal</Button>
            {/* The click closes the dialog; the form still submits as the click's default action. */}
            <span className="contents" onClick={close}>
              <SubmitButton variant={danger ? "danger" : "primary"} name={name} value={value}>{confirmLabel}</SubmitButton>
            </span>
          </div>
        </div>
      </dialog>
    </>
  );
}
