import { dateToWib } from "./time";

/* iCalendar (RFC 5545) text helpers, shared by the feed and the email invitations. */

export const icsDate = (d: Date) => dateToWib(d).date.replace(/-/g, "");
export const icsStamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
export const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[,;]/g, (c) => `\\${c}`);

/** Joins lines with CRLF; lines longer than 75 octets must be folded. */
export function icsJoin(lines: string[]) {
  return lines.map(fold).join("\r\n") + "\r\n";
}
function fold(line: string) {
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch) > 75) {
      out.push(cur);
      cur = " ";
    }
    cur += ch;
  }
  return [...out, cur].join("\r\n");
}
