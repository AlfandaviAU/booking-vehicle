import type { ReactNode } from "react";
import { CarShape } from "./car-shape";

/*
 * Landing page: one looping illustration per feature. Every scene is complete without motion (reduced motion shows
 * it that way). The motion is in globals.css (feat-*) and stops with the pause button of BookingRoad.
 */

const NAVY = "#1a2445";
const GOLD = "#e2c574";
const MIST = "#dde2ec";
const GREEN = "#047857";

function Scene({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 280 140" className="feat block w-full rounded-2xl bg-gold-soft" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

const after = (s: number) => ({ animationDelay: `${s}s` });

/** Round check mark, 24 px wide, centered on x/y. */
function Check({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="feat-pop" style={after(delay)}>
        <circle r="12" fill={GREEN} stroke="#fff" strokeWidth="2.5" />
        <path d="m-5 0 4 4 7-8" stroke="#fff" strokeWidth="3" />
      </g>
    </g>
  );
}

/** Transparansi Ketersediaan: days of a calendar get booked while a magnifier looks through them. */
export function ScheduleScene() {
  const booked = [1, 2, 6, 8, 9, 13];
  return (
    <Scene>
      <rect x="62" y="22" width="156" height="102" rx="10" fill="#fff" stroke={NAVY} strokeWidth="3" />
      <path d="M62 44V32c0-6 4-10 10-10h136c6 0 10 4 10 10v12Z" fill={NAVY} />
      <path d="M94 15v14M186 15v14" stroke={GOLD} strokeWidth="5" />
      {Array.from({ length: 15 }, (_, i) => {
        const [x, y] = [75 + (i % 5) * 27, 53 + Math.floor(i / 5) * 23];
        const n = booked.indexOf(i);
        return (
          <g key={i}>
            <rect x={x} y={y} width="21" height="17" rx="4" fill={MIST} />
            {n >= 0 && <rect className="feat-pop" style={after(n * 0.25)} x={x} y={y} width="21" height="17" rx="4" fill={GOLD} />}
          </g>
        );
      })}
      <g className="feat-look">
        <circle cx="176" cy="84" r="20" fill="#fff" fillOpacity="0.45" stroke={NAVY} strokeWidth="5" />
        <path d="m191 99 17 17" stroke={NAVY} strokeWidth="8" />
      </g>
    </Scene>
  );
}

/** Peminjaman Cepat: a request on the phone is filled in while the stopwatch barely moves. */
export function QuickScene() {
  return (
    <Scene>
      <rect x="66" y="10" width="78" height="122" rx="12" fill="#fff" stroke={NAVY} strokeWidth="4" />
      <path d="M97 18h16" stroke={NAVY} strokeWidth="3" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="76" y={29 + i * 25} width="58" height="19" rx="5" fill={MIST} />
          <path d={`M82 ${38.5 + i * 25}h24`} stroke={NAVY} strokeWidth="3" opacity="0.6" />
          <g className="feat-pop" style={after(i * 0.4)}><path d={`m117 ${38 + i * 25} 4 4 7-8`} stroke={GREEN} strokeWidth="3.5" /></g>
        </g>
      ))}
      <g className="feat-pop" style={after(1.3)}>
        <rect x="76" y="106" width="58" height="17" rx="6" fill={GOLD} />
        <path d="M94 114.5h22" stroke={NAVY} strokeWidth="3" />
      </g>
      <path d="M190 34v-8m-7-1h14m15 17 6-6" stroke={NAVY} strokeWidth="5" />
      <circle cx="190" cy="72" r="35" fill="#fff" stroke={NAVY} strokeWidth="5" />
      <path d="M190 72V44a28 28 0 0 1 24 14Z" fill={GOLD} />
      <path className="feat-spin" style={{ transformOrigin: "190px 72px" }} d="M190 72V48" stroke={NAVY} strokeWidth="4" />
      <circle cx="190" cy="72" r="4" fill={NAVY} />
      <path d="M152 58h-6m5 14h-12m13 14h-6" className="feat-blink" stroke={GOLD} strokeWidth="4" />
    </Scene>
  );
}

/** Kesiapan Driver: a driver at the wheel, marked ready. */
export function DriverScene() {
  return (
    <Scene>
      <path d="M84 140c0-31 22-45 56-45s56 14 56 45Z" fill={NAVY} />
      <path d="m126 96 14 16 14-16" fill="#fff" />
      <path d="m140 108-5 8 5 24 5-24Z" fill={GOLD} />
      <path d="M130 78h20v16c0 6-20 6-20 0Z" fill="#c68f63" />
      <circle cx="140" cy="62" r="24" fill="#dba577" />
      <path d="M115 54c0-20 11-30 25-30s25 10 25 30c-16-5-34-5-50 0Z" fill={NAVY} />
      <path d="M113 55c17-7 37-7 54 0" stroke={GOLD} strokeWidth="5" />
      <circle cx="131" cy="65" r="2.5" fill={NAVY} />
      <circle cx="149" cy="65" r="2.5" fill={NAVY} />
      <path d="M132 74c5 4 11 4 16 0" stroke={NAVY} strokeWidth="2.5" />
      <g className="feat-steer" style={{ transformOrigin: "140px 134px" }}>
        <circle cx="140" cy="134" r="29" stroke="#fff" strokeWidth="13" />
        <circle cx="140" cy="134" r="29" stroke="#414c6b" strokeWidth="8" />
        <path d="M112 132h56M140 134v28" stroke="#414c6b" strokeWidth="7" />
        <circle cx="140" cy="134" r="8" fill={GOLD} />
      </g>
      <Check x={178} y={38} delay={0.6} />
      <g className="feat-blink" stroke={GOLD} strokeWidth="4"><path d="M80 44H66m16 16H60m26 16H70" /></g>
    </Scene>
  );
}

/** Kesiapan Kendaraan: a scanner passes over the car and each part passes the check. */
export function InspectionScene() {
  return (
    <Scene>
      <path d="M36 118h208" stroke={NAVY} strokeWidth="4" />
      <path d="M52 126h176" stroke={GOLD} strokeWidth="4" strokeDasharray="14 10" />
      <g transform="translate(62 46) scale(1.4)">
        <path d="M5 38V25c0-3 2-5 5-6l5-1 9-11c2-2 4-3 7-3h32c3 0 6 1 8 3l13 11 17 4c4 1 7 4 7 8v5c0 2-1 3-3 3H8c-2 0-3-1-3-3Z" stroke={NAVY} strokeWidth="4" />
        <CarShape />
      </g>
      <g className="feat-scan">
        <rect x="58" y="26" width="26" height="90" fill={GOLD} opacity="0.35" />
        <path d="M84 22v96" stroke={GOLD} strokeWidth="4" />
      </g>
      <Check x={101} y={30} delay={0.7} />
      <Check x={140} y={24} delay={1.1} />
      <Check x={182} y={34} delay={1.5} />
    </Scene>
  );
}

/** Tim Responsif: a report rings in from the phone and the team answers. */
export function ResponseScene() {
  return (
    <Scene>
      <g className="feat-ring" style={{ transformOrigin: "78px 84px" }}>
        <rect x="54" y="42" width="48" height="84" rx="9" fill="#fff" stroke={NAVY} strokeWidth="4" />
        <path d="M78 62 94 90H62Z" fill={GOLD} stroke={NAVY} strokeWidth="3" />
        <path d="M78 72v8m0 5v.1" stroke={NAVY} strokeWidth="3.5" />
        <path d="M70 116h16" stroke={NAVY} strokeWidth="3" />
      </g>
      <path className="feat-blink" d="M44 62c-6 12-6 30 0 42M112 62c6 12 6 30 0 42" stroke={GOLD} strokeWidth="4" />
      <path d="M156 140c0-24 16-34 40-34s40 10 40 34Z" fill={NAVY} />
      <circle cx="196" cy="80" r="21" fill="#dba577" />
      <path d="M175 78c-2-19 9-28 21-28s23 9 21 28c-8-10-32-12-42 0Z" fill="#3a2a24" />
      <path d="M173 82c-3-24 9-36 23-36s26 12 23 36" stroke={NAVY} strokeWidth="4" />
      <rect x="168" y="75" width="10" height="17" rx="5" fill={GOLD} stroke={NAVY} strokeWidth="2.5" />
      <rect x="214" y="75" width="10" height="17" rx="5" fill={GOLD} stroke={NAVY} strokeWidth="2.5" />
      <path d="M173 92c1 8 7 10 15 10" stroke={NAVY} strokeWidth="3" />
      <path d="M189 91c4 3 10 3 14 0" stroke={NAVY} strokeWidth="2.5" />
      <g className="feat-pop" style={after(0.9)}>
        <path d="M118 14h42c5 0 8 3 8 8v12c0 5-3 8-8 8h-2l4 10-14-10h-30c-5 0-8-3-8-8V22c0-5 3-8 8-8Z" fill="#fff" stroke={NAVY} strokeWidth="3" />
        <path d="m131 28 6 6 11-12" stroke={GREEN} strokeWidth="4" />
      </g>
    </Scene>
  );
}

const STAR = "M0 -12 3.1 -4.2 11.4 -3.7 4.9 1.6 7.1 9.7 0 5.2 -7.1 9.7 -4.9 1.6 -11.4 -3.7 -3.1 -4.2Z";

/** Evaluasi dan Pemeliharaan: the return is rated star by star, then the wrench gets to work. */
export function CareScene() {
  return (
    <Scene>
      <rect x="46" y="16" width="102" height="112" rx="9" fill="#fff" stroke={NAVY} strokeWidth="4" />
      <rect x="76" y="8" width="42" height="17" rx="6" fill={GOLD} stroke={NAVY} strokeWidth="3" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${64 + i * 22} 49) scale(0.8)`}>
          <path d={STAR} fill={MIST} />
          <path className="feat-pop" style={after(i * 0.25)} d={STAR} fill="#d9a92f" />
        </g>
      ))}
      {[74, 92, 110].map((y, i) => (
        <g key={y}>
          <rect x="59" y={y - 6} width="12" height="12" rx="3" stroke={NAVY} strokeWidth="2.5" />
          <path className="feat-pop" style={after(1.1 + i * 0.25)} d={`m61.5 ${y} 3 3 5-6`} stroke={GREEN} strokeWidth="3" />
          <path d={`M80 ${y}h${[50, 38, 46][i]}`} stroke={MIST} strokeWidth="5" />
        </g>
      ))}
      <g className="feat-spin feat-slow" style={{ transformOrigin: "200px 82px" }}>
        <circle cx="200" cy="82" r="27" stroke={NAVY} strokeWidth="13" />
        <circle cx="200" cy="82" r="38" stroke={NAVY} strokeWidth="11" strokeLinecap="butt" strokeDasharray="14.92 14.92" />
      </g>
      <g className="feat-wrench" style={{ transformOrigin: "200px 82px" }}>
        <path d="M200 82 230 36" stroke="#fff" strokeWidth="18" />
        <path d="M200 82 230 36" stroke={GOLD} strokeWidth="11" />
        <path d="M223 32c-3-10 4-20 14-21l-2 12 8 5 10-7c3 10-4 21-14 21-8 1-14-3-16-10Z" fill={GOLD} stroke="#fff" strokeWidth="3" />
        <circle cx="200" cy="82" r="11" fill={GOLD} stroke="#fff" strokeWidth="3" />
        <circle cx="200" cy="82" r="4" fill={NAVY} />
      </g>
    </Scene>
  );
}

/** Pengaduan Internal: a complaint drops into the box, the identity stays locked and the follow-up is ticked off. */
export function ComplaintScene() {
  return (
    <Scene>
      <g className="feat-drop">
        <rect x="54" y="12" width="56" height="62" rx="6" fill="#fff" stroke={NAVY} strokeWidth="4" />
        <path d="M65 27h34M65 38h34M65 49h22" stroke={MIST} strokeWidth="5" />
      </g>
      <path d="M36 66h92v54c0 5-3 8-8 8H44c-5 0-8-3-8-8Z" fill={NAVY} />
      <path d="M30 60h104v14H30Z" fill={GOLD} stroke={NAVY} strokeWidth="4" />
      <path d="M60 67h44" stroke={NAVY} strokeWidth="5" />
      <path d="M66 92h32v14H82l-8 8v-8h-8Z" fill={GOLD} />
      <path d="M176 48V36c0-22 32-22 32 0v12" stroke={NAVY} strokeWidth="7" />
      <rect x="164" y="46" width="56" height="42" rx="8" fill={GOLD} stroke={NAVY} strokeWidth="4" />
      <circle cx="192" cy="63" r="5" fill={NAVY} />
      <path d="M192 65v10" stroke={NAVY} strokeWidth="5" />
      <path d="M160 112h64" stroke={NAVY} strokeWidth="4" />
      {[160, 192, 224].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="112" r="10" fill="#fff" stroke={NAVY} strokeWidth="3" />
          <Check x={x} y={112} delay={0.8 + i * 0.5} />
        </g>
      ))}
    </Scene>
  );
}

/** Pusat Bantuan: a question comes in, someone types, and the answer appears. */
export function HelpScene() {
  return (
    <Scene>
      <g className="feat-pop">
        <path d="M46 16h58c7 0 12 5 12 12v28c0 7-5 12-12 12H70L54 82V68h-8c-7 0-12-5-12-12V28c0-7 5-12 12-12Z" fill={GOLD} stroke={NAVY} strokeWidth="4" />
        <path d="M66 35c0-12 19-12 19 0 0 7-9 7-9 14" stroke={NAVY} strokeWidth="5" />
        <path d="M76 58v.1" stroke={NAVY} strokeWidth="6" />
      </g>
      <path d="M134 50h100c7 0 12 5 12 12v38c0 7-5 12-12 12h-6v16l-18-16h-76c-7 0-12-5-12-12V62c0-7 5-12 12-12Z" fill="#fff" stroke={NAVY} strokeWidth="4" />
      <g className="feat-typing">
        {[166, 184, 202].map((x, i) => <circle key={x} className="feat-hop" style={after(i * 0.15)} cx={x} cy="81" r="5" fill={NAVY} />)}
      </g>
      <g className="feat-answer">
        <path d="M140 69h62M140 82h48M140 95h56" stroke={MIST} strokeWidth="6" />
        <circle cx="224" cy="82" r="13" fill={GREEN} />
        <path d="m218 82 4 5 8-9" stroke="#fff" strokeWidth="3.5" />
      </g>
    </Scene>
  );
}
