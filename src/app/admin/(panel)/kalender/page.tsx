import type { Metadata } from "next";
import { Suspense } from "react";
import { ScheduleCalendar } from "@/components/schedule-calendar";
import { PageHeader, Skeleton } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { toCalendarEvent } from "@/lib/calendar-event";
import { listResources, scheduleBetween } from "@/lib/data";
import { addDays, isValidMonth, shiftMonth, startOfWibDay, todayWib } from "@/lib/time";

export const metadata: Metadata = { title: "Kalender Admin", robots: { index: false } };

export default function Page({ searchParams }: PageProps<"/admin/kalender">) {
  return (
    <>
      <PageHeader
        title="Kalender"
        description="Menampilkan jadwal disetujui, pengajuan yang menunggu (garis putus-putus), dan blokir (abu-abu). Klik judul untuk memproses."
      />
      <Suspense fallback={<Skeleton className="h-[640px]" />}>
        <Cal searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Cal({ searchParams }: { searchParams: PageProps<"/admin/kalender">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const type = "kendaraan" as const;
  const bulan = typeof sp.bulan === "string" ? sp.bulan : undefined;
  const today = todayWib();
  const month = isValidMonth(bulan) ? bulan : today.slice(0, 7);
  const from = startOfWibDay(addDays(`${month}-01`, -7));
  const to = startOfWibDay(addDays(`${shiftMonth(month, 1)}-01`, 14));
  const [resources, rows] = await Promise.all([
    listResources(type),
    scheduleBetween(type, from, to, ["disetujui", "dialihkan", "menunggu"]),
  ]);

  return (
    <div className="space-y-4">
      <ScheduleCalendar
        key={month}
        month={month}
        today={today}
        events={rows.map(({ booking, resource }) => toCalendarEvent(booking, resource, { admin: true }))}
        resources={resources.map((r) => ({ id: r.id, name: r.name, detail: r.detail, color: r.color }))}
        basePath="/admin/kalender"
      />
    </div>
  );
}
