"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, CircleCheckBig, MapPin, Pause, Play } from "lucide-react";
import { CarShape } from "./car-shape";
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
  // On <html>, so the button also pauses the other looping animations of the page (service-scenes.tsx).
  useEffect(() => {
    document.documentElement.classList.toggle("animations-paused", paused);
    return () => document.documentElement.classList.remove("animations-paused");
  }, [paused]);
  return (
    <div className="road relative h-36">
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
          <div className="road-car absolute bottom-0 left-0 w-28"><svg viewBox="0 0 112 50" className="block w-full"><CarShape /></svg></div>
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
