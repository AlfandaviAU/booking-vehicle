import { APP_NAME, OFFICE_NAME } from "./constants";

/**
 * Text of the public front page. These are the defaults; the admin can change them at /admin/halaman-depan
 * (stored in site_content, read by getLanding). Features, services and steps have a fixed number of items
 * because each has its own illustration or place in the layout; questions can be added and removed.
 */
export const LANDING_DEFAULTS = {
  heroTitle: "Portal Manajemen Kendaraan Operasional",
  heroTagline: "Mobilitas terkoordinasi, tugas terlayani.",
  heroText: "Peminjaman kendaraan dinas dan pengaduan internal dalam satu tempat.",
  cardEyebrow: "Sarana mobilitas kedinasan",
  cardTitle: "Fitur untuk kelancaran tugas",
  heroNote: "Melayani Sepenuh Hati dengan Semangat SAKTI (Santun, Akuntabel, Kolaborasi, Transparansi, Integritas)",

  aboutEyebrow: "Melanjutkan hal-hal baik",
  aboutTitle: "Akses Kemudahan Layanan Mobilitas Bersama",
  aboutText: [
    `Portal ini dibuat untuk mendukung kelancaran tugas kedinasan pegawai ${OFFICE_NAME}, sebagai bentuk komitmen Subbagian Umum menghadirkan pencatatan digital.`,
    "Tujuannya sederhana: pegawai lebih mudah melihat ketersediaan kendaraan kapan saja sebelum merencanakan perjalanan dinas, secara transparan.",
    "Mari terus jaga kebersamaan dan kelancaran tugas kita dengan semangat SAKTI.",
  ].join("\n\n"),

  featuresEyebrow: "Mobilitas terkoordinasi, tugas terlayani",
  featuresTitle: `Tujuh Fitur ${APP_NAME}`,
  features: [
    { name: "Transparansi Ketersediaan", brief: "Jadwal real-time", text: "Jadwal pemakaian setiap kendaraan dapat dilihat seluruh pegawai sebelum merencanakan perjalanan." },
    { name: "Peminjaman Cepat", brief: "Persetujuan instan", text: "Pilih tanggal, kendaraan yang tersedia langsung terlihat. Pengajuan lama bisa dipakai ulang." },
    { name: "Kesiapan Driver", brief: "Siap sedia", text: "Lihat driver yang siap bertugas dan pilih langsung saat mengajukan peminjaman." },
    { name: "Kesiapan Kendaraan", brief: "Layak jalan", text: "Kondisi, jadwal servis, dan pajak tiap kendaraan dipantau agar siap dipakai setiap hari." },
    { name: "Tim Responsif", brief: "Cepat tanggap", text: "Ada kendala di lapangan? Laporkan dari ponsel dan Subbagian Umum langsung diberi tahu." },
    { name: "Evaluasi dan Pemeliharaan", brief: "Servis berkala", text: "Penilaian saat pengembalian menjadi dasar servis dan perbaikan yang tercatat rapi." },
    { name: "Pengaduan Internal", brief: "Identitas pengirim dirahasiakan", text: "Sampaikan keluhan dan masukan terkait pelayanan di lingkungan kerja. Identitas dapat dirahasiakan, dan tindak lanjutnya bisa dipantau." },
  ],

  servicesEyebrow: "Satu portal, dua layanan",
  servicesTitle: "Pilih Layanan",
  services: [
    {
      name: "Peminjaman Kendaraan Dinas",
      tag: "Jadwal, pengajuan, pengembalian",
      text: "Untuk perjalanan dinas dan kegiatan operasional. Cek jadwal, ajukan dengan nomor dasar penugasan, pilih dengan atau tanpa pengemudi, lalu laporkan pengembalian.",
      cta: "Masuk ke Layanan Kendaraan",
    },
    {
      name: "Pengaduan Internal",
      tag: "Identitas dapat dirahasiakan",
      text: "Sampaikan keluhan dan masukan terkait pelayanan di lingkungan kerja, lengkap dengan bukti dan dokumen pendukung, lalu pantau tindak lanjutnya.",
      cta: "Masuk ke Layanan Pengaduan",
    },
  ],

  stepsTitle: "Alur peminjaman kendaraan",
  steps: [
    { name: "Cek jadwal", text: "Pastikan kendaraan tersedia pada tanggal yang dibutuhkan." },
    { name: "Ajukan", text: "Isi formulir dengan nomor dasar penugasan, tujuan, dan tanggal." },
    { name: "Tunggu persetujuan", text: "Subbagian Umum menyetujui, mengalihkan, atau menolak pengajuan." },
    { name: "Kembalikan", text: "Setelah dipakai, laporkan pengembalian dan kondisi kendaraan." },
  ],

  helpEyebrow: "Koordinasi tetap hangat",
  helpTitle: "Ketentuan Umum & Pusat Bantuan",
  helpText: `Untuk kebutuhan mendadak, perubahan jadwal, atau kendala di lapangan, laporkan lewat menu Kendala Lapangan setelah masuk, atau hubungi Subbagian Umum ${OFFICE_NAME}.`,
  faqs: [
    { q: "Siapa yang dapat menggunakan portal ini?", a: `Pegawai ${OFFICE_NAME} yang memiliki akun resmi kemenkeu.go.id dan telah mendapatkan persetujuan dari tim ${APP_NAME}.` },
    { q: "Apa yang perlu disiapkan sebelum mengajukan?", a: "Nomor dasar penugasan (Surat Tugas/Nota Dinas/Izin atasan), tujuan, jumlah penumpang, dan tanggal pemakaian." },
    { q: "Bagaimana jika kendaraan yang dipilih sudah terpakai?", a: "Formulir langsung memberi tahu jika jadwalnya bentrok dan menampilkan kendaraan lain yang tersedia. Subbagian Umum juga dapat mengalihkan pengajuan ke kendaraan lain." },
    { q: "Bagaimana saya tahu pengajuan disetujui?", a: "Anda menerima email beserta undangan kalender. Terima undangannya agar perjalanan tercatat di kalender Outlook dan Microsoft Teams." },
    { q: "Bagaimana jika perjalanan batal?", a: "Batalkan melalui menu Pengajuan Saya sebelum hari keberangkatan agar kendaraan dapat dipakai pegawai lain." },
    { q: "Apa yang dilakukan setelah kendaraan selesai dipakai?", a: "Isi formulir pengembalian: kebersihan kendaraan, kendala selama pemakaian, dan apakah perlu perbaikan." },
    { q: "Apakah identitas pelapor pengaduan aman?", a: "Anda dapat memilih merahasiakan identitas dari petugas yang menindaklanjuti dengan mencentang “Rahasiakan identitas saya” di formulir pengaduan. Lampiran disimpan secara privat." },
  ],

  footerText: "Pusat koordinasi dan transparansi layanan Subbagian Umum untuk mendukung kelancaran tugas seluruh seksi.",
  address: "Gedung KPKNL Singaraja, Jl. Udayana No. 10, Banyuasri, Kec. Buleleng, Kab. Buleleng, Bali 81116",
};

export type Landing = typeof LANDING_DEFAULTS;

/** Longest single-line and multi-line texts, and most questions. */
export const LINE_MAX = 150;
export const TEXT_MAX = 1500;
export const FAQ_MAX = 20;
