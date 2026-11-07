import type { ActivityNature, BookingStatus, ResourceType } from "@/db/schema";

export const OFFICE_NAME = "KPKNL Singaraja";

/** Password an admin reset sets on an account. The user should change it right after signing in. */
export const RESET_PASSWORD = "password123";

export const TYPE_LABEL: Record<ResourceType, string> = {
  kendaraan: "Kendaraan Dinas Operasional",
  ruangan: "Ruang Rapat",
};

export const TYPE_SHORT: Record<ResourceType, string> = {
  kendaraan: "Kendaraan",
  ruangan: "Ruang Rapat",
};

export const TYPE_PATH: Record<ResourceType, string> = {
  kendaraan: "/kendaraan",
  ruangan: "/ruangan",
};

export const STATUS_LABEL: Record<BookingStatus, string> = {
  menunggu: "Menunggu Persetujuan",
  disetujui: "Disetujui",
  dialihkan: "Dialihkan",
  ditolak: "Ditolak",
  dibatalkan: "Dibatalkan",
};

export const STATUS_STYLE: Record<BookingStatus, string> = {
  menunggu: "bg-amber-100 text-amber-800 ring-amber-200",
  disetujui: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  dialihkan: "bg-sky-100 text-sky-800 ring-sky-200",
  ditolak: "bg-rose-100 text-rose-800 ring-rose-200",
  dibatalkan: "bg-slate-200 text-slate-700 ring-slate-300",
};

/** Pengembalian kendaraan */
export const CLEANLINESS_OPTIONS = [
  { value: "bersih", label: "Bersih" },
  { value: "kurang_bersih", label: "Kurang bersih" },
  { value: "kotor", label: "Kotor, perlu dibersihkan" },
] as const;
export type Cleanliness = (typeof CLEANLINESS_OPTIONS)[number]["value"];
export const CLEANLINESS_LABEL = Object.fromEntries(CLEANLINESS_OPTIONS.map((o) => [o.value, o.label])) as Record<string, string>;

export const ISSUE_OPTIONS = [
  { value: "rem", label: "Rem kurang pakem" },
  { value: "ac", label: "AC tidak dingin" },
  { value: "lainnya", label: "Lain-lain" },
] as const;
export const ISSUE_LABEL = Object.fromEntries(ISSUE_OPTIONS.map((o) => [o.value, o.label])) as Record<string, string>;

/** Statuses that occupy a resource on the schedule. */
export const ACTIVE_STATUSES: BookingStatus[] = ["disetujui", "dialihkan"];

export const NATURE_OPTIONS: { value: ActivityNature; label: string; hint: string }[] = [
  { value: "internal", label: "Internal", hint: "Seluruh peserta pegawai KPKNL Singaraja" },
  {
    value: "internal_eksternal",
    label: "Internal & Eksternal",
    hint: "Peserta campuran pegawai dan pihak luar",
  },
  { value: "full_eksternal", label: "Full Eksternal", hint: "Kegiatan pihak luar / mitra kerja" },
  { value: "lainnya", label: "Lainnya", hint: "Sebutkan sifat kegiatan" },
];

export const NATURE_LABEL: Record<ActivityNature, string> = Object.fromEntries(
  NATURE_OPTIONS.map((o) => [o.value, o.label]),
) as Record<ActivityNature, string>;

export const UNITS = [
  "Kepala Kantor",
  "Subbagian Umum",
  "Seksi Pelayanan Penilaian",
  "Seksi Pelayanan Lelang",
  "Seksi Piutang Negara",
  "Seksi Pengelolaan Kekayaan Negara",
  "Seksi Kepatuhan Internal",
  "Seksi Hukum dan Informasi",
  "Fungsional Penilai",
  "Fungsional Pelelang",
];

export const RESOURCE_COLORS = [
  "#2563eb",
  "#059669",
  "#d97706",
  "#dc2626",
  "#7c3aed",
  "#0891b2",
  "#db2777",
  "#4b5563",
];

/* ---------- Pengaduan internal ---------- */

export const COMPLAINT_THEMES = [
  { value: "lelang", label: "Pelayanan Lelang" },
  { value: "penilaian", label: "Pelayanan Penilaian" },
  { value: "piutang", label: "Pengurusan Piutang Negara" },
  { value: "kekayaan_negara", label: "Pengelolaan Kekayaan Negara" },
  { value: "sarpras", label: "Sarana & Prasarana Kantor" },
  { value: "kepegawaian", label: "Kepegawaian & Administrasi" },
  { value: "etika", label: "Perilaku / Etika Pegawai" },
  { value: "ti", label: "Teknologi Informasi & Aplikasi" },
  { value: "lainnya", label: "Lainnya" },
] as const;
export const COMPLAINT_THEME_LABEL = Object.fromEntries(COMPLAINT_THEMES.map((t) => [t.value, t.label])) as Record<string, string>;

export const COMPLAINT_STATUSES = ["diterima", "diproses", "selesai", "ditolak"] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];
export const COMPLAINT_STATUS_LABEL: Record<ComplaintStatus, string> = {
  diterima: "Diterima",
  diproses: "Sedang Ditindaklanjuti",
  selesai: "Selesai",
  ditolak: "Tidak Dapat Ditindaklanjuti",
};
export const COMPLAINT_STATUS_STYLE: Record<ComplaintStatus, string> = {
  diterima: "bg-amber-100 text-amber-800 ring-amber-200",
  diproses: "bg-sky-100 text-sky-800 ring-sky-200",
  selesai: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  ditolak: "bg-slate-200 text-slate-700 ring-slate-300",
};

/** Attachments: bukti pelayanan + dokumen pendukung */
export const ATTACHMENT_KINDS = {
  bukti: { label: "Bukti Pelayanan", hint: "Foto, tangkapan layar, kuitansi, atau tanda terima layanan." },
  dokumen: { label: "Dokumen Pendukung", hint: "Surat, nota dinas, berita acara, atau dokumen lain yang relevan." },
} as const;
export type AttachmentKind = keyof typeof ATTACHMENT_KINDS;
export const MAX_FILES_PER_KIND = 5;
export const MAX_FILE_MB = 10;
export const ALLOWED_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];
export const ALLOWED_FILE_ACCEPT = ".jpg,.jpeg,.png,.webp,.heic,.pdf,.doc,.docx,.xls,.xlsx";
