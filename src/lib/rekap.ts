import "server-only";
import type { Booking, Resource, VehicleReturn } from "@/db/schema";
import { ACTIVE_STATUSES } from "./constants";
import { listResources, recapRows } from "./data";
import { addDays, daysWithin, isValidMonth, shiftMonth, startOfWibDay, todayWib } from "./time";

export type RecapRow = { booking: Booking; resource: Resource; ret: VehicleReturn | null; driverName: string | null };

export type VehicleSummary = {
  resource: Resource;
  trips: number;
  days: number;
  returned: number;
  notReturned: number;
  needsRepair: number;
  dirty: number;
  rem: number;
  ac: number;
  other: number;
};

const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Reads ?dari=YYYY-MM-DD&sampai=YYYY-MM-DD&kendaraan=ID (or ?bulan=YYYY-MM). Defaults to this month. */
export function parseRecapFilter(sp: Record<string, string | string[] | undefined>) {
  const today = todayWib();
  const month = typeof sp.bulan === "string" && isValidMonth(sp.bulan) ? sp.bulan : today.slice(0, 7);
  let from = isDate(sp.dari) ? sp.dari : `${month}-01`;
  let to = isDate(sp.sampai) ? sp.sampai : addDays(`${shiftMonth(month, 1)}-01`, -1);
  if (to < from) [from, to] = [to, from];
  if (to > addDays(from, 366)) to = addDays(from, 366); // keep reports to about a year
  const vehicleId = Number(sp.kendaraan) || undefined;
  return { from, to, vehicleId };
}

export async function buildRecap(filter: { from: string; to: string; vehicleId?: number }) {
  const fromAt = startOfWibDay(filter.from);
  const toAt = startOfWibDay(addDays(filter.to, 1));
  const [rows, vehicles] = await Promise.all([
    recapRows(fromAt, toAt, filter.vehicleId) as Promise<RecapRow[]>,
    listResources("kendaraan", { includeInactive: true }),
  ]);
  const today = todayWib();
  const now = new Date();
  const approved = rows.filter((r) => ACTIVE_STATUSES.includes(r.booking.status));
  // A trip counts as "belum dikembalikan" once its first day has begun.
  const started = (r: RecapRow) => r.booking.startAt <= now;

  const byVehicle = new Map<number, VehicleSummary>();
  for (const v of vehicles) {
    if (filter.vehicleId && v.id !== filter.vehicleId) continue;
    byVehicle.set(v.id, { resource: v, trips: 0, days: 0, returned: 0, notReturned: 0, needsRepair: 0, dirty: 0, rem: 0, ac: 0, other: 0 });
  }
  for (const r of approved) {
    const s = byVehicle.get(r.resource.id);
    if (!s) continue;
    s.trips++;
    s.days += daysWithin(r.booking.startAt, r.booking.endAt, fromAt, toAt);
    if (r.ret) {
      s.returned++;
      if (r.ret.needsRepair) s.needsRepair++;
      if (r.ret.cleanliness !== "bersih") s.dirty++;
      if (r.ret.issues.includes("rem")) s.rem++;
      if (r.ret.issues.includes("ac")) s.ac++;
      if (r.ret.issues.includes("lainnya")) s.other++;
    } else if (started(r)) s.notReturned++;
  }

  const vehiclesSummary = [...byVehicle.values()].filter((v) => v.resource.active || v.trips > 0);
  const totals = {
    requests: rows.length,
    approved: approved.length,
    rejected: rows.filter((r) => r.booking.status === "ditolak").length,
    cancelled: rows.filter((r) => r.booking.status === "dibatalkan").length,
    pending: rows.filter((r) => r.booking.status === "menunggu").length,
    days: vehiclesSummary.reduce((a, v) => a + v.days, 0),
    returned: vehiclesSummary.reduce((a, v) => a + v.returned, 0),
    notReturned: vehiclesSummary.reduce((a, v) => a + v.notReturned, 0),
    needsRepair: vehiclesSummary.reduce((a, v) => a + v.needsRepair, 0),
  };
  return { rows, vehicles: vehiclesSummary, totals, allVehicles: vehicles, today };
}
