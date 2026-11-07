"use server";

import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, bookings, resources } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { findConflicts, getBookingById, getResource } from "@/lib/data";
import { mailStatusChanged } from "@/lib/mail";
import { logEvent } from "@/lib/security";
import { dayRange, formatRange } from "@/lib/time";
import { STATUS_LABEL } from "@/lib/constants";
import type { FormState } from "./booking";

type Decision = "disetujui" | "dialihkan" | "ditolak" | "dibatalkan";

/** Serialize all writes that touch one resource, so two approvals can't double-book it. */
const lockResource = (tx: Pick<typeof db, "execute">, resourceId: number) =>
  tx.execute(sql`select pg_advisory_xact_lock(${resourceId})`);

class Conflict extends Error {}

export async function decideBooking(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "") as Decision;
  const note = String(formData.get("note") ?? "").trim().slice(0, 500) || null;

  const row = await getBookingById(id);
  if (!row) return { message: "Pengajuan tidak ditemukan." };
  const { booking, resource: current } = row;

  if (!["disetujui", "dialihkan", "ditolak", "dibatalkan"].includes(decision))
    return { message: "Aksi tidak dikenal." };
  if ((decision === "ditolak" || decision === "dibatalkan") && !note && !booking.isBlock)
    return { message: "Isi alasan penolakan/pembatalan agar pemohon mengetahuinya." };
  if ((decision === "disetujui" || decision === "ditolak") && booking.status !== "menunggu")
    return { message: "Pengajuan ini sudah diproses sebelumnya." };
  if (decision === "dibatalkan" && booking.status === "dibatalkan")
    return { message: "Pengajuan sudah dibatalkan." };

  let resourceId = booking.resourceId;
  let startAt = booking.startAt;
  let endAt = booking.endAt;

  if (decision === "dialihkan") {
    resourceId = Number(formData.get("resourceId"));
    const range = dayRange(String(formData.get("startDate") ?? ""), String(formData.get("endDate") ?? ""));
    if (!range || range.endAt <= range.startAt) return { message: "Tanggal pengalihan tidak valid." };
    startAt = range.startAt;
    endAt = range.endAt;
    const target = await getResource(resourceId);
    if (!target || target.type !== booking.type) return { message: "Pilih kendaraan tujuan pengalihan." };
    if (target.id === booking.resourceId && +startAt === +booking.startAt && +endAt === +booking.endAt)
      return { message: "Tidak ada perubahan. Gunakan tombol Setujui." };
  }

  let updated;
  try {
    updated = await db.transaction(async (tx) => {
      if (decision === "disetujui" || decision === "dialihkan") {
        await lockResource(tx, resourceId);
        const conflicts = await findConflicts(resourceId, startAt, endAt, booking.id, tx);
        if (conflicts.length) {
          const c = conflicts[0];
          throw new Conflict(
            `Bentrok dengan ${c.code} (${c.employeeName}) pada ${formatRange(c.startAt, c.endAt)}. Alihkan ke pilihan lain atau tolak.`,
          );
        }
      }
      const [u] = await tx
        .update(bookings)
        .set({ status: decision, resourceId, startAt, endAt, adminNote: note, decidedAt: new Date(), updatedAt: new Date() })
        .where(eq(bookings.id, booking.id))
        .returning();
      const detail =
        decision === "dialihkan"
          ? [`Ke: ${(await getResource(resourceId))?.name}, ${formatRange(startAt, endAt)}`, note].filter(Boolean).join(" · ")
          : note;
      await logEvent(booking.id, decision, admin.name, detail, tx);
      return u;
    });
  } catch (e) {
    if (e instanceof Conflict) return { message: e.message };
    throw e;
  }

  const finalResource = resourceId === current.id ? current : (await getResource(resourceId))!;
  if (!updated.isBlock)
    await mailStatusChanged(updated, finalResource, decision === "dialihkan" ? current : undefined);

  revalidatePath("/", "layout");
  return {
    message: `Berhasil: status menjadi "${STATUS_LABEL[decision]}". Pemohon dapat melihatnya di Pengajuan Saya.`,
  };
}

export async function saveResource(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(formData.get("id") || 0);
  const type = String(formData.get("type"));
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const detail = String(formData.get("detail") ?? "").trim().slice(0, 80) || null;
  const capRaw = String(formData.get("capacity") ?? "").trim();
  const capacity = capRaw ? Number(capRaw) : null;
  const color = String(formData.get("color") ?? "#2563eb");
  const active = formData.get("active") === "on";

  if (type !== "kendaraan") return { message: "Jenis tidak valid." };
  if (!name) return { message: "Nama wajib diisi." };
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000))
    return { message: "Kapasitas harus angka bulat positif." };
  if (!/^#[0-9a-f]{6}$/i.test(color)) return { message: "Warna tidak valid." };

  if (id) {
    await db.update(resources).set({ name, detail, capacity, color, active }).where(eq(resources.id, id));
  } else {
    await db.insert(resources).values({ type, name, detail, capacity, color, active: true });
  }
  revalidatePath("/", "layout");
  return { message: id ? "Perubahan disimpan." : "Berhasil ditambahkan." };
}

/**
 * Block a vehicle/room for a period (servis, perbaikan, dipakai pimpinan, renovasi).
 * Blocks show on every calendar as "Tidak tersedia" and prevent overlapping approvals.
 */
export async function createBlock(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const resourceId = Number(formData.get("resourceId"));
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 200);
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 500) || null;
  const range = dayRange(String(formData.get("startDate") ?? ""), String(formData.get("endDate") ?? ""));
  const values = Object.fromEntries(
    [...formData.entries()].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;

  const resource = await getResource(resourceId);
  if (!resource) return { message: "Pilih kendaraan.", values };
  if (!reason) return { message: "Isi alasan (misal: Servis berkala).", values };
  if (!range || range.endAt <= range.startAt) return { message: "Rentang tanggal tidak valid.", values };
  const { startAt, endAt } = range;

  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rnd = Array.from(randomBytes(4), (b) => alphabet[b % alphabet.length]).join("");
  try {
    await db.transaction(async (tx) => {
      await lockResource(tx, resourceId);
      const conflicts = await findConflicts(resourceId, startAt, endAt, undefined, tx);
      if (conflicts.length) {
        const c = conflicts[0];
        throw new Conflict(
          `Sudah ada jadwal disetujui ${c.code} (${c.employeeName}) pada ${formatRange(c.startAt, c.endAt)}. Batalkan/alihkan jadwal tersebut terlebih dahulu.`,
        );
      }
      const [row] = await tx
        .insert(bookings)
        .values({
          code: `BLK-${startAt.toISOString().slice(2, 7).replace("-", "")}-${rnd}`,
          type: resource.type,
          resourceId,
          requestedResourceId: resourceId,
          email: "-",
          employeeName: "Subbagian Umum",
          unit: "Subbagian Umum",
          activity: reason,
          participants: 0,
          notes,
          startAt,
          endAt,
          status: "disetujui",
          isBlock: true,
          decidedAt: new Date(),
        })
        .returning();
      await logEvent(row.id, "diblokir", admin.name, reason, tx);
    });
  } catch (e) {
    if (e instanceof Conflict) return { message: e.message, values };
    throw e;
  }
  revalidatePath("/", "layout");
  return { message: `${resource.name} ditandai tidak tersedia ${formatRange(startAt, endAt)}.` };
}

export async function removeBlock(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const row = await getBookingById(id);
  if (row?.booking.isBlock) {
    await db.update(bookings).set({ status: "dibatalkan", updatedAt: new Date() }).where(eq(bookings.id, id));
    await logEvent(id, "dibatalkan", admin.name, "Blokir dihapus");
    revalidatePath("/", "layout");
  }
}
