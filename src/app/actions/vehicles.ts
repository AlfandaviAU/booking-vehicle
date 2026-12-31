"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { bookings, db, fieldReports, maintenances, resourcePhotos, resources } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { FUELS, RESOURCE_COLORS, TRANSMISSIONS, VEHICLE_KINDS } from "@/lib/constants";
import { MAX_PHOTO_BYTES, sniffImage } from "@/lib/vehicle-photo";
import { todayWib } from "@/lib/time";
import type { FormState } from "./booking";

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const text = (max: number) => z.preprocess(blank, z.string().trim().max(max, `Maks. ${max} karakter`).nullish().transform((v) => v ?? null));
const whole = (min: number, max: number, message: string) => z.preprocess((v) => (typeof v === "string" ? blank(v.replace(/[.\s]/g, "")) : v), z.coerce.number({ message }).int(message).min(min, message).max(max, message).nullable());
const oneOf = (map: Record<string, string>) => z.preprocess(blank, z.string().refine((v) => v in map, "Pilih salah satu").nullish().transform((v) => v ?? null));
const day = z.preprocess(blank, z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid").nullish().transform((v) => v ?? null));

/** "dk1234ab" -> "DK 1234 AB" */
const plate = z
  .string()
  .transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/))
  .refine((m) => m !== null, "Tulis seperti DK 1234 AB")
  .transform((m) => m!.slice(1).filter(Boolean).join(" "));

const schema = z.object({
  name: z.string().trim().min(2, "Isi merek dan tipe").max(80, "Maks. 80 karakter"),
  detail: plate,
  kind: z.string().refine((v) => v in VEHICLE_KINDS, "Pilih jenis"),
  capacity: whole(1, 100, "Isi 1 sampai 100"),
  year: whole(1970, 2100, "Tahun tidak valid"),
  paint: text(40),
  transmission: oneOf(TRANSMISSIONS),
  fuel: oneOf(FUELS),
  odometer: whole(0, 5_000_000, "Isi dengan angka"),
  odometerDate: day,
  assetNo: text(60),
  serviceDue: day,
  taxDue: day,
  color: z.string().refine((v) => RESOURCE_COLORS.includes(v), "Pilih warna"),
  notes: text(500),
});

export async function saveVehicle(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(formData.get("id")) || 0;
  const values = Object.fromEntries([...formData.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$"))) as Record<string, string>;
  const parsed = schema.safeParse(values);
  const errors: Record<string, string> = {};
  if (!parsed.success) for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
  if (parsed.data?.year && parsed.data.year > Number(todayWib().slice(0, 4)) + 1) errors.year = "Tahun tidak valid";
  if (parsed.data) {
    // A reading always has a date; without a reading there is nothing to date.
    parsed.data.odometerDate = parsed.data.odometer === null ? null : (parsed.data.odometerDate ?? todayWib());
    if (parsed.data.odometerDate && parsed.data.odometerDate > todayWib()) errors.odometerDate = "Tanggal tidak boleh setelah hari ini";
  }

  if (parsed.data) {
    const same = sql`upper(regexp_replace(${resources.detail}, '[^A-Za-z0-9]', '', 'g')) = ${parsed.data.detail.replaceAll(" ", "")}`;
    const [taken] = await db.select({ name: resources.name }).from(resources).where(and(eq(resources.type, "kendaraan"), ne(resources.id, id), same));
    if (taken) errors.detail = `Nomor polisi ini sudah dipakai ${taken.name}`;
  }

  const file = formData.get("photo");
  let photo: { mime: string; data: Buffer } | null = null;
  if (file instanceof File && file.size > 0) {
    const data = file.size <= MAX_PHOTO_BYTES ? Buffer.from(await file.arrayBuffer()) : null;
    const mime = data && sniffImage(data);
    if (data && mime) photo = { mime, data };
    else errors.photo = "Foto tidak bisa dipakai. Pilih foto JPG, PNG, atau WebP lain.";
  }
  if (!parsed.data || Object.keys(errors).length) return { errors, values, message: "Periksa kembali isian yang ditandai." };

  const drop = values.removePhoto === "1" && !photo;
  const row = { ...parsed.data, ...(photo ? { photoAt: new Date() } : drop ? { photoAt: null } : {}) };
  const savedId = await db.transaction(async (tx) => {
    const [saved] = id
      ? await tx.update(resources).set({ ...row, active: values.active === "on" }).where(and(eq(resources.id, id), eq(resources.type, "kendaraan"))).returning({ id: resources.id })
      : await tx.insert(resources).values({ ...row, type: "kendaraan" }).returning({ id: resources.id });
    if (!saved) return null;
    if (photo) await tx.insert(resourcePhotos).values({ resourceId: saved.id, ...photo }).onConflictDoUpdate({ target: resourcePhotos.resourceId, set: photo });
    if (drop) await tx.delete(resourcePhotos).where(eq(resourcePhotos.resourceId, saved.id));
    return saved.id;
  });
  if (!savedId) return { values, message: "Kendaraan tidak ditemukan." };
  revalidatePath("/", "layout");
  redirect(`/admin/sumber-daya?tersimpan=${savedId}`);
}

/**
 * Deletes a vehicle with its whole history: bookings (and their returns, reports and events), field reports,
 * maintenance and photo. Bookings that were moved to another vehicle belong to that one and stay.
 */
export async function deleteVehicle(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id < 1) return { message: "Kendaraan tidak valid." };
  const deleted = await db.transaction(async (tx) => {
    // Row lock: a booking made at the same moment waits, then fails because the vehicle is gone.
    const [vehicle] = await tx.select({ id: resources.id }).from(resources).where(and(eq(resources.id, id), eq(resources.type, "kendaraan"))).for("update");
    if (!vehicle) return false;
    await tx.delete(maintenances).where(eq(maintenances.resourceId, id));
    await tx.delete(fieldReports).where(eq(fieldReports.resourceId, id));
    await tx.delete(bookings).where(eq(bookings.resourceId, id));
    await tx.update(bookings).set({ requestedResourceId: sql`${bookings.resourceId}` }).where(eq(bookings.requestedResourceId, id));
    await tx.delete(resources).where(eq(resources.id, id));
    return true;
  });
  if (!deleted) return { message: "Kendaraan tidak ditemukan." };
  revalidatePath("/", "layout");
  redirect("/admin/sumber-daya?terhapus=1");
}
