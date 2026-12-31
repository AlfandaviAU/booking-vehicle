import { CarShape } from "./car-shape";

/*
 * Landing page: small looping scenes on the two service cards. The motion is in globals.css (trip-*, horn-*) and
 * stops with the pause button of BookingRoad.
 */

/** Peminjaman card: a car pulls up, the request gets its check mark, and the car leaves. */
export function VehicleTrip() {
  return (
    <svg viewBox="0 0 168 56" className="trip h-14 w-42 min-w-0 shrink" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 53h164" stroke="#e2c574" strokeWidth="2" strokeDasharray="10 8" opacity="0.7" />
      <g className="trip-car">
        <g transform="translate(4 9) scale(0.86)"><CarShape /></g>
      </g>
      <g className="trip-check">
        <circle cx="134" cy="22" r="15" fill="#e2c574" />
        <path d="m127 22 5 5 9-10" stroke="#1a2445" strokeWidth="3.5" />
      </g>
    </svg>
  );
}

/** Pengaduan card: a megaphone calls out, its message floats away and everything fades before the next round. */
export function ComplaintHorn() {
  return (
    <svg viewBox="0 0 168 56" className="horn h-14 w-42 min-w-0 shrink" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <g className="horn-body">
        <path d="M17 34l4 14c.5 1.5 1.5 2 3 2h2c2 0 3-1.5 2.5-3.5L26 34" fill="#e2c574" stroke="#1a2445" strokeWidth="2.5" />
        <path d="M10 21h12l24-13v40L22 35H10c-3 0-5-2-5-5v-4c0-3 2-5 5-5Z" fill="#1a2445" stroke="#1a2445" strokeWidth="2.5" />
        <path d="M22 21v14" stroke="#e2c574" strokeWidth="2.5" />
        <path d="M46 5v46" stroke="#e2c574" strokeWidth="4" />
      </g>
      <g stroke="#1a2445" strokeWidth="2.5">
        <path className="horn-wave" d="M55 21c3 4 3 10 0 14" />
        <path className="horn-wave horn-wave-2" d="M62 15c6 8 6 18 0 26" />
        <path className="horn-wave horn-wave-3" d="M69 9c9 12 9 26 0 38" />
      </g>
      <g className="horn-message">
        <path d="M94 10h42c4 0 7 3 7 7v14c0 4-3 7-7 7h-30l-10 8v-8h-2c-4 0-7-3-7-7V17c0-4 3-7 7-7Z" fill="#f7f0dd" stroke="#1a2445" strokeWidth="2.5" />
        <path d="M97 20h36M97 28h22" stroke="#1a2445" strokeWidth="2.5" />
      </g>
    </svg>
  );
}
