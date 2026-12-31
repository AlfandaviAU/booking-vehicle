"use client";

import { useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "./ui";

/** One car, 150 x 62, facing right; `wheels` are the x positions of its wheels. */
function DrivingCar({ className, wheels, children }: { className?: string; wheels: number[]; children: ReactNode }) {
  return (
    <div aria-hidden className={cn("fleet-car absolute inset-x-0 bottom-2", className)}>
      <svg viewBox="0 0 150 62" className="ml-5 block w-38" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g className="fleet-body">{children}</g>
        {wheels.map((x) => (
          <g key={x}>
            <circle cx={x} cy="48" r="13" fill="#1a2445" />
            <g className="fleet-wheel">
              <circle cx={x} cy="49" r="11" fill="#0b1022" />
              <circle cx={x} cy="49" r="7" fill="#c5ccdc" />
              <path d={`M${x - 7} 49h14M${x} 42v14`} stroke="#0b1022" strokeWidth="1.8" />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Beranda hero: a silver Innova and a black Panther drive from left to right. The motion is in globals.css (fleet-*). */
export function FleetDrive() {
  const [paused, setPaused] = useState(false);
  return (
    <div className={cn("relative h-20 overflow-hidden", paused && "fleet-paused")}>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-5 border-t border-white/25 bg-black/25" />
      <div aria-hidden className="fleet-lane absolute bottom-2 left-0 h-0.5 w-full" />
      <DrivingCar className="innova" wheels={[33, 115]}>
        {/* tall MPV body: upright tail, long roof, short sloping bonnet */}
        <path d="M6 48V25c0-3 1-5 2-7l5-10c1-3 4-4 7-4h58c5 0 9 1 13 4l21 15 25 5c6 1 9 5 9 10v7c0 2-2 4-4 4H10c-2 0-4-1-4-1Z" fill="#cdd3dd" />
        <path d="M24 3h50" stroke="#8892ab" strokeWidth="2.5" />
        <path d="M13 22l5-10c1-2 2-3 4-3h12v13Zm25-13h23v13H38Zm27 0h13c4 0 7 1 10 3l15 10H65Z" fill="#26356a" />
        <path d="M36 25v20M63 25v20M96 25v14" stroke="#8892ab" strokeWidth="1.2" />
        <path d="M52 29h6m23 0h6" stroke="#8892ab" strokeWidth="2" />
        <path d="M7 36h134" stroke="#8892ab" strokeWidth="2.5" />
        <path d="M127 28l10 3c2 1 3 2 3 4h-9c-3 0-5-3-4-7Z" fill="#f7e7b4" />
        <path d="M6 22h4v11H6Z" fill="#e11d48" />
        <path d="M98 20c0-3 6-3 6 0v3h-6Z" fill="#cdd3dd" stroke="#8892ab" />
        <path d="M136 43h9" stroke="#8892ab" strokeWidth="3" />
      </DrivingCar>
      {/* Without motion the cars stand in a row. */}
      <DrivingCar className="panther motion-reduce:left-40" wheels={[32, 117]}>
        {/* boxy older MPV: flat roof, upright glass, separate bonnet, side steps */}
        <path d="M5 46V22c0-3 1-5 2-7l3-8c1-2 3-3 6-3h66c4 0 6 1 8 4l10 15 30 3c6 1 10 4 10 9v9c0 2-2 3-4 3H9c-2 0-4 0-4-1Z" fill="#090a0e" stroke="#c5ccdc" strokeWidth="1.8" />
        <path d="M13 20l3-9c0-2 1-3 3-3h14v12Zm23-12h22v12H36Zm25 0h18c3 0 5 1 6 3l6 9H61Z" fill="#7f92c4" />
        <path d="M34 23v19M60 23v19M93 24v12" stroke="#5d6880" strokeWidth="1.2" />
        <path d="M49 27h6m22 0h6" stroke="#c5ccdc" strokeWidth="2" />
        <path d="M6 33h126" stroke="#e2c574" strokeWidth="2" />
        <path d="M48 50h52" stroke="#8892ab" strokeWidth="3" />
        <rect x="131" y="27" width="8" height="8" rx="2" fill="#f7e7b4" />
        <path d="M7 24v8" stroke="#e11d48" strokeWidth="4" />
        <path d="M97 18c0-3 6-3 6 0v3h-6Z" fill="#090a0e" stroke="#c5ccdc" />
        <path d="M134 43h9" stroke="#c5ccdc" strokeWidth="3.5" />
      </DrivingCar>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        aria-label={paused ? "Putar animasi" : "Jeda animasi"}
        className="absolute top-0 right-2 grid size-11 place-items-center rounded-full text-white/70 hover:text-white motion-reduce:hidden"
      >
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
      </button>
    </div>
  );
}
