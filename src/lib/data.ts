import "server-only";
import { and, asc, count, desc, eq, gt, ilike, inArray, isNull, lt, ne, or, sql, type SQL } from "drizzle-orm";
import { db, bookingEvents, bookings, resources, users, vehicleReturns, drivers, maintenances, type BookingStatus, type ResourceType } from "@/db";
import { ACTIVE_STATUSES } from "./constants";

const VEHICLE = eq(bookings.type, "kendaraan");

/** Oldest added first. */
export async function listResources(type: ResourceType, opts: { includeInactive?: boolean } = {}) {
  return db
    .select()
    .from(resources)
    .where(
      opts.includeInactive
        ? eq(resources.type, type)
        : and(eq(resources.type, type), eq(resources.active, true)),
    )
    .orderBy(asc(resources.createdAt), asc(resources.id));
}

export async function getResource(id: number) {
  const [r] = await db.select().from(resources).where(eq(resources.id, id));
  return r ?? null;
}

/** Approved bookings (disetujui/dialihkan) overlapping [from, to). */
export async function scheduleBetween(
  type: ResourceType,
  from: Date,
  to: Date,
  statuses: BookingStatus[] = ACTIVE_STATUSES,
) {
  return db
    .select({ booking: bookings, resource: resources })
    .from(bookings)
    .innerJoin(resources, eq(bookings.resourceId, resources.id))
    .where(
      and(
        eq(bookings.type, type),
        inArray(bookings.status, statuses),
        lt(bookings.startAt, to),
        gt(bookings.endAt, from),
      ),
    )
    .orderBy(asc(bookings.startAt));
}

/** Approved bookings on the same resource that overlap the given time. */
export async function findConflicts(
  resourceId: number,
  startAt: Date,
  endAt: Date,
  excludeBookingId?: string,
  q: Pick<typeof db, "select"> = db,
) {
  const conds: SQL[] = [
    eq(bookings.resourceId, resourceId),
    inArray(bookings.status, ACTIVE_STATUSES),
    lt(bookings.startAt, endAt),
    gt(bookings.endAt, startAt),
  ];
  if (excludeBookingId) conds.push(ne(bookings.id, excludeBookingId));
  return q
    .select()
    .from(bookings)
    .where(and(...conds))
    .orderBy(asc(bookings.startAt));
}

/** Pending requests on the same resource/time (shown to admin as a heads-up). */
export async function findPendingOverlaps(
  resourceId: number,
  startAt: Date,
  endAt: Date,
  excludeBookingId: string,
) {
  return db
    .select()
    .from(bookings)
    .where(
      and(
        eq(bookings.resourceId, resourceId),
        eq(bookings.status, "menunggu"),
        lt(bookings.startAt, endAt),
        gt(bookings.endAt, startAt),
        ne(bookings.id, excludeBookingId),
      ),
    );
}

export async function getBookingByCode(code: string) {
  const [row] = await db
    .select({ booking: bookings, resource: resources })
    .from(bookings)
    .innerJoin(resources, eq(bookings.resourceId, resources.id))
    .where(eq(bookings.code, code.toUpperCase()));
  return row ?? null;
}

export async function getBookingById(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await db
    .select({ booking: bookings, resource: resources })
    .from(bookings)
    .innerJoin(resources, eq(bookings.resourceId, resources.id))
    .where(eq(bookings.id, id));
  return row ?? null;
}

export async function adminListBookings(filter: {
  /** "pengembalian": returned, waiting for an admin to approve the return. */
  status?: BookingStatus | "semua" | "pengembalian";
  type?: ResourceType | "semua";
  q?: string;
}) {
  const conds: SQL[] = [eq(bookings.isBlock, false), VEHICLE];
  if (filter.status === "pengembalian") conds.push(inArray(bookings.id, returnsToCheck()));
  else if (filter.status && filter.status !== "semua") conds.push(eq(bookings.status, filter.status));
  if (filter.type && filter.type !== "semua") conds.push(eq(bookings.type, filter.type));
  if (filter.q) {
    const like = `%${filter.q}%`;
    conds.push(
      or(
        ilike(bookings.code, like),
        ilike(bookings.employeeName, like),
        ilike(bookings.email, like),
        ilike(bookings.activity, like),
        ilike(bookings.unit, like),
      )!,
    );
  }
  return db
    .select({ booking: bookings, resource: resources })
    .from(bookings)
    .innerJoin(resources, eq(bookings.resourceId, resources.id))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(
      // pending first, then nearest start
      desc(eq(bookings.status, "menunggu")),
      asc(bookings.startAt),
    )
    .limit(300);
}

const returnsToCheck = () => db.select({ id: vehicleReturns.bookingId }).from(vehicleReturns).where(isNull(vehicleReturns.confirmedAt));

export async function returnsToCheckCount() {
  return db.$count(vehicleReturns, isNull(vehicleReturns.confirmedAt));
}

/** Reported returns waiting for approval, longest waiting first. */
export async function listReturnsToCheck() {
  return db
    .select({ booking: bookings, resource: resources, ret: vehicleReturns })
    .from(vehicleReturns)
    .innerJoin(bookings, eq(bookings.id, vehicleReturns.bookingId))
    .innerJoin(resources, eq(resources.id, bookings.resourceId))
    .where(isNull(vehicleReturns.confirmedAt))
    .orderBy(asc(vehicleReturns.createdAt));
}

export async function countByStatus() {
  const rows = await db
    .select({ status: bookings.status, n: count() })
    .from(bookings)
    .groupBy(bookings.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<
    Record<BookingStatus, number>
  >;
}

/** Everything the admin dashboard needs, for [from, to). */
export async function dashboardData(from: Date, to: Date) {
  const [allResources, active, pending, counts] = await Promise.all([
    db.select().from(resources).where(eq(resources.type, "kendaraan")).orderBy(asc(resources.name)),
    db
      .select()
      .from(bookings)
      .where(
        and(VEHICLE, inArray(bookings.status, ACTIVE_STATUSES), lt(bookings.startAt, to), gt(bookings.endAt, from)),
      )
      .orderBy(asc(bookings.startAt)),
    db
      .select({ booking: bookings, resource: resources })
      .from(bookings)
      .innerJoin(resources, eq(bookings.resourceId, resources.id))
      .where(and(VEHICLE, eq(bookings.status, "menunggu")))
      .orderBy(asc(bookings.startAt))
      .limit(50),
    countByStatus(),
  ]);
  return { allResources, active, pending, counts };
}

/** Number of approved bookings + booked hours per resource in [from, to). */
export async function usageByResource(from: Date, to: Date) {
  const rows = await db
    .select({
      resourceId: bookings.resourceId,
      n: count(),
      hours: sql<number>`coalesce(sum(extract(epoch from (least(${bookings.endAt}, ${to.toISOString()}::timestamptz) - greatest(${bookings.startAt}, ${from.toISOString()}::timestamptz))) / 3600), 0)::float`,
    })
    .from(bookings)
    .where(
      and(
        inArray(bookings.status, ACTIVE_STATUSES),
        eq(bookings.isBlock, false),
        lt(bookings.startAt, to),
        gt(bookings.endAt, from),
      ),
    )
    .groupBy(bookings.resourceId);
  return new Map(rows.map((r) => [r.resourceId, { n: r.n, hours: r.hours }]));
}

/** Upcoming admin blocks (maintenance etc.) */
export async function listBlocks() {
  return db
    .select({ booking: bookings, resource: resources })
    .from(bookings)
    .innerJoin(resources, eq(bookings.resourceId, resources.id))
    .where(and(eq(bookings.isBlock, true), inArray(bookings.status, ACTIVE_STATUSES), gt(bookings.endAt, new Date())))
    .orderBy(asc(bookings.startAt));
}

export async function listEvents(bookingId: string) {
  return db
    .select()
    .from(bookingEvents)
    .where(eq(bookingEvents.bookingId, bookingId))
    .orderBy(asc(bookingEvents.createdAt), asc(bookingEvents.id));
}

/** Rekapitulasi: vehicle requests overlapping [from, to), with their return report (if any). */
export async function recapRows(from: Date, to: Date, resourceId?: number) {
  const conds: SQL[] = [VEHICLE, eq(bookings.isBlock, false), lt(bookings.startAt, to), gt(bookings.endAt, from)];
  if (resourceId) conds.push(eq(bookings.resourceId, resourceId));
  return db
    .select({ booking: bookings, resource: resources, ret: vehicleReturns, driverName: drivers.name })
    .from(bookings)
    .innerJoin(resources, eq(bookings.resourceId, resources.id))
    .leftJoin(vehicleReturns, eq(vehicleReturns.bookingId, bookings.id))
    .leftJoin(drivers, eq(drivers.id, bookings.driverId))
    .where(and(...conds))
    .orderBy(asc(bookings.startAt), asc(bookings.createdAt));
}

export async function getReturn(bookingId: string) {
  const [r] = await db.select().from(vehicleReturns).where(eq(vehicleReturns.bookingId, bookingId));
  return r ?? null;
}

export async function listMyBookings(email: string) {
  return db
    .select({ booking: bookings, resource: resources, returnId: vehicleReturns.id })
    .from(bookings)
    .innerJoin(resources, eq(bookings.resourceId, resources.id))
    .leftJoin(vehicleReturns, eq(vehicleReturns.bookingId, bookings.id))
    .where(and(eq(bookings.email, email), eq(bookings.isBlock, false), VEHICLE))
    .orderBy(desc(bookings.startAt))
    .limit(200);
}

/** Accounts for the admin user list (never selects the password hash). */
export async function listUsers(q?: string) {
  const term = q?.trim();
  return db
    .select({ id: users.id, email: users.email, name: users.name, createdAt: users.createdAt, deactivatedAt: users.deactivatedAt, isOperator: users.isOperator })
    .from(users)
    .where(term ? or(ilike(users.email, `%${term}%`), ilike(users.name, `%${term}%`)) : undefined)
    .orderBy(asc(users.name))
    .limit(500);
}

export type VehicleHistory = { trips: number; upcoming: number; maintenance: number };

/** What deleting a vehicle would take with it, per vehicle id (vehicles without history are missing). */
export async function vehicleHistory(now = new Date()) {
  const [trips, services] = await Promise.all([
    db
      .select({
        id: bookings.resourceId,
        n: count(),
        upcoming: sql<number>`count(*) filter (where ${and(gt(bookings.endAt, now), inArray(bookings.status, ["menunggu", ...ACTIVE_STATUSES]))})`.mapWith(Number),
      })
      .from(bookings)
      .where(and(VEHICLE, eq(bookings.isBlock, false)))
      .groupBy(bookings.resourceId),
    db.select({ id: maintenances.resourceId, n: count() }).from(maintenances).groupBy(maintenances.resourceId),
  ]);
  const map = new Map<number, VehicleHistory>();
  for (const t of trips) map.set(t.id, { trips: t.n, upcoming: t.upcoming, maintenance: 0 });
  for (const m of services) map.set(m.id, { trips: 0, upcoming: 0, ...map.get(m.id), maintenance: m.n });
  return map;
}

/** Emails of the active operators, who are told about every field report. */
export async function listOperatorEmails() {
  const rows = await db.select({ email: users.email }).from(users).where(and(eq(users.isOperator, true), isNull(users.deactivatedAt)));
  return rows.map((r) => r.email);
}

/** Approved vehicle trips whose first day has passed but have no return report yet. */
export async function unreturnedCount(now = new Date()) {
  const [r] = await db
    .select({ n: count() })
    .from(bookings)
    .leftJoin(vehicleReturns, eq(vehicleReturns.bookingId, bookings.id))
    .where(
      and(
        VEHICLE,
        eq(bookings.isBlock, false),
        inArray(bookings.status, ACTIVE_STATUSES),
        lt(bookings.startAt, now),
        sql`${vehicleReturns.id} is null`,
      ),
    );
  return r?.n ?? 0;
}
