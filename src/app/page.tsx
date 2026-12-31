import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SquareCheck } from "lucide-react";
import kantor from "@/assets/kantor.webp";
import { CandiBentar, Tumpal } from "@/components/bali";
import { BookingRoad } from "@/components/booking-road";
import { InstallApp } from "@/components/install-app";
import { AppMark, BrandLogo } from "@/components/logo";
import { CareScene, ComplaintScene, DriverScene, HelpScene, InspectionScene, QuickScene, ResponseScene, ScheduleScene } from "@/components/feature-scenes";
import { ComplaintHorn, VehicleTrip } from "@/components/service-scenes";
import { cn } from "@/components/ui";
import { APP_MEANING, APP_NAME, OFFICE_NAME } from "@/lib/constants";

const ADDRESS = "Gedung KPKNL Singaraja, Jl. Udayana No. 10, Banyuasri, Kec. Buleleng, Kab. Buleleng, Bali 81116";

export const metadata: Metadata = {
  title: { absolute: `${APP_NAME} | Portal Kendaraan Operasional ${OFFICE_NAME}` },
  description: `Portal peminjaman kendaraan dinas operasional dan pengaduan internal pegawai ${OFFICE_NAME}.`,
};

const features = [
  { scene: ScheduleScene, name: "Transparansi Ketersediaan", brief: <>Jadwal <em>real-time</em></>, text: "Jadwal pemakaian setiap kendaraan dapat dilihat seluruh pegawai sebelum merencanakan perjalanan." },
  { scene: QuickScene, name: "Peminjaman Cepat", brief: "Persetujuan instan", text: "Pilih tanggal, kendaraan yang tersedia langsung terlihat. Pengajuan lama bisa dipakai ulang." },
  { scene: DriverScene, name: "Kesiapan Driver", brief: "Siap sedia", text: "Lihat driver yang siap bertugas dan pilih langsung saat mengajukan peminjaman." },
  { scene: InspectionScene, name: "Kesiapan Kendaraan", brief: "Layak jalan", text: "Kondisi, jadwal servis, dan pajak tiap kendaraan dipantau agar siap dipakai setiap hari." },
  { scene: ResponseScene, name: "Tim Responsif", brief: "Cepat tanggap", text: "Ada kendala di lapangan? Laporkan dari ponsel dan Subbagian Umum langsung diberi tahu." },
  { scene: CareScene, name: "Evaluasi dan Pemeliharaan", brief: "Servis berkala", text: "Penilaian saat pengembalian menjadi dasar servis dan perbaikan yang tercatat rapi." },
  { scene: ComplaintScene, name: "Pengaduan Internal", brief: "Identitas pengirim dirahasiakan", text: "Sampaikan keluhan dan masukan terkait pelayanan di lingkungan kerja. Identitas dapat dirahasiakan, dan tindak lanjutnya bisa dipantau." },
];

const services = [
  {
    scene: VehicleTrip,
    no: "01 / Mobilitas",
    name: "Peminjaman Kendaraan Dinas",
    tag: "Jadwal, pengajuan, pengembalian",
    text: "Untuk perjalanan dinas dan kegiatan operasional. Cek jadwal, ajukan dengan nomor dasar penugasan, pilih dengan atau tanpa pengemudi, lalu laporkan pengembalian.",
    href: "/kendaraan",
    cta: "Masuk ke Layanan Kendaraan",
  },
  {
    scene: ComplaintHorn,
    no: "02 / Pengaduan",
    name: "Pengaduan Internal",
    tag: "Identitas dapat dirahasiakan",
    text: "Sampaikan keluhan dan masukan terkait pelayanan di lingkungan kerja, lengkap dengan bukti dan dokumen pendukung, lalu pantau tindak lanjutnya.",
    href: "/pengaduan",
    cta: "Masuk ke Layanan Pengaduan",
  },
];

const steps = [
  { t: "Cek jadwal", d: "Pastikan kendaraan tersedia pada tanggal yang dibutuhkan." },
  { t: "Ajukan", d: "Isi formulir dengan nomor dasar penugasan, tujuan, dan tanggal." },
  { t: "Tunggu persetujuan", d: "Subbagian Umum menyetujui, mengalihkan, atau menolak pengajuan." },
  { t: "Kembalikan", d: "Setelah dipakai, laporkan pengembalian dan kondisi kendaraan." },
];

const faqs = [
  { q: "Siapa yang dapat menggunakan portal ini?", a: `Pegawai ${OFFICE_NAME} yang memiliki akun resmi kemenkeu.go.id dan telah mendapatkan persetujuan dari tim ${APP_NAME}.` },
  { q: "Apa yang perlu disiapkan sebelum mengajukan?", a: "Nomor dasar penugasan (Surat Tugas/Nota Dinas/Izin atasan), tujuan, jumlah penumpang, dan tanggal pemakaian." },
  { q: "Bagaimana jika kendaraan yang dipilih sudah terpakai?", a: "Formulir langsung memberi tahu jika jadwalnya bentrok dan menampilkan kendaraan lain yang tersedia. Subbagian Umum juga dapat mengalihkan pengajuan ke kendaraan lain." },
  { q: "Bagaimana saya tahu pengajuan disetujui?", a: "Anda menerima email beserta undangan kalender. Terima undangannya agar perjalanan tercatat di kalender Outlook dan Microsoft Teams." },
  { q: "Bagaimana jika perjalanan batal?", a: "Batalkan melalui menu Pengajuan Saya sebelum hari keberangkatan agar kendaraan dapat dipakai pegawai lain." },
  { q: "Apa yang dilakukan setelah kendaraan selesai dipakai?", a: "Isi formulir pengembalian: kebersihan kendaraan, kendala selama pemakaian, dan apakah perlu perbaikan." },
  { q: "Apakah identitas pelapor pengaduan aman?", a: "Anda dapat memilih merahasiakan identitas dari petugas yang menindaklanjuti dengan mencentang “Rahasiakan identitas saya” di formulir pengaduan. Lampiran disimpan secara privat." },
];

const wrap = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const eyebrow = "text-xs font-bold tracking-[0.16em] uppercase";
const h2 = "text-3xl font-bold tracking-tight text-balance sm:text-4xl";
const button = "inline-flex min-h-12 items-center justify-center rounded-xl px-6 py-2 font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";
const gold = `${button} bg-gold text-brand hover:brightness-105`;
const ghost = `${button} bg-white/10 text-white hover:bg-white/15`;

/**
 * Public landing page; its content needs no session or database. Links go straight to the app pages: the proxy sends visitors
 * without a session to /login first and brings them back afterwards.
 */
export default function Landing() {
  return (
    <div className={"bg-white text-brand"}>
      <header className="hero relative overflow-hidden text-white">
        <CandiBentar />
        <div className={cn(wrap, "relative")}>
          <div className="flex items-center gap-3 border-b border-white/15 py-5">
            <BrandLogo className="h-8 sm:h-10" priority />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm max-[439px]:hidden font-bold sm:text-base">{OFFICE_NAME.toUpperCase()}</p>
              <p className="truncate text-xs max-[439px]:hidden text-white/70">Subbagian Umum</p>
            </div>
            <Link href="/beranda" className={cn(ghost, "min-h-11 shrink-0 px-5 text-sm")}>Masuk</Link>
          </div>

          <div className="grid gap-10 pt-14 pb-16 lg:grid-cols-[1fr_340px] lg:items-center lg:pt-16 lg:pb-10">
            <div>
              <div className="flex items-center gap-4">
                <AppMark light className="h-14 w-16 sm:h-16 sm:w-[4.6rem]" />
                <div>
                  <p className="shine w-fit text-3xl font-bold tracking-[0.05em] text-gold max-[379px]:text-2xl sm:text-4xl">{APP_NAME}</p>
                  <p className="mt-1 text-sm font-semibold tracking-wide text-gold">{APP_MEANING}</p>
                </div>
              </div>
              <h1 className="mt-6 text-4xl leading-[1.15] font-bold tracking-tight text-balance sm:text-5xl lg:text-[56px]">
                Portal Manajemen Kendaraan Operasional
              </h1>
              <p className="mt-6 max-w-xl text-lg text-gold">
                Mobilitas terkoordinasi, tugas terlayani.<br /><span className="text-white/80">Peminjaman kendaraan dinas dan pengaduan internal dalam satu tempat.</span>
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#layanan" className={gold}>Pilih layanan ↓</a>
                <a href="#bantuan" className={ghost}>Pusat bantuan</a>
                <InstallApp className={cn(ghost, "gap-2 lg:hidden")} />
              </div>
            </div>
            <div className="rounded-3xl bg-gold p-8 text-brand">
              <p className={eyebrow}>Sarana mobilitas kedinasan</p>
              <div className="mt-4 flex items-center gap-4">
                <p className="text-8xl leading-none font-bold tracking-tighter">{features.length}</p>
                <p className="text-2xl leading-tight font-bold">Fitur untuk kelancaran tugas</p>
              </div>
              <ul className="mt-5 space-y-2 border-t border-brand/20 pt-5 text-sm">
                {features.map((f) => (
                  <li key={f.name} className="flex items-start gap-2">
                    <SquareCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span><strong className="font-bold">{f.name}</strong> – {f.brief}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <BookingRoad />

          <p className="py-6 text-sm text-white/80">
            Melayani Sepenuh Hati dengan Semangat SAKTI (Santun, Akuntabel, Kolaborasi, Transparansi, Integritas)
          </p>
        </div>
        <Tumpal />
      </header>

      <main id="konten">
        <section className="py-16 lg:py-24">
          <div className={cn(wrap, "grid gap-10 lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-14")}>
            <figure className="rounded-3xl bg-slate-50 p-4">
              <Image src={kantor} alt={`Gedung ${OFFICE_NAME}`} className="w-full rounded-2xl" sizes="(min-width: 1024px) 420px, 100vw" />
              <figcaption className="mt-4 rounded-xl bg-gold-soft px-3 py-3 text-center text-sm font-bold">Gedung {OFFICE_NAME}</figcaption>
            </figure>
            <div>
              <p className={cn(eyebrow, "text-slate-600")}>Melanjutkan hal-hal baik</p>
              <h2 className={cn(h2, "mt-3")}>Akses Kemudahan Layanan Mobilitas Bersama</h2>
              <div className="mt-6 space-y-4 leading-relaxed text-slate-600">
                <p>Portal ini dibuat untuk mendukung kelancaran tugas kedinasan pegawai {OFFICE_NAME}, sebagai bentuk komitmen Subbagian Umum menghadirkan pencatatan digital.</p>
                <p>Tujuannya sederhana: pegawai lebih mudah melihat ketersediaan kendaraan kapan saja sebelum merencanakan perjalanan dinas, secara transparan.</p>
                <p>Mari terus jaga kebersamaan dan kelancaran tugas kita dengan semangat SAKTI.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="fitur" className="scroll-mt-4 border-t border-slate-200 py-16 lg:py-24">
          <div className={wrap}>
            <p className={cn(eyebrow, "text-slate-600")}>Mobilitas terkoordinasi, tugas terlayani</p>
            <h2 className={cn(h2, "mt-3")}>Tujuh Fitur {APP_NAME}</h2>
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ scene: Scene, name, text }) => (
                // The seventh card has no neighbours, so it fills its row with the picture beside the text.
                <li key={name} className="group rounded-3xl border border-slate-200 p-5 sm:p-6 sm:nth-7:col-span-full sm:nth-7:flex sm:nth-7:items-center sm:nth-7:gap-8">
                  <div className="shrink-0 sm:group-nth-7:w-2/5 lg:group-nth-7:w-[30%]"><Scene /></div>
                  <div className="mt-5 sm:group-nth-7:mt-0">
                    <h3 className="text-xl font-bold">{name}</h3>
                    <p className="mt-2 leading-relaxed text-slate-600">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="layanan" className="scroll-mt-4 bg-slate-50 py-16 lg:py-24">
          <div className={wrap}>
            <p className={cn(eyebrow, "text-slate-600")}>Satu portal, dua layanan</p>
            <h2 className={cn(h2, "mt-3")}>Pilih Layanan</h2>
            <div className="mt-10 grid gap-5 md:grid-cols-2">
              {services.map(({ scene: Scene, ...s }, i) => {
                const dark = i === 0;
                return (
                  <article key={s.name} className={cn("flex flex-col rounded-3xl p-7 sm:p-9", dark ? "bg-brand text-white" : "border border-slate-200 bg-white")}>
                    <div className="flex h-14 items-center justify-between gap-4">
                      <Scene />
                      <span className={cn(eyebrow, "shrink-0", dark ? "text-white/70" : "text-slate-600")}>{s.no}</span>
                    </div>
                    <h3 className="mt-6 text-2xl font-bold">{s.name}</h3>
                    <p className={cn("mt-4 rounded-lg px-3 py-2.5 text-sm font-bold", dark ? "bg-white/10 text-gold" : "bg-gold-soft")}>{s.tag}</p>
                    <p className={cn("mt-5 mb-8 leading-relaxed", dark ? "text-white/85" : "text-slate-600")}>{s.text}</p>
                    <Link href={s.href} className={cn("mt-auto text-center", dark ? gold : `${button} bg-brand text-white hover:brightness-125`)}>{s.cta} →</Link>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-gold-soft py-16 lg:py-20">
          <div className={wrap}>
            <h2 className={h2}>Alur peminjaman kendaraan</h2>
            <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s, i) => (
                <li key={s.t}>
                  <span className="grid size-11 place-items-center rounded-xl bg-brand text-lg font-bold text-gold" aria-hidden>{i + 1}</span>
                  <h3 className="mt-4 text-lg font-bold">{s.t}</h3>
                  <p className="mt-1 leading-relaxed text-slate-600">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="bantuan" className="scroll-mt-4 py-16 lg:py-24">
          <div className={cn(wrap, "grid gap-10 lg:grid-cols-[1fr_1.6fr]")}>
            <div>
              <p className={cn(eyebrow, "text-slate-600")}>Koordinasi tetap hangat</p>
              <h2 className={cn(h2, "mt-3")}>Ketentuan Umum & Pusat Bantuan</h2>
              <p className="mt-5 leading-relaxed text-slate-600">
                Untuk kebutuhan mendadak, perubahan jadwal, atau kendala di lapangan, laporkan lewat menu Kendala Lapangan setelah masuk, atau hubungi Subbagian Umum {OFFICE_NAME}.
              </p>
              <p className="mt-6 flex flex-wrap gap-x-6 font-bold">
                <Link href="/daftar" className="py-2 underline underline-offset-4">Daftar akun</Link>
                <Link href="/lupa-password" className="py-2 underline underline-offset-4">Lupa password</Link>
              </p>
              <div className="mt-8 max-w-sm"><HelpScene /></div>
            </div>
            <div className="divide-y divide-slate-200 self-start rounded-3xl border border-slate-200">
              {faqs.map((f, i) => (
                <details key={f.q} open={i === 0} className="faq group p-5 sm:p-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span aria-hidden className="text-2xl leading-none font-normal transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-slate-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-brand text-sm text-white/75">
        <Tumpal />
        <div className={cn(wrap, "grid gap-10 py-12 md:grid-cols-[2fr_1fr_1.5fr]")}>
          <div>
            <BrandLogo />
            <p className="mt-4 text-lg font-bold text-white">{OFFICE_NAME}</p>
            <p className="mt-2 max-w-sm leading-relaxed">Pusat koordinasi dan transparansi layanan Subbagian Umum untuk mendukung kelancaran tugas seluruh seksi.</p>
          </div>
          <nav aria-label="Navigasi portal">
            <p className="font-bold text-gold">Navigasi Portal</p>
            <ul className="mt-2">
              {[["/kendaraan", "Kendaraan Dinas"], ["/pengaduan", "Pengaduan Internal"], ["/saya", "Pengajuan Saya"]].map(([href, label]) => (
                <li key={href}><Link href={href} className="inline-block py-1.5 hover:text-white">{label}</Link></li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="font-bold text-gold">Kantor</p>
            <p className="mt-3 leading-relaxed">{ADDRESS}</p>
          </div>
        </div>
        <p className={wrap}><span className="block border-t border-white/15 py-6">© 2026 Subbagian Umum, {OFFICE_NAME} · Direktorat Jenderal Kekayaan Negara</span></p>
      </footer>
    </div>
  );
}
