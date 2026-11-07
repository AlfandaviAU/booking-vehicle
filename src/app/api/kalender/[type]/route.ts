import { connection } from "next/server";
import { scheduleBetween } from "@/lib/data";
import { TYPE_LABEL } from "@/lib/constants";
import { verifyFeedToken } from "@/lib/auth";
import { dateToWib, isWholeDays } from "@/lib/time";

/**
 * iCalendar feed of approved bookings. Subscribe in Google Calendar via
 * "Other calendars → From URL" (read-only, refreshes automatically).
 */
export async function GET(req: Request, ctx: RouteContext<"/api/kalender/[type]">) {
  await connection();
  const { type } = await ctx.params;
  if (type !== "kendaraan") return new Response("Not found", { status: 404 });
  // Calendar apps can't sign in, so the feed URL carries a secret key instead.
  if (!verifyFeedToken(type, new URL(req.url).searchParams.get("key")))
    return new Response("Not found", { status: 404 });

  const now = Date.now();
  const rows = await scheduleBetween(type, new Date(now - 30 * 86400_000), new Date(now + 180 * 86400_000));
  const stamp = ics(new Date());
  const host = new URL(process.env.APP_URL || "http://localhost:3000").host;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KPKNL Singaraja//Layanan Internal//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(`${TYPE_LABEL[type]} — KPKNL Singaraja`)}`,
    "X-WR-TIMEZONE:Asia/Jakarta",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    ...rows.flatMap(({ booking: b, resource: r }) => [
      "BEGIN:VEVENT",
      `UID:${b.id}@${host}`,
      `DTSTAMP:${stamp}`,
      // Whole-day bookings become all-day events (DTEND is exclusive, like endAt).
      ...(isWholeDays(b.startAt, b.endAt)
        ? [`DTSTART;VALUE=DATE:${icsDate(b.startAt)}`, `DTEND;VALUE=DATE:${icsDate(b.endAt)}`]
        : [`DTSTART:${ics(b.startAt)}`, `DTEND:${ics(b.endAt)}`]),
      `SUMMARY:${esc(b.isBlock ? `[Tidak tersedia] ${r.name}: ${b.activity}` : `${r.name}: ${b.destination ?? b.activity}`)}`,
      `LOCATION:${esc(b.destination ?? r.name)}`,
      `DESCRIPTION:${esc(b.isBlock ? (b.notes ?? "") : `${b.employeeName} (${b.unit})\nDasar penugasan: ${b.activity}\nKode: ${b.code}`)}`,
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];

  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${type}.ics"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}

const icsDate = (d: Date) => dateToWib(d).date.replace(/-/g, "");
const ics = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (c) => `\\${c}`);
// RFC 5545: lines longer than 75 octets must be folded
function fold(line: string) {
  const out: string[] = [];
  let rest = line;
  while (Buffer.byteLength(rest) > 75) {
    let cut = 75;
    while (Buffer.byteLength(rest.slice(0, cut)) > 75) cut--;
    out.push(rest.slice(0, cut));
    rest = " " + rest.slice(cut);
  }
  out.push(rest);
  return out.join("\r\n");
}
