import { CalendarDays, ShieldCheck } from "lucide-react";
import { Card } from "./ui";
import { OFFICE_NAME } from "@/lib/constants";

export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto mt-6 max-w-sm sm:mt-12">
      <div className="mb-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-amber-400 text-blue-950">
          <CalendarDays className="size-7" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">{title}</h1>
        <p className="text-slate-600">Layanan Internal Subbagian Umum {OFFICE_NAME}</p>
      </div>
      <Card className="space-y-4">
        {children}
        <p className="flex items-start gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />
          Password disimpan dalam bentuk hash terenkripsi satu arah dan tidak dapat dilihat siapa pun, termasuk admin.
        </p>
      </Card>
    </div>
  );
}

export function safeNext(n: unknown) {
  return typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/";
}
