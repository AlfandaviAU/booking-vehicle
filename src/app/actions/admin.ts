"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, bookings } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { findConflicts, getBookingById, getResource } from "@/lib/data";
import { Conflict, insertBlock, lockDriver, lockResource } from "@/lib/blocks";
import { busyDriverIds, getDriver, listDrivers } from "@/lib/fleet";
import { mailStatusChanged } from "@/lib/mail";
import { logEvent } from "@/lib/security";
import { dayRange, formatRange } from "@/lib/time";
import { ACTIVE_STATUSES, STATUS_LABEL } from "@/lib/constants";
import type { FormState } from "./booking";

type Decision = "disetujui" | "dialihkan" | "ditolak" | "dibatalkan";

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

  // Driver: chosen on approval when the employee asked for one ("0" = decide later).
  let driverId = booking.driverId;
  const approving = decision === "disetujui" || decision === "dialihkan";
  if (approving && booking.needDriver) {
    const raw = String(formData.get("driverId") ?? "");
    if (!raw && (await listDrivers()).length) return { message: "Pilih driver, atau “Tentukan nanti”." };
    driverId = Number(raw) || null;
    if (driverId && !(await getDriver(driverId))?.active) return { message: "Driver tidak ditemukan atau nonaktif." };
  }

  let updated;
  try {
    updated = await db.transaction(async (tx) => {
      if (approving) {
        await lockResource(tx, resourceId);
        const conflicts = await findConflicts(resourceId, startAt, endAt, booking.id, tx);
        if (conflicts.length) {
          const c = conflicts[0];
          throw new Conflict(
            `Bentrok dengan ${c.code} (${c.employeeName}) pada ${formatRange(c.startAt, c.endAt)}. Alihkan ke pilihan lain atau tolak.`,
          );
        }
        if (driverId) {
          await lockDriver(tx, driverId);
          if ((await busyDriverIds(startAt, endAt, booking.id, tx)).has(driverId))
            throw new Conflict("Driver tersebut sudah bertugas atau tidak tersedia pada tanggal ini. Pilih driver lain.");
        }
      }
      const [u] = await tx
        .update(bookings)
        .set({ status: decision, resourceId, driverId, startAt, endAt, adminNote: note, decidedAt: new Date(), updatedAt: new Date() })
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
    await mailStatusChanged(updated, finalResource, {
      previous: decision === "dialihkan" ? current : undefined,
      driver: await getDriver(updated.driverId),
      wasApproved: booking.status === "disetujui" || booking.status === "dialihkan",
    });

  revalidatePath("/", "layout");
  return {
    message: `Berhasil: status menjadi "${STATUS_LABEL[decision]}". Pemohon diberi tahu lewat email.`,
  };
}

/** Assign or change the driver of a trip that is already approved. */
export async function assignDriver(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const row = await getBookingById(String(formData.get("id") ?? ""));
  if (!row || row.booking.isBlock || !ACTIVE_STATUSES.includes(row.booking.status)) return { message: "Perjalanan tidak ditemukan atau belum disetujui." };
  const { booking, resource } = row;
  const driverId = Number(formData.get("driverId")) || null;
  const driver = await getDriver(driverId);
  if (driverId && !driver?.active) return { message: "Driver tidak ditemukan atau nonaktif." };
  if (driverId === booking.driverId) return { message: "Driver tidak berubah." };
  try {
    const updated = await db.transaction(async (tx) => {
      if (driverId) {
        await lockDriver(tx, driverId);
        if ((await busyDriverIds(booking.startAt, booking.endAt, booking.id, tx)).has(driverId))
          throw new Conflict(`${driver!.name} sudah bertugas atau tidak tersedia pada tanggal ini.`);
      }
      const [u] = await tx.update(bookings).set({ driverId, updatedAt: new Date() }).where(eq(bookings.id, booking.id)).returning();
      await logEvent(booking.id, "driver", admin.name, driver ? `Driver: ${driver.name}` : "Driver dikosongkan", tx);
      return u;
    });
    await mailStatusChanged(updated, resource, { driver, driverChanged: true });
  } catch (e) {
    if (e instanceof Conflict) return { message: e.message };
    throw e;
  }
  revalidatePath("/", "layout");
  return { ok: true, message: driver ? `${driver.name} ditugaskan. Pemohon diberi tahu lewat email.` : "Driver dikosongkan." };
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

  try {
    await db.transaction((tx) => insertBlock(tx, { resource, reason, notes, startAt, endAt, actor: admin.name }));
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
