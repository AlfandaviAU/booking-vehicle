import "server-only";
import { and, asc, avg, count, desc, eq, gt, gte, inArray, isNotNull, isNull, lt, lte, ne, notExists, notInArray, sql, sum, type SQL } from "drizzle-orm";
import {
  bookings, db, driverOffs, drivers, fieldReports, maintenances, resources, vehicleReturns,
  type Booking, type Driver, type DriverOff, type Resource,
} from "@/db";
import { ACTIVE_STATUSES } from "./constants";
import { addDays, dateToWib, formatShortDate, lastDay, startOfWibDay, todayWib } from "./time";

type Q = Pick<typeof db, "select">;

/* ---------- drivers ---------- */

export function listDrivers(opts: { includeInactive?: boolean } = {}) {
  return db.select().from(drivers).where(opts.includeInactive ? undefined : eq(drivers.active, true)).orderBy(asc(drivers.name));
}

export async function getDriver(id: number | null | undefined) {
  if (!id) return null;
  const [d] = await db.select().from(drivers).where(eq(drivers.id, id));
  return d ?? null;
}

/** Drivers that are already assigned to an approved trip, or off, somewhere in [startAt, endAt). */
export async function busyDriverIds(startAt: Date, endAt: Date, excludeBookingId?: string, q: Q = db) {
  const trip: SQL[] = [isNotNull(bookings.driverId), inArray(bookings.status, ACTIVE_STATUSES), lt(bookings.startAt, endAt), gt(bookings.endAt, startAt)];
  if (excludeBookingId) trip.push(ne(bookings.id, excludeBookingId));
  // Sequential on purpose: q may be a transaction, which runs on a single connection.
  const trips = await q.select({ id: bookings.driverId }).from(bookings).where(and(...trip));
  const offs = await q
    .select({ id: driverOffs.driverId })
    .from(driverOffs)
    .where(and(lte(driverOffs.startDate, lastDay(endAt)), gte(driverOffs.endDate, dateToWib(startAt).date)));
  return new Set([...trips, ...offs].map((r) => r.id!));
}

export function listDriverOffs(from = todayWib()) {
  return db.select().from(driverOffs).where(gte(driverOffs.endDate, from)).orderBy(asc(driverOffs.startDate));
}

/** Approved trips per driver in [from, to). */
export async function driverUsage(from: Date, to: Date) {
  const rows = await db
    .select({ id: bookings.driverId, n: count() })
    .from(bookings)
    .where(and(isNotNull(bookings.driverId), inArray(bookings.status, ACTIVE_STATUSES), lt(bookings.startAt, to), gt(bookings.endAt, from)))
    .groupBy(bookings.driverId);
  return new Map(rows.map((r) => [r.id!, r.n]));
}

/* ---------- readiness ---------- */

export type Readiness = { level: "siap" | "perhatian" | "tidak_siap"; reasons: string[] };
export type VehicleNow = { resource: Resource; current: Booking | null; readiness: Readiness };
export type DriverNow = { driver: Driver; trip: Booking | null; off: DriverOff | null };

/** Damage reported on return that no finished maintenance has dealt with yet. */
const unrepaired = and(
  eq(vehicleReturns.needsRepair, true),
  notExists(
    db.select({ x: sql`1` }).from(maintenances).where(and(eq(maintenances.returnId, vehicleReturns.id), eq(maintenances.status, "selesai"))),
  ),
);

/** Today's status of every active vehicle and driver: in use, free, and whether the vehicle is fit to go. */
export async function fleetToday(today = todayWib()): Promise<{ vehicles: VehicleNow[]; drivers: DriverNow[] }> {
  const from = startOfWibDay(today);
  const to = startOfWibDay(addDays(today, 1));
  const [cars, trips, damaged, reports, people, offs] = await Promise.all([
    db.select().from(resources).where(and(eq(resources.type, "kendaraan"), eq(resources.active, true))).orderBy(asc(resources.kind), asc(resources.name)),
    db
      .select()
      .from(bookings)
      .where(and(eq(bookings.type, "kendaraan"), inArray(bookings.status, ACTIVE_STATUSES), lt(bookings.startAt, to), gt(bookings.endAt, from))),
    db.select({ id: bookings.resourceId }).from(vehicleReturns).innerJoin(bookings, eq(bookings.id, vehicleReturns.bookingId)).where(unrepaired),
    db.select({ id: fieldReports.resourceId }).from(fieldReports).where(ne(fieldReports.status, "selesai")),
    listDrivers(),
    listDriverOffs(today),
  ]);
  const damagedIds = new Set(damaged.map((d) => d.id));
  const reportIds = new Set(reports.map((r) => r.id));
  return {
    vehicles: cars.map((resource) => {
      const mine = trips.filter((b) => b.resourceId === resource.id);
      const current = mine.find((b) => b.isBlock) ?? mine[0] ?? null;
      const reasons: string[] = [];
      if (reportIds.has(resource.id)) reasons.push("Ada kendala lapangan yang belum selesai");
      if (damagedIds.has(resource.id)) reasons.push("Dilaporkan perlu perbaikan");
      reasons.push(...dueNotes(resource, today));
      if (current?.isBlock) return { resource, current, readiness: { level: "tidak_siap", reasons: [current.activity, ...reasons] } };
      return { resource, current, readiness: { level: reasons.length ? "perhatian" : "siap", reasons } };
    }),
    drivers: people.map((driver) => ({
      driver,
      trip: trips.find((b) => b.driverId === driver.id) ?? null,
      off: offs.find((o) => o.driverId === driver.id && o.startDate <= today) ?? null,
    })),
  };
}

function dueNotes(r: Resource, today: string) {
  const notes: string[] = [];
  const add = (label: string, due: string | null, soon: number) => {
    if (!due || due > addDays(today, soon)) return;
    notes.push(`${label} ${due < today ? "lewat sejak" : "jatuh tempo"} ${formatShortDate(startOfWibDay(due))}`);
  };
  add("Servis", r.serviceDue, 14);
  add("Pajak/STNK", r.taxDue, 30);
  return notes;
}

/* ---------- field reports ---------- */

const reportCols = { report: fieldReports, booking: bookings, resource: resources };

export function listFieldReports(filter: { email?: string; status?: string } = {}) {
  const conds: SQL[] = [];
  if (filter.email) conds.push(eq(bookings.email, filter.email));
  if (filter.status) conds.push(eq(fieldReports.status, filter.status));
  return db
    .select(reportCols)
    .from(fieldReports)
    .innerJoin(bookings, eq(bookings.id, fieldReports.bookingId))
    .innerJoin(resources, eq(resources.id, fieldReports.resourceId))
    .where(and(...conds))
    .orderBy(asc(eq(fieldReports.status, "selesai")), desc(fieldReports.urgent), desc(fieldReports.createdAt))
    .limit(200);
}

export async function getFieldReport(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await db
    .select(reportCols)
    .from(fieldReports)
    .innerJoin(bookings, eq(bookings.id, fieldReports.bookingId))
    .innerJoin(resources, eq(resources.id, fieldReports.resourceId))
    .where(eq(fieldReports.id, id));
  return row ?? null;
}

export async function countOpenReports() {
  const rows = await db.select({ status: fieldReports.status, n: count() }).from(fieldReports).groupBy(fieldReports.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<string, number>>;
}

/** The employee's trips that are running now: approved, started, not returned yet. */
export async function listRunningTrips(email: string, today = todayWib()) {
  return (await listOpenTrips(email, today)).filter((t) => !t.returnId);
}

/**
 * Trips that keep the employee from requesting another vehicle: approved and started, but not returned yet, or
 * returned (returnId) and still waiting for an admin to approve the return.
 */
export function listOpenTrips(email: string, today = todayWib()) {
  return db
    .select({ booking: bookings, resource: resources, returnId: vehicleReturns.id })
    .from(bookings)
    .innerJoin(resources, eq(resources.id, bookings.resourceId))
    .leftJoin(vehicleReturns, eq(vehicleReturns.bookingId, bookings.id))
    .where(
      and(
        eq(bookings.email, email),
        eq(bookings.type, "kendaraan"),
        eq(bookings.isBlock, false),
        inArray(bookings.status, ACTIVE_STATUSES),
        lt(bookings.startAt, startOfWibDay(addDays(today, 1))),
        isNull(vehicleReturns.confirmedAt),
      ),
    )
    .orderBy(desc(bookings.startAt));
}

/* ---------- maintenance ---------- */

/** Returns and field reports that still need a maintenance entry. */
export async function maintenanceQueue() {
  const planned = (match: SQL) => db.select({ x: sql`1` }).from(maintenances).where(and(match, ne(maintenances.status, "batal")));
  const [returns, reports] = await Promise.all([
    db
      .select({ ret: vehicleReturns, booking: bookings, resource: resources })
      .from(vehicleReturns)
      .innerJoin(bookings, eq(bookings.id, vehicleReturns.bookingId))
      .innerJoin(resources, eq(resources.id, bookings.resourceId))
      .where(and(eq(vehicleReturns.needsRepair, true), notExists(planned(eq(maintenances.returnId, vehicleReturns.id)))))
      .orderBy(desc(vehicleReturns.createdAt)),
    db
      .select(reportCols)
      .from(fieldReports)
      .innerJoin(bookings, eq(bookings.id, fieldReports.bookingId))
      .innerJoin(resources, eq(resources.id, fieldReports.resourceId))
      .where(
        and(
          ne(fieldReports.status, "selesai"),
          notInArray(fieldReports.category, ["perjalanan"]),
          notExists(planned(eq(maintenances.reportId, fieldReports.id))),
        ),
      )
      .orderBy(desc(fieldReports.createdAt)),
  ]);
  return { returns, reports };
}

export function listMaintenances() {
  return db
    .select({ m: maintenances, resource: resources })
    .from(maintenances)
    .innerJoin(resources, eq(resources.id, maintenances.resourceId))
    .orderBy(desc(eq(maintenances.status, "terjadwal")), desc(maintenances.startDate))
    .limit(200);
}

/** Per vehicle: average rating (all time) and finished maintenance + cost since `from`. */
export async function vehicleEvaluation(from: string) {
  const [ratings, costs] = await Promise.all([
    db
      .select({ id: bookings.resourceId, avg: avg(vehicleReturns.rating).mapWith(Number), n: count(vehicleReturns.rating) })
      .from(vehicleReturns)
      .innerJoin(bookings, eq(bookings.id, vehicleReturns.bookingId))
      .where(isNotNull(vehicleReturns.rating))
      .groupBy(bookings.resourceId),
    db
      .select({ id: maintenances.resourceId, n: count(), cost: sum(maintenances.cost).mapWith(Number) })
      .from(maintenances)
      .where(and(eq(maintenances.status, "selesai"), gte(maintenances.completedOn, from)))
      .groupBy(maintenances.resourceId),
  ]);
  return { ratings: new Map(ratings.map((r) => [r.id, r])), costs: new Map(costs.map((c) => [c.id, c])) };
}
