import type { DriverNow, VehicleNow } from "@/lib/fleet";
import { VEHICLE_KINDS, labelOf } from "@/lib/constants";
import { formatShortDate, lastDay, startOfWibDay } from "@/lib/time";
import { Badge } from "./ui";
import { VehiclePhoto } from "./vehicle-photo";

const until = (d: Date) => formatShortDate(startOfWibDay(lastDay(d)));

/** Today's vehicles: free / in use / unavailable, with condition notes. */
export function VehicleList({ vehicles, admin }: { vehicles: VehicleNow[]; admin?: boolean }) {
  if (!vehicles.length) return <p className="text-sm text-slate-500">Belum ada kendaraan.</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {vehicles.map(({ resource: r, current, readiness }) => (
        <li key={r.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <VehiclePhoto vehicle={r} admin={admin} className="h-12 w-16" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{r.name}</p>
            <p className="text-sm text-slate-500">
              {[labelOf(VEHICLE_KINDS, r.kind), r.detail, r.capacity && `${r.capacity} kursi`].filter(Boolean).join(" · ")}
            </p>
            {current && !current.isBlock && (
              <p className="text-sm text-slate-600">{current.employeeName}, s.d. {until(current.endAt)}</p>
            )}
            {readiness.reasons.map((x) => <p key={x} className="text-sm text-amber-800">{x}</p>)}
          </div>
          {readiness.level === "tidak_siap" ? <Badge tone="bad">Tidak siap</Badge> : current ? <Badge tone="warn">Dipakai</Badge> : readiness.level === "perhatian" ? <Badge tone="warn">Perlu dicek</Badge> : <Badge tone="ok">Siap</Badge>}
        </li>
      ))}
    </ul>
  );
}

export function DriverList({ drivers }: { drivers: DriverNow[] }) {
  if (!drivers.length) return <p className="text-sm text-slate-500">Belum ada data driver.</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {drivers.map(({ driver, trip, off }) => (
        <li key={driver.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{driver.name}</p>
            {trip && <p className="truncate text-sm text-slate-500">{trip.destination ?? trip.activity}, s.d. {until(trip.endAt)}</p>}
            {!trip && off && <p className="text-sm text-slate-500">s.d. {formatShortDate(startOfWibDay(off.endDate))}</p>}
          </div>
          {trip ? <Badge tone="warn">Bertugas</Badge> : off ? <Badge tone="neutral">Tidak tersedia</Badge> : <Badge tone="ok">Siap</Badge>}
        </li>
      ))}
    </ul>
  );
}
