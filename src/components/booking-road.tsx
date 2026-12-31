"use client";

import { useState } from "react";
import { CalendarCheck, CircleCheckBig, MapPin, Pause, Play } from "lucide-react";
import { cn } from "./ui";

const STOPS = [
  { icon: CalendarCheck, label: "Pilih jadwal", at: "left-[16%]", lit: "road-lit-1" },
  { icon: CircleCheckBig, label: "Disetujui", at: "left-1/2", lit: "road-lit-2" },
  { icon: MapPin, label: "Berangkat", at: "left-[84%]", lit: "road-lit-3" },
];

/**
 * Landing page scene: a car drives through the steps of a booking and lights each one up. The motion is in
 * globals.css (road-*); with reduced motion the car stands still at the last step. Decorative, so hidden from
 * screen readers except for the pause button.
 */
export function BookingRoad() {
  const [paused, setPaused] = useState(false);
  return (
    <div className={cn("road relative h-36", paused && "road-paused")}>
      <div aria-hidden>
        {STOPS.map(({ icon: Icon, label, at, lit }) => (
          <div key={label} className={cn("absolute top-0 flex -translate-x-1/2 flex-col items-center gap-1.5", at)}>
            <span className="relative grid size-11 place-items-center rounded-full bg-white/10 text-white/70">
              <Icon className="size-5" />
              <span className={cn("absolute inset-0 grid place-items-center rounded-full bg-gold text-brand", lit)}><Icon className="size-5" /></span>
            </span>
            <span className="text-xs font-semibold whitespace-nowrap text-white/85">{label}</span>
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 h-3 overflow-hidden rounded-full bg-white/10">
          <div className="mt-[5px] h-0.5 bg-[repeating-linear-gradient(90deg,var(--color-gold)_0_18px,transparent_18px_36px)] opacity-70" />
        </div>
        <div className="absolute inset-x-0 bottom-1.5 h-14 overflow-hidden">
          <div className="road-car absolute bottom-0 left-0 w-28"><Car /></div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        aria-label={paused ? "Putar animasi" : "Jeda animasi"}
        className="absolute -top-1 right-0 grid size-11 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-gold motion-reduce:hidden max-sm:-top-12"
      >
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
      </button>
    </div>
  );
}

function Car() {
  return (
    <svg viewBox="0 0 112 50" className="block w-full">
      <path d="M5 38V25c0-3 2-5 5-6l5-1 9-11c2-2 4-3 7-3h32c3 0 6 1 8 3l13 11 17 4c4 1 7 4 7 8v5c0 2-1 3-3 3H8c-2 0-3-1-3-3Z" fill="#fff" />
      <path d="M22 18l7-9c1-1 2-2 4-2h10v11H22Zm25-11h15c2 0 4 1 5 2l10 9H47V7Z" fill="#26356a" />
      <path d="M5 28h103" stroke="#e2c574" strokeWidth="3" />
      <path d="M102 24l6 2v3h-7Z" fill="#f7f0dd" />
      <path d="M5 23h4v5H5Z" fill="#e11d48" />
      {[28, 86].map((x) => (
        <g key={x}>
          <circle cx={x} cy="39" r="11" fill="#1a2445" />
          <g className="road-wheel">
            <circle cx={x} cy="39" r="9" fill="#0b1022" />
            <circle cx={x} cy="39" r="5" fill="#c5ccdc" />
            <path d={`M${x - 5} 39h10M${x} 34v10`} stroke="#0b1022" strokeWidth="1.5" />
          </g>
        </g>
      ))}
    </svg>
  );
}
