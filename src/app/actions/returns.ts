"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, vehicleReturns } from "@/db";
import { getAdmin, requireAdmin, requireOperator, requireUser } from "@/lib/auth";
import { CLEANLINESS_OPTIONS, ISSUE_OPTIONS } from "@/lib/constants";
import { getBookingByCode, getBookingById, getReturn, listOperatorEmails } from "@/lib/data";
import { mailReturnConfirmed, mailReturned } from "@/lib/mail";
import { canReturn } from "@/lib/returns";
import { logEvent } from "@/lib/security";
import { dateToWib, todayWib } from "@/lib/time";
import type { FormState } from "./booking";

const schema = z.object({
  returnedBy: z.string().trim().min(2, "Isi nama yang mengembalikan").max(120),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal pengembalian"),
  cleanliness: z.enum(CLEANLINESS_OPTIONS.map((o) => o.value) as [string, ...string[]], {
    message: "Pilih kondisi kebersihan",
  }),
  needsRepair: z.enum(["ya", "tidak"], { message: "Pilih salah satu" }),
  rating: z.coerce.number().int().min(1).max(5).optional().catch(undefined),
  issueNotes: z.string().trim().max(1000, "Maks. 1000 karakter").optional(),
});

const ISSUE_VALUES = new Set<string>(ISSUE_OPTIONS.map((o) => o.value));

type Row = NonNullable<Awaited<ReturnType<typeof getBookingById>>>;

async function record(row: Row, formData: FormData, recordedBy: string, byAdmin = false): Promise<FormState> {
  const raw = Object.fromEntries(
    [...formData.entries()].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;
  const issues = formData.getAll("issues").map(String).filter((v) => ISSUE_VALUES.has(v));
  const values = { ...raw, issues: issues.join(",") };

  if (!canReturn(row.booking)) return { message: "Peminjaman ini belum bisa dikembalikan." };

  const parsed = schema.safeParse(raw);
  const errors: Record<string, string> = {};
  if (!parsed.success) for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
  const d = parsed.data;
  const start = dateToWib(row.booking.startAt).date;
  if (d && (d.returnDate < start || d.returnDate > todayWib()))
    errors.returnDate = "Tanggal pengembalian harus antara tanggal mulai peminjaman dan hari ini";
  if (issues.includes("lainnya") && !d?.issueNotes) errors.issueNotes = "Jelaskan kendala lainnya";
  if (Object.keys(errors).length || !d) return { errors, values, message: "Periksa kembali isian yang ditandai." };

  const saved = await db.transaction(async (tx) => {
    const [r] = await tx
      .insert(vehicleReturns)
      .values({
        bookingId: row.booking.id,
        returnedBy: d.returnedBy,
        returnDate: d.returnDate,
        cleanliness: d.cleanliness,
        needsRepair: d.needsRepair === "ya",
        issues,
        rating: d.rating ?? null,
        issueNotes: d.issueNotes || null,
        recordedBy,
        // An admin who records the return has the vehicle back already.
        confirmedAt: byAdmin ? new Date() : null,
      })
      .onConflictDoNothing({ target: vehicleReturns.bookingId })
      .returning();
    if (r) await logEvent(row.booking.id, "dikembalikan", recordedBy, `Dikembalikan oleh ${d.returnedBy}`, tx);
    return r;
  });
  if (!saved) return { message: "Pengembalian untuk peminjaman ini sudah tercatat." };

  // Nobody approves their own return, so the borrower is not asked to.
  const operators = byAdmin ? [] : (await listOperatorEmails()).filter((o) => o !== row.booking.email);
  await mailReturned(row.booking, row.resource, saved, operators);
  revalidatePath("/", "layout");
  return { ok: true, message: byAdmin ? "Pengembalian kendaraan berhasil dicatat." : "Pengembalian terkirim. Admin atau operator akan memeriksa dan menyetujuinya." };
}

/** Borrower reports the return of their own booking. */
export async function submitOwnReturn(_prev: FormState, formData: FormData): Promise<FormState> {
  const code = String(formData.get("code") ?? "").slice(0, 20);
  const user = await requireUser(`/pengajuan/${code}`);
  const row = await getBookingByCode(code);
  if (!row || row.booking.email !== user.email) return { message: "Peminjaman tidak ditemukan." };
  return record(row, formData, `${row.booking.employeeName} (pemohon)`);
}

/** Admin records the return (e.g. when the borrower hands back the key at the office). */
export async function adminRecordReturn(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const row = await getBookingById(String(formData.get("id") ?? ""));
  if (!row) return { message: "Peminjaman tidak ditemukan." };
  if (await getReturn(row.booking.id)) return { message: "Pengembalian untuk peminjaman ini sudah tercatat." };
  return record(row, formData, admin.name, true);
}

/** An admin or operator approves a return reported by the borrower, who may then request a vehicle again. */
export async function confirmReturn(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await getAdmin();
  const operator = admin ? null : await requireOperator("/pengembalian");
  const row = await getBookingById(String(formData.get("id") ?? ""));
  if (!row) return { message: "Peminjaman tidak ditemukan." };
  if (operator?.email === row.booking.email)
    return { message: "Pengembalian Anda sendiri harus disetujui admin atau operator lain." };
  const actor = admin?.name ?? `${operator!.name} (operator)`;
  const saved = await db.transaction(async (tx) => {
    const [r] = await tx
      .update(vehicleReturns)
      .set({ confirmedAt: new Date() })
      .where(and(eq(vehicleReturns.bookingId, row.booking.id), isNull(vehicleReturns.confirmedAt)))
      .returning();
    if (r) await logEvent(row.booking.id, "pengembalian_disetujui", actor, null, tx);
    return r;
  });
  if (!saved) return { message: "Pengembalian ini sudah disetujui atau belum dicatat." };
  await mailReturnConfirmed(row.booking, row.resource);
  revalidatePath("/", "layout");
  return { ok: true, message: "Pengembalian disetujui. Pegawai dapat meminjam lagi." };
}
