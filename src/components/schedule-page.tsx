import { Suspense } from "react";
import { connection } from "next/server";
import { CalendarPlus } from "lucide-react";
import type { ResourceType } from "@/db/schema";
import { listResources, scheduleBetween } from "@/lib/data";
import { feedToken, requireUser } from "@/lib/auth";
import { FeedLink } from "./feed-link";
import { TYPE_LABEL, TYPE_PATH } from "@/lib/constants";
import { toCalendarEvent } from "@/lib/calendar-event";
import { addDays, isValidMonth, shiftMonth, startOfWibDay, todayWib } from "@/lib/time";
import { ScheduleCalendar } from "./schedule-calendar";
import { LinkButton, PageHeader, Skeleton } from "./ui";

type Search = Promise<{ bulan?: string }>;

export function SchedulePage({ type, searchParams }: { type: ResourceType; searchParams: Search }) {
  const path = TYPE_PATH[type];
  return (
    <>
      <PageHeader
        title={`Jadwal ${TYPE_LABEL[type]}`}
        description="Cek ketersediaan sebelum mengajukan. Kalender hanya menampilkan peminjaman yang sudah disetujui. Klik tanggal untuk melihat ketersediaan tiap kendaraan."
        actions={
          <>
            <LinkButton href={`${path}/ajukan`}>
              <CalendarPlus className="size-4" /> Ajukan Peminjaman
            </LinkButton>
          </>
        }
      />
      <Suspense fallback={<Skeleton className="h-[640px] w-full" />}>
        <ScheduleData type={type} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ScheduleData({ type, searchParams }: { type: ResourceType; searchParams: Search }) {
  await connection();
  await requireUser(TYPE_PATH[type]);
  const feedPath = `/api/kalender/${type}?key=${feedToken(type)}`;
  const { bulan } = await searchParams;
  const today = todayWib();
  const month = isValidMonth(bulan) ? bulan : today.slice(0, 7);

  // fetch the whole visible 6-week grid (plus margin)
  const from = startOfWibDay(addDays(`${month}-01`, -7));
  const to = startOfWibDay(addDays(`${shiftMonth(month, 1)}-01`, 14));
  const [resources, rows] = await Promise.all([listResources(type), scheduleBetween(type, from, to)]);

  const events = rows.map(({ booking, resource }) => toCalendarEvent(booking, resource));

  return (
    <div className="space-y-4">
      <ScheduleCalendar
      key={month}
      month={month}
      today={today}
      events={events}
      resources={resources.map((r) => ({ id: r.id, name: r.name, detail: r.detail, color: r.color }))}
      basePath={TYPE_PATH[type]}
    />
      <FeedLink path={feedPath} />
    </div>
  );
}
