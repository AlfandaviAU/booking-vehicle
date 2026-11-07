"use server";

import { randomBytes } from "node:crypto";
import { head } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, complaintEvents, complaintFiles, complaints } from "@/db";
import { requireAdmin, requireUser } from "@/lib/auth";
import {
  ALLOWED_FILE_TYPES,
  COMPLAINT_STATUSES,
  COMPLAINT_STATUS_LABEL,
  COMPLAINT_THEMES,
  MAX_FILES_PER_KIND,
  MAX_FILE_MB,
  type ComplaintStatus,
} from "@/lib/constants";
import { getComplaintById, uploadPrefix } from "@/lib/complaints";
import { mailComplaintSubmitted, mailComplaintUpdated } from "@/lib/mail";
import { rateLimit } from "@/lib/security";
import { todayWib } from "@/lib/time";
import type { FormState } from "./booking";

const opt = (max: number) => z.string().trim().max(max, `Maks. ${max} karakter`).optional();

const schema = z.object({
  reporterName: z.string().trim().min(2, "Isi nama lengkap").max(120),
  unit: z.string().trim().min(1, "Isi unit").max(120),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((v) => !v || /^[+\d][\d\s-]{6,}$/.test(v), "Nomor telepon tidak valid")
    .optional(),
  theme: z.enum(COMPLAINT_THEMES.map((t) => t.value) as [string, ...string[]], { message: "Pilih tema pengaduan" }),
  themeOther: opt(120),
  subject: z.string().trim().min(5, "Tulis perihal pengaduan (min. 5 karakter)").max(200),
  description: z.string().trim().min(20, "Uraikan pengaduan dengan jelas (min. 20 karakter)").max(5000, "Maks. 5000 karakter"),
  incidentDate: z
    .string()
    .optional()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Tanggal tidak valid"),
  location: opt(200),
  expectation: opt(1000),
});

type Attachment = { kind: "bukti" | "dokumen"; pathname: string; filename: string };

function code() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rnd = Array.from(randomBytes(4), (b) => alphabet[b % alphabet.length]).join("");
  return `ADU-${todayWib().slice(2, 7).replace("-", "")}-${rnd}`;
}

export async function submitComplaint(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/pengaduan/baru");
  const raw = Object.fromEntries([...formData.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const values = { ...raw };

  const parsed = schema.safeParse(raw);
  const errors: Record<string, string> = {};
  if (!parsed.success) for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
  const d = parsed.data;
  if (d?.theme === "lainnya" && !d.themeOther) errors.themeOther = "Sebutkan tema pengaduan";
  if (d?.incidentDate && d.incidentDate > todayWib()) errors.incidentDate = "Tanggal kejadian tidak boleh di masa depan";

  // Attachments were uploaded straight to Blob; verify each one really is this user's file.
  let attachments: Attachment[] = [];
  try {
    attachments = JSON.parse(raw.attachments || "[]");
  } catch {}
  const prefix = uploadPrefix(user.email);
  attachments = attachments.filter(
    (a) => a && (a.kind === "bukti" || a.kind === "dokumen") && typeof a.pathname === "string" && a.pathname.startsWith(prefix),
  );
  if (attachments.filter((a) => a.kind === "bukti").length > MAX_FILES_PER_KIND || attachments.filter((a) => a.kind === "dokumen").length > MAX_FILES_PER_KIND)
    errors.attachments = `Maksimal ${MAX_FILES_PER_KIND} file per jenis lampiran`;
  if (!attachments.some((a) => a.kind === "bukti")) errors.bukti = "Lampirkan minimal 1 bukti pelayanan";

  if (Object.keys(errors).length || !d) return { errors, values, message: "Periksa kembali isian yang ditandai." };

  const limit = await rateLimit("complaint", user.email, 10, 86400);
  if (!limit.ok) return { values, message: `Terlalu banyak pengaduan hari ini. Coba lagi dalam ${limit.retryAfterMin} menit.` };

  const files: (Attachment & { contentType: string; size: number })[] = [];
  for (const a of attachments) {
    const meta = await head(a.pathname).catch(() => null);
    if (!meta || meta.size > MAX_FILE_MB * 1024 * 1024 || !ALLOWED_FILE_TYPES.includes(meta.contentType))
      return { values, errors: { [a.kind]: `File "${a.filename}" tidak ditemukan atau tidak valid. Unggah ulang.` }, message: "Lampiran tidak valid." };
    files.push({ ...a, filename: String(a.filename).slice(0, 200), contentType: meta.contentType, size: meta.size });
  }

  const created = await db.transaction(async (tx) => {
    const [c] = await tx
      .insert(complaints)
      .values({
        code: code(),
        email: user.email,
        reporterName: d.reporterName,
        unit: d.unit,
        phone: d.phone || null,
        theme: d.theme,
        themeOther: d.theme === "lainnya" ? d.themeOther || null : null,
        subject: d.subject,
        description: d.description,
        incidentDate: d.incidentDate || null,
        location: d.location || null,
        expectation: d.expectation || null,
        confidential: formData.get("confidential") === "on",
      })
      .returning();
    if (files.length)
      await tx.insert(complaintFiles).values(
        files.map((f) => ({ complaintId: c.id, kind: f.kind, pathname: f.pathname, filename: f.filename, contentType: f.contentType, size: f.size })),
      );
    await tx.insert(complaintEvents).values({ complaintId: c.id, action: "diterima", actor: c.confidential ? "Pelapor" : d.reporterName });
    return c;
  });

  await mailComplaintSubmitted(created, files.length);
  revalidatePath("/admin", "layout");
  redirect(`/pengaduan/${created.code}?baru=1`);
}

/** Admin updates the status and writes a response that the reporter sees (and receives by email). */
export async function respondComplaint(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const c = await getComplaintById(String(formData.get("id") ?? ""));
  if (!c) return { message: "Pengaduan tidak ditemukan." };
  const status = String(formData.get("status") ?? "") as ComplaintStatus;
  const response = String(formData.get("response") ?? "").trim().slice(0, 5000);
  if (!COMPLAINT_STATUSES.includes(status)) return { message: "Pilih status." };
  if ((status === "selesai" || status === "ditolak") && !response)
    return { message: "Tuliskan tanggapan/tindak lanjut untuk pelapor.", values: { status, response } };
  if (status === c.status && response === (c.response ?? "")) return { message: "Tidak ada perubahan." };

  const now = new Date();
  const [updated] = await db.transaction(async (tx) => {
    const u = await tx
      .update(complaints)
      .set({
        status,
        response: response || c.response,
        respondedBy: response ? admin.name : c.respondedBy,
        respondedAt: response ? now : c.respondedAt,
        updatedAt: now,
      })
      .where(eq(complaints.id, c.id))
      .returning();
    await tx.insert(complaintEvents).values({ complaintId: c.id, action: status, actor: admin.name, note: response || null });
    return u;
  });

  await mailComplaintUpdated(updated);
  revalidatePath("/", "layout");
  return { ok: true, message: `Tersimpan: status "${COMPLAINT_STATUS_LABEL[status]}". Pelapor dapat melihat tanggapan di aplikasi.` };
}
