import type { Booking } from "@/db/schema";
import { dateToWib, todayWib } from "./time";

/** A vehicle booking can be returned once it is approved and its first day has started. */
export function canReturn(b: Booking, today = todayWib()) {
  return (
    b.type === "kendaraan" &&
    !b.isBlock &&
    (b.status === "disetujui" || b.status === "dialihkan") &&
    dateToWib(b.startAt).date <= today
  );
}
