"use server";

import { and, eq, gt, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { bookings, db, driverOffs, drivers, fieldReports, maintenances, resources, vehicleReturns } from "@/db";
import { requireAdmin, requireUser } from "@/lib/auth";
import { Conflict, insertBlock, lockDriver, lockResource } from "@/lib/blocks";
import { ACTIVE_STATUSES, FIELD_CATEGORIES, FIELD_STATUSES, MAINTENANCE_KINDS, type MaintenanceKind } from "@/lib/constants";
import { getResource, listOperatorEmails } from "@/lib/data";
import { getDriver, getFieldReport, listRunningTrips } from "@/lib/fleet";
import { mailFieldReport, mailFieldReportUpdated } from "@/lib/mail";
import { rateLimit } from "@/lib/security";
import { addDays, dayRange, formatRange, startOfWibDay, todayWib } from "@/lib/time";
import type { FormState } from "./booking";

const strings = (fd: FormData) =>
  Object.fromEntries([...fd.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$"))) as Record<string, string>;
const firstErrors = (e: z.ZodError) => {
  const errors: Record<string, string> = {};
  for (const i of e.issues) errors[String(i.path[0])] ??= i.message;
  return errors;
};
const CHECK = "Periksa kembali isian yang ditandai.";
const optional = (max: number) => z.string().trim().max(max, `Maks. ${max} karakter`).optional();
const isoDate = (msg: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, msg);
const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s-]{8,20}$/, "Isi nomor telepon yang bisa dihubungi");
const done = () => revalidatePath("/", "layout");

/* ---------- field reports ---------- */

const reportSchema = z.object({
  code: z.string().min(1, "Pilih perjalanan"),
  category: z.enum(FIELD_CATEGORIES.map((c) => c.value) as [string, ...string[]], { message: "Pilih jenis kendala" }),
  categoryOther: optional(100),
  location: z.string().trim().min(3, "Isi lokasi Anda saat ini").max(300),
  phone,
  description: z.string().trim().min(5, "Jelaskan kendalanya secara singkat").max(1000),
});

/** An employee reports a problem on a trip of their own that is running now. */
export async function submitFieldReport(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/kendala");
  const values = strings(formData);
  const parsed = reportSchema.safeParse(values);
  const errors = parsed.success ? {} : firstErrors(parsed.error);
  if (values.category === "lainnya" && !values.categoryOther?.trim()) errors.categoryOther = "Sebutkan jenis kendalanya";
  if (!parsed.success || Object.keys(errors).length) return { errors, values, message: CHECK };
  const d = parsed.data;
  const trip = (await listRunningTrips(user.email)).find((t) => t.booking.code === d.code);
  if (!trip) return { errors: { code: "Perjalanan ini tidak sedang berjalan" }, values, message: CHECK };
  const limit = await rateLimit("field-report", user.email, 10, 3600);
  if (!limit.ok) return { values, message: `Terlalu banyak laporan. Coba lagi dalam ${limit.retryAfterMin} menit, atau hubungi Subbagian Umum langsung.` };

  const [report] = await db
    .insert(fieldReports)
    .values({
      bookingId: trip.booking.id,
      resourceId: trip.resource.id,
      category: d.category,
      categoryOther: d.category === "lainnya" ? d.categoryOther : null,
      urgent: values.urgent === "on",
      location: d.location,
      phone: d.phone,
      description: d.description,
    })
    .returning();
  await mailFieldReport(trip.booking, trip.resource, report, await listOperatorEmails());
  done();
  redirect("/kendala?terkirim=1");
}

export async function respondFieldReport(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const values = strings(formData);
  const row = await getFieldReport(values.id ?? "");
  if (!row) return { message: "Laporan tidak ditemukan." };
  const status = values.status;
  if (!(FIELD_STATUSES as readonly string[]).includes(status) || status === "baru") return { message: "Pilih status penanganan.", values };
  const response = (values.response ?? "").trim().slice(0, 1000);
  if (!response) return { errors: { response: "Isi tanggapan untuk pegawai" }, message: CHECK, values };
  const [updated] = await db
    .update(fieldReports)
    .set({ status, response, respondedBy: admin.name, respondedAt: row.report.respondedAt ?? new Date(), updatedAt: new Date() })
    .where(eq(fieldReports.id, row.report.id))
    .returning();
  await mailFieldReportUpdated(row.booking, row.resource, updated);
  done();
  return { ok: true, message: "Tanggapan disimpan dan pegawai diberi tahu lewat email." };
}

/* ---------- drivers ---------- */

export async function saveDriver(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = strings(formData);
  const parsed = z
    .object({ name: z.string().trim().min(2, "Isi nama driver").max(80), phone: z.union([z.literal(""), phone]) })
    .safeParse(values);
  if (!parsed.success) return { errors: firstErrors(parsed.error), values, message: CHECK };
  const data = { name: parsed.data.name, phone: parsed.data.phone || null };
  const id = Number(values.id) || 0;
  if (id) await db.update(drivers).set({ ...data, active: values.active === "on" }).where(eq(drivers.id, id));
  else await db.insert(drivers).values(data);
  done();
  return { ok: true, message: id ? "Perubahan disimpan." : `${data.name} ditambahkan.` };
}

export async function addDriverOff(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const values = strings(formData);
  const driver = await getDriver(Number(values.driverId));
  const range = dayRange(values.startDate ?? "", values.endDate ?? "");
  const reason = (values.reason ?? "").trim().slice(0, 200);
  if (!driver) return { errors: { driverId: "Pilih driver" }, values, message: CHECK };
  if (!range || range.endAt <= range.startAt) return { errors: { endDate: "Rentang tanggal tidak valid" }, values, message: CHECK };
  if (!reason) return { errors: { reason: "Isi alasan" }, values, message: CHECK };
  const clash = await db.transaction(async (tx) => {
    await lockDriver(tx, driver.id);
    const [trip] = await tx
      .select()
      .from(bookings)
      .where(and(eq(bookings.driverId, driver.id), inArray(bookings.status, ACTIVE_STATUSES), gt(bookings.endAt, range.startAt)))
      .orderBy(bookings.startAt);
    if (trip && trip.startAt < range.endAt) return trip;
    await tx.insert(driverOffs).values({ driverId: driver.id, startDate: values.startDate, endDate: values.endDate, reason });
  });
  if (clash) return { values, message: `${driver.name} sudah ditugaskan pada ${clash.code} (${formatRange(clash.startAt, clash.endAt)}). Ganti drivernya terlebih dahulu.` };
  done();
  return { ok: true, message: `${driver.name} ditandai tidak tersedia ${formatRange(range.startAt, range.endAt)}.` };
}

export async function removeDriverOff(formData: FormData) {
  await requireAdmin();
  await db.delete(driverOffs).where(eq(driverOffs.id, Number(formData.get("id")) || 0));
  done();
}

/* ---------- maintenance ---------- */

const rupiah = z
  .string()
  .optional()
  .transform((v) => (v ?? "").replace(/[^\d]/g, ""))
  .refine((v) => Number(v || 0) <= 2_000_000_000, "Biaya terlalu besar")
  .transform((v) => (v ? Number(v) : null));

const maintenanceSchema = z.object({
  resourceId: z.coerce.number().int().positive("Pilih kendaraan"),
  kind: z.enum(Object.keys(MAINTENANCE_KINDS) as [MaintenanceKind, ...MaintenanceKind[]], { message: "Pilih jenis" }),
  title: z.string().trim().min(3, "Isi uraian pekerjaan").max(200),
  startDate: isoDate("Pilih tanggal mulai"),
  endDate: isoDate("Pilih tanggal selesai"),
  workshop: optional(120),
  notes: optional(500),
});

/** Plans maintenance; optionally marks the vehicle unavailable on those dates in the same transaction. */
export async function createMaintenance(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const values = strings(formData);
  const parsed = maintenanceSchema.safeParse(values);
  if (!parsed.success) return { errors: firstErrors(parsed.error), values, message: CHECK };
  const d = parsed.data;
  const range = dayRange(d.startDate, d.endDate);
  if (!range || range.endAt <= range.startAt) return { errors: { endDate: "Tanggal selesai tidak boleh sebelum tanggal mulai" }, values, message: CHECK };
  const resource = await getResource(d.resourceId);
  if (!resource) return { errors: { resourceId: "Pilih kendaraan" }, values, message: CHECK };

  // Only link a source that belongs to this vehicle.
  const report = values.reportId ? await getFieldReport(values.reportId) : null;
  const [ret] = Number(values.returnId)
    ? await db
        .select({ id: vehicleReturns.id, resourceId: bookings.resourceId })
        .from(vehicleReturns)
        .innerJoin(bookings, eq(bookings.id, vehicleReturns.bookingId))
        .where(eq(vehicleReturns.id, Number(values.returnId)))
    : [];
  try {
    await db.transaction(async (tx) => {
      const block =
        values.block === "on"
          ? await insertBlock(tx, { resource, reason: d.title, notes: d.workshop || null, startAt: range.startAt, endAt: range.endAt, actor: admin.name })
          : null;
      await tx.insert(maintenances).values({
        ...d,
        workshop: d.workshop || null,
        notes: d.notes || null,
        reportId: report?.resource.id === resource.id ? report.report.id : null,
        returnId: ret?.resourceId === resource.id ? ret.id : null,
        blockId: block?.id ?? null,
        createdBy: admin.name,
      });
    });
  } catch (e) {
    if (e instanceof Conflict) return { message: e.message, values };
    throw e;
  }
  done();
  return { ok: true, message: `Pemeliharaan ${resource.name} dijadwalkan.` };
}

/** Finishes (with cost and next service date) or cancels a planned maintenance, and frees the vehicle. */
export async function closeMaintenance(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const values = strings(formData);
  const [m] = await db.select().from(maintenances).where(eq(maintenances.id, Number(values.id) || 0));
  if (!m || m.status !== "terjadwal") return { message: "Pemeliharaan ini sudah ditutup." };
  const cancel = values.outcome === "batal";
  const today = todayWib();
  const cost = rupiah.safeParse(values.cost);
  const completedOn = isoDate("").safeParse(values.completedOn).data;
  const nextDue = isoDate("").safeParse(values.nextDue).data;
  if (!cancel) {
    const errors: Record<string, string> = {};
    if (!cost.success) errors.cost = cost.error.issues[0].message;
    if (!completedOn || completedOn > today) errors.completedOn = "Isi tanggal selesai, paling lambat hari ini";
    if (nextDue && nextDue <= today) errors.nextDue = "Tanggal berikutnya harus setelah hari ini";
    if (Object.keys(errors).length) return { errors, values, message: CHECK };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(maintenances)
      .set(
        cancel
          ? { status: "batal" }
          : { status: "selesai", completedOn, cost: cost.data ?? null, workshop: values.workshop?.trim().slice(0, 120) || m.workshop, notes: values.notes?.trim().slice(0, 500) || m.notes },
      )
      .where(eq(maintenances.id, m.id));
    if (!cancel && nextDue && (m.kind === "servis" || m.kind === "pajak"))
      await tx.update(resources).set(m.kind === "servis" ? { serviceDue: nextDue } : { taxDue: nextDue }).where(eq(resources.id, m.resourceId));
    if (!cancel && m.reportId)
      await tx
        .update(fieldReports)
        .set({ status: "selesai", response: `Perbaikan selesai: ${m.title}`, respondedBy: admin.name, updatedAt: new Date() })
        .where(and(eq(fieldReports.id, m.reportId), ne(fieldReports.status, "selesai")));
    if (m.blockId) await releaseBlock(tx, m.resourceId, m.blockId, cancel ? today : addDays(completedOn!, 1));
  });
  done();
  return { ok: true, message: cancel ? "Pemeliharaan dibatalkan." : "Pemeliharaan selesai dicatat." };
}

/** The vehicle is free again from `freeFrom`: shorten its block, or drop it when nothing is left. */
async function releaseBlock(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], resourceId: number, blockId: string, freeFrom: string) {
  await lockResource(tx, resourceId);
  const [b] = await tx.select().from(bookings).where(and(eq(bookings.id, blockId), eq(bookings.isBlock, true)));
  if (!b || !ACTIVE_STATUSES.includes(b.status)) return;
  const end = startOfWibDay(freeFrom);
  if (end >= b.endAt) return;
  await tx
    .update(bookings)
    .set(end <= b.startAt ? { status: "dibatalkan", updatedAt: new Date() } : { endAt: end, updatedAt: new Date() })
    .where(eq(bookings.id, b.id));
}
