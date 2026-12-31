"use server";

import { randomBytes } from "node:crypto";
import { and, eq, gt, inArray, lt } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, bookings, resources } from "@/db";
import { getUser, requireUser } from "@/lib/auth";
import { ACTIVE_STATUSES } from "@/lib/constants";
import { findConflicts, getBookingByCode, getResource } from "@/lib/data";
import { busyDriverIds, getDriver, listOpenTrips } from "@/lib/fleet";
import { mailStatusChanged, mailSubmitted } from "@/lib/mail";
import { logEvent, rateLimit } from "@/lib/security";
import { addDays, dayRange, formatDateRange, formatRange, todayWib } from "@/lib/time";

export type FormState = {
  /** true when the action succeeded (lets forms pick the alert tone). */
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};

/** Booking limits */
const MAX_DAYS = 14;
const MAX_AHEAD_DAYS = 180;

const text = (label: string, max = 200) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi`)
    .max(max, `${label} terlalu panjang (maks. ${max} karakter)`);

const vehicleSchema = z.object({
  employeeName: text("Nama pegawai", 120),
  unit: text("Unit", 120),
  activity: text("Nomor dasar penugasan", 120),
  destination: text("Tujuan", 200),
  participants: z.coerce
    .number({ message: "Isi dengan angka" })
    .int("Isi dengan angka bulat")
    .min(1, "Minimal 1")
    .max(50, "Terlalu banyak"),
  resourceId: z.coerce.number({ message: "Pilih salah satu" }).int().positive("Pilih kendaraan"),
  needDriver: z.enum(["ya", "tidak"], { message: "Pilih salah satu" }),
  driverId: z.coerce.number().int().positive().optional().catch(undefined),
  startDate: z.string().min(1, "Tanggal wajib diisi"),
  endDate: z.string().min(1, "Tanggal wajib diisi"),
  notes: z.string().trim().max(500, "Maks. 500 karakter").optional(),
});

function makeCode(prefix: string, start: Date) {
  const ym = start.toISOString().slice(2, 7).replace("-", "");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rnd = Array.from(randomBytes(4), (b) => alphabet[b % alphabet.length]).join("");
  return `${prefix}-${ym}-${rnd}`;
}

/** Shared date validation for the form and the live availability check (dates are WIB, inclusive). */
function validateDates(startDate: string, endDate: string) {
  const errors: Record<string, string> = {};
  const range = dayRange(startDate, endDate);
  if (!range) {
    if (!dayRange(startDate, startDate)) errors.startDate = "Pilih tanggal mulai";
    else errors.endDate = "Pilih tanggal selesai";
    return { errors, range: null };
  }
  const today = todayWib();
  if (endDate < startDate) errors.endDate = "Tanggal selesai tidak boleh sebelum tanggal mulai";
  else if (endDate > addDays(startDate, MAX_DAYS - 1)) errors.endDate = `Maksimal ${MAX_DAYS} hari per pengajuan`;
  if (startDate < today) errors.startDate = "Tanggal mulai sudah lewat";
  else if (startDate > addDays(today, MAX_AHEAD_DAYS)) errors.startDate = `Maksimal ${MAX_AHEAD_DAYS} hari ke depan`;
  return { errors, range: Object.keys(errors).length ? null : range };
}

export async function submitVehicle(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(
    [...formData.entries()].filter(([k, v]) => typeof v === "string" && k !== "website"),
  ) as Record<string, string>;

  const user = await requireUser("/kendaraan/ajukan");

  const parsed = vehicleSchema.safeParse(raw);
  const errors: Record<string, string> = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { errors, values: raw, message: "Periksa kembali isian yang ditandai." };
  }
  const data = parsed.data;

  const { errors: dateErrors, range } = validateDates(data.startDate, data.endDate);
  Object.assign(errors, dateErrors);

  const resource = await getResource(data.resourceId);
  if (!resource || resource.type !== "kendaraan" || !resource.active) errors.resourceId = "Kendaraan tidak tersedia";
  else if (resource.capacity && data.participants > resource.capacity)
    errors.participants = `Melebihi kapasitas ${resource.name} (${resource.capacity} kursi)`;

  if (Object.keys(errors).length || !range || !resource)
    return { errors, values: raw, message: "Periksa kembali isian yang ditandai." };

  // One vehicle at a time: the last one must be back, with its return approved by an admin.
  const [open] = await listOpenTrips(user.email);
  if (open)
    return {
      values: raw,
      message: open.returnId
        ? `Pengembalian ${open.resource.name} (${open.booking.code}) masih menunggu persetujuan admin atau operator. Setelah disetujui, Anda dapat meminjam lagi.`
        : `Anda belum mengembalikan ${open.resource.name} (${open.booking.code}). Kembalikan dulu, lalu tunggu persetujuan admin atau operator.`,
    };

  // Per-account budget against accidental double submits / abuse.
  const limit = await rateLimit("submit", user.email, 15, 3600);
  if (!limit.ok)
    return {
      values: raw,
      message: `Terlalu banyak pengajuan dalam 1 jam. Coba lagi dalam ${limit.retryAfterMin} menit.`,
    };

  const conflicts = await findConflicts(resource.id, range.startAt, range.endAt);
  if (conflicts.length) {
    const c = conflicts[0];
    return {
      values: raw,
      errors: { resourceId: "Bentrok dengan jadwal yang sudah disetujui" },
      message: `${resource.name} sudah dipakai pada ${formatRange(c.startAt, c.endAt)}. Silakan pilih tanggal atau kendaraan lain.`,
    };
  }

  const driverId = data.needDriver === "ya" ? data.driverId : undefined;
  if (driverId) {
    const driver = await getDriver(driverId);
    if (!driver?.active) return { values: raw, errors: { driverId: "Driver tidak tersedia" }, message: "Pilih driver lain." };
    if ((await busyDriverIds(range.startAt, range.endAt)).has(driverId))
      return {
        values: raw,
        errors: { driverId: "Driver bertugas atau tidak tersedia pada tanggal ini" },
        message: `${driver.name} tidak tersedia pada tanggal tersebut. Pilih driver lain atau “Siapa saja”.`,
      };
  }

  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(bookings)
      .values({
        code: makeCode("KND", range.startAt),
        type: "kendaraan",
        resourceId: resource.id,
        requestedResourceId: resource.id,
        email: user.email,
        employeeName: data.employeeName,
        unit: data.unit,
        activity: data.activity,
        destination: data.destination,
        needDriver: data.needDriver === "ya",
        driverId: driverId ?? null,
        participants: data.participants,
        notes: data.notes || null,
        startAt: range.startAt,
        endAt: range.endAt,
      })
      .returning();
    await logEvent(row.id, "diajukan", data.employeeName, null, tx);
    return row;
  });

  await mailSubmitted(created, resource);
  revalidatePath("/admin");
  redirect(`/pengajuan/${created.code}?baru=1`);
}

/** Ids already taken on the chosen dates, to mark the choices in the form. */
type BusyOn = { vehicles: number[]; drivers: number[] };

export type Availability =
  | { state: "idle"; busy?: BusyOn }
  | { state: "invalid"; message: string }
  | { state: "free"; message: string; busy: BusyOn }
  | { state: "busy"; message: string; busy: BusyOn; alternatives: { id: number; name: string }[] };

/** Live check used by the request form while the user picks dates. Without a vehicle it only reports what is taken. */
export async function checkAvailability(input: {
  resourceId: number;
  startDate: string;
  endDate: string;
}): Promise<Availability> {
  if (!(await getUser())) return { state: "idle" };
  const { errors, range } = validateDates(String(input.startDate), String(input.endDate));
  const first = Object.values(errors)[0];
  if (first) return { state: "invalid", message: first };
  if (!range) return { state: "idle" };

  const [all, busy, busyDrivers] = await Promise.all([
    db
      .select({ id: resources.id, name: resources.name })
      .from(resources)
      .where(and(eq(resources.type, "kendaraan"), eq(resources.active, true))),
    db
      .select({ resourceId: bookings.resourceId, startAt: bookings.startAt, endAt: bookings.endAt })
      .from(bookings)
      .where(
        and(
          eq(bookings.type, "kendaraan"),
          inArray(bookings.status, ACTIVE_STATUSES),
          lt(bookings.startAt, range.endAt),
          gt(bookings.endAt, range.startAt),
        ),
      ),
    busyDriverIds(range.startAt, range.endAt),
  ]);
  const busyIds = new Set(busy.map((b) => b.resourceId));
  const taken: BusyOn = { vehicles: [...busyIds], drivers: [...busyDrivers] };
  const chosen = all.find((r) => r.id === Number(input.resourceId));
  if (!chosen) return { state: "idle", busy: taken };
  if (!busyIds.has(chosen.id))
    return { state: "free", busy: taken, message: `${chosen.name} tersedia pada ${formatDateRange(range.startAt, range.endAt)}.` };
  const clash = busy.find((b) => b.resourceId === chosen.id)!;
  return {
    state: "busy",
    busy: taken,
    message: `${chosen.name} sudah terpakai pada ${formatRange(clash.startAt, clash.endAt)}.`,
    alternatives: all.filter((r) => !busyIds.has(r.id)),
  };
}

/** Requester cancels their own booking. */
export async function cancelOwnBooking(formData: FormData) {
  const user = await requireUser("/saya");
  const code = String(formData.get("code") ?? "").slice(0, 20);
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300);
  const row = await getBookingByCode(code);
  if (!row || row.booking.isBlock || row.booking.email !== user.email) redirect("/saya");
  const { booking, resource } = row;
  if (!["menunggu", "disetujui", "dialihkan"].includes(booking.status) || booking.endAt < new Date())
    redirect(`/pengajuan/${code}`);

  const note = reason ? `Dibatalkan oleh pemohon: ${reason}` : "Dibatalkan oleh pemohon";
  const updated = await db.transaction(async (tx) => {
    const [u] = await tx
      .update(bookings)
      .set({ status: "dibatalkan", adminNote: note, updatedAt: new Date() })
      .where(eq(bookings.id, booking.id))
      .returning();
    await logEvent(booking.id, "dibatalkan", `${booking.employeeName} (pemohon)`, reason || null, tx);
    return u;
  });
  await mailStatusChanged(updated, resource, { wasApproved: booking.status !== "menunggu" });
  revalidatePath("/", "layout");
  redirect(`/pengajuan/${code}`);
}
