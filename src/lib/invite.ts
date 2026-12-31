import type { Booking, Driver, Resource } from "@/db/schema";
import { OFFICE_NAME } from "./constants";
import { icsDate, icsJoin, icsStamp, icsText } from "./ics";

const quoted = (s: string) => `"${s.replace(/["\r\n]/g, "")}"`;

/**
 * Meeting invitation for a booking. Outlook and Microsoft Teams share one calendar, so accepting the
 * invitation puts the trip (with reminder) in both. The UID stays the same per booking and SEQUENCE grows,
 * so a later invitation updates the same entry and CANCEL removes it.
 */
export function bookingInvite(
  b: Booking,
  resource: Resource,
  driver: Driver | null,
  opts: { method: "REQUEST" | "CANCEL"; organizer: { name: string; address: string }; url: string },
) {
  const cancel = opts.method === "CANCEL";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${OFFICE_NAME}//MANDARA RAJA//ID`,
    "CALSCALE:GREGORIAN",
    `METHOD:${opts.method}`,
    "BEGIN:VEVENT",
    `UID:${b.id}@mandara-raja`,
    `SEQUENCE:${Math.floor(+b.updatedAt / 1000)}`,
    `DTSTAMP:${icsStamp(new Date())}`,
    // Bookings are whole days; an all-day event has no time zone to get wrong.
    `DTSTART;VALUE=DATE:${icsDate(b.startAt)}`,
    `DTEND;VALUE=DATE:${icsDate(b.endAt)}`,
    `SUMMARY:${icsText(`Kendaraan dinas: ${resource.name}${b.destination ? ` ke ${b.destination}` : ""}`)}`,
    `LOCATION:${icsText(b.destination ?? OFFICE_NAME)}`,
    `DESCRIPTION:${icsText(
      [
        `Kode: ${b.code}`,
        `Kendaraan: ${resource.name}${resource.detail ? ` (${resource.detail})` : ""}`,
        `Dasar penugasan: ${b.activity}`,
        driver && `Driver: ${driver.name}${driver.phone ? ` (${driver.phone})` : ""}`,
        b.adminNote && `Catatan Subbagian Umum: ${b.adminNote}`,
        `Detail: ${opts.url}`,
      ]
        .filter(Boolean)
        .join("\n"),
    )}`,
    `URL:${opts.url}`,
    `ORGANIZER;CN=${quoted(opts.organizer.name)}:mailto:${opts.organizer.address}`,
    `ATTENDEE;CN=${quoted(b.employeeName)};ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${b.email}`,
    `STATUS:${cancel ? "CANCELLED" : "CONFIRMED"}`,
    "TRANSP:TRANSPARENT",
    ...(cancel ? [] : ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Pengingat kendaraan dinas", "TRIGGER:-PT15H", "END:VALARM"]),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return icsJoin(lines);
}
