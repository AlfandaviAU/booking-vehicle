import Link from "next/link";
import { ArrowRight, Ban, CalendarDays, Car, ClipboardCheck, FilePlus2, KeyRound, MessageSquareWarning, Search } from "lucide-react";
import { OFFICE_NAME } from "@/lib/constants";

const steps = [
  { icon: CalendarDays, title: "Cek jadwal", text: "Pastikan kendaraan tersedia pada tanggal yang dibutuhkan." },
  { icon: FilePlus2, title: "Ajukan", text: "Isi form dengan nomor dasar penugasan, tujuan, dan tanggal." },
  { icon: ClipboardCheck, title: "Persetujuan", text: "Subbagian Umum menyetujui, mengalihkan, atau menolak pengajuan." },
  { icon: KeyRound, title: "Kembalikan", text: "Setelah dipakai, isi form pengembalian dan kondisi kendaraan." },
];

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 to-blue-950 text-white shadow-sm">
        <div className="h-1.5 bg-amber-400" />
        <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-widest text-amber-300 uppercase">Subbagian Umum {OFFICE_NAME}</p>
            <h1 className="mt-2 max-w-2xl text-2xl font-bold tracking-tight sm:text-4xl">
              Layanan Internal Subbagian Umum
            </h1>
            <p className="mt-3 max-w-xl text-blue-100">
              Ajukan peminjaman kendaraan dinas, laporkan pengembalian, dan sampaikan pengaduan internal dalam satu tempat.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/kendaraan/ajukan"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-blue-950 hover:bg-amber-300"
              >
                <Car className="size-4" /> Pinjam Kendaraan
              </Link>
              <Link
                href="/pengaduan/baru"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/40 hover:bg-white/10"
              >
                <MessageSquareWarning className="size-4" /> Buat Pengaduan
              </Link>
            </div>
          </div>
          <Car className="hidden size-36 text-white/15 md:block" aria-hidden />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <ServiceCard
          icon={Car}
          title="Peminjaman Kendaraan Dinas"
          text="Untuk perjalanan dinas dan kegiatan operasional. Cek jadwal, ajukan dengan nomor dasar penugasan, lalu laporkan pengembalian."
          links={[
            { href: "/kendaraan", label: "Lihat Jadwal", icon: CalendarDays },
            { href: "/kendaraan/ajukan", label: "Ajukan", icon: FilePlus2 },
          ]}
        />
        <ServiceCard
          icon={MessageSquareWarning}
          title="Pengaduan Internal"
          text="Sampaikan keluhan terkait pelayanan dan lingkungan kerja, lengkap dengan bukti pelayanan dan dokumen pendukung. Identitas dapat dirahasiakan."
          links={[
            { href: "/pengaduan", label: "Pengaduan Saya", icon: Search },
            { href: "/pengaduan/baru", label: "Buat Pengaduan", icon: FilePlus2 },
          ]}
        />
      </section>

      <section>
        <h2 className="mb-4 text-sm font-semibold tracking-wide text-slate-500 uppercase">Alur peminjaman kendaraan</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-blue-50 text-blue-800">
                  <s.icon className="size-5" aria-hidden />
                </span>
                <span className="text-xs font-semibold text-slate-400">Langkah {i + 1}</span>
              </div>
              <p className="mt-3 font-semibold">{s.title}</p>
              <p className="mt-1 text-sm text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-4 rounded-2xl bg-amber-50 p-6 ring-1 ring-amber-200 md:grid-cols-3">
        <h2 className="font-semibold text-amber-950 md:col-span-3">Hal penting</h2>
        <Tip icon={Search} title="Pantau status">
          Lihat status pengajuan (disetujui, dialihkan, ditolak, dibatalkan) di{" "}
          <Link href="/saya" className="font-medium underline">Pengajuan Saya</Link>.
        </Tip>
        <Tip icon={Ban} title="Batalkan jika tidak jadi">
          Agar kendaraan bisa dipakai pegawai lain, batalkan pengajuan yang tidak jadi digunakan.
        </Tip>
        <Tip icon={KeyRound} title="Wajib lapor pengembalian">
          Laporkan kebersihan dan kendala kendaraan (rem, AC, dan lainnya) saat mengembalikan kunci.
        </Tip>
      </section>

      <div className="text-center">
        <Link href="/saya" className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline">
          Sudah mengajukan? Lihat Pengajuan Saya <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}

function ServiceCard({
  icon: Icon,
  title,
  text,
  links,
}: {
  icon: typeof Car;
  title: string;
  text: string;
  links: { href: string; label: string; icon: typeof Car }[];
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <div className="flex-1 p-5">
        <span className="grid size-11 place-items-center rounded-xl bg-blue-900 text-white">
          <Icon className="size-5" aria-hidden />
        </span>
        <h2 className="mt-3 text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-slate-600">{text}</p>
      </div>
      <div className="grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-200">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="flex min-h-12 items-center justify-center gap-2 p-3 text-sm font-medium text-blue-800 hover:bg-blue-50">
            <l.icon className="size-4" aria-hidden /> {l.label}
          </Link>
        ))}
      </div>
    </article>
  );
}

function Tip({ icon: Icon, title, children }: { icon: typeof Car; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden />
      <div>
        <p className="font-medium text-amber-950">{title}</p>
        <p className="text-sm text-amber-900/80">{children}</p>
      </div>
    </div>
  );
}
