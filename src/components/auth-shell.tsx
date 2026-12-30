import Link from "next/link";
import { ArrowLeft, CalendarSearch, Car, Headset, UserCheck, Wrench, Zap } from "lucide-react";
import { APP_MEANING, OFFICE_NAME } from "@/lib/constants";
import { CandiBentar } from "./bali";
import { Logo } from "./logo";

const points = [
  { icon: CalendarSearch, text: "Transparansi ketersediaan" },
  { icon: Zap, text: "Peminjaman cepat" },
  { icon: UserCheck, text: "Kesiapan driver" },
  { icon: Car, text: "Kesiapan kendaraan" },
  { icon: Headset, text: "Tim responsif di lapangan" },
  { icon: Wrench, text: "Evaluasi dan pemeliharaan" },
];

/** Login, registration and password pages: navy panel on the left, form on the right. */
export function AuthShell({ title, description, back = true, children }: { title: string; description?: string; back?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <section className="hero relative overflow-hidden px-6 pt-8 pb-14 text-white lg:flex lg:w-1/2 lg:flex-col lg:justify-between lg:gap-10 lg:p-14">
        <CandiBentar />
        <Link href="/" aria-label="Halaman depan" className="relative inline-block"><Logo light /></Link>
        <div className="relative mt-6 lg:mt-0">
          <p className="max-w-lg text-2xl leading-tight font-bold tracking-tight text-balance lg:text-5xl">{APP_MEANING}</p>
          <p className="mt-2 max-w-md text-white/80 lg:mt-4 lg:text-lg">Mobilitas terkoordinasi, tugas terlayani.</p>
          <ul className="mt-10 hidden max-w-lg grid-cols-2 gap-3 lg:grid">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 rounded-2xl bg-white/[0.07] p-4 text-sm font-medium">
                <Icon className="size-6 shrink-0 text-gold" aria-hidden /> {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative hidden text-sm text-white/70 lg:block">Subbagian Umum, {OFFICE_NAME}</p>
      </section>

      <main id="konten" className="relative -mt-6 flex flex-1 items-start justify-center rounded-t-[1.75rem] bg-slate-50 px-6 pt-8 pb-12 lg:mt-0 lg:items-center lg:rounded-none">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          <div className="mt-7 space-y-4">{children}</div>
          {back && (
            <Link href="/" className="mt-8 inline-flex items-center gap-2 py-2 text-sm font-semibold text-slate-600 hover:text-brand">
              <ArrowLeft className="size-4" /> Kembali ke halaman depan
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}

export function safeNext(n: unknown) {
  return typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/beranda";
}
