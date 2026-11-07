import type { Booking, Resource } from "@/db/schema";
import type { CalendarEvent } from "@/components/schedule-calendar";
import { NATURE_LABEL } from "./constants";

export function toCalendarEvent(b: Booking, r: Resource, opts: { admin?: boolean } = {}): CalendarEvent {
  return {
    id: b.id,
    resourceId: r.id,
    resourceName: r.name,
    color: r.color,
    start: b.startAt.toISOString(),
    end: b.endAt.toISOString(),
    title: b.isBlock ? b.activity : (b.destination ?? b.activity),
    reference: b.isBlock || b.type !== "kendaraan" ? undefined : b.activity,
    employee: b.employeeName,
    unit: b.unit,
    status: b.status as CalendarEvent["status"],
    isBlock: b.isBlock,
    href: opts.admin ? `/admin/pengajuan/${b.id}` : undefined,
    extra: b.isBlock
      ? (b.notes ?? undefined)
      : b.type === "kendaraan"
        ? `${b.participants} penumpang${b.needDriver ? " · dengan pengemudi" : " · menyetir sendiri"}`
        : b.nature
          ? `Sifat: ${b.nature === "lainnya" ? b.natureOther : NATURE_LABEL[b.nature]} · ${b.participants} peserta`
          : undefined,
  };
}
