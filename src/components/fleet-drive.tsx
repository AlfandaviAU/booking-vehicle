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

/** Beranda hero: an Innova, Avanza Veloz, New Rush and Panther drive from left to right. The motion is in globals.css (fleet-*). */
export function FleetDrive() {
  const [paused, setPaused] = useState(false);
  return (
    <div className={cn("relative h-20 overflow-hidden", paused && "fleet-paused")}>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-5 border-t border-white/25 bg-black/25" />
      <div aria-hidden className="fleet-lane absolute bottom-2 left-0 h-0.5 w-full" />
      <DrivingCar className="innova" wheels={[33, 115]}>
        {/* tall MPV body: upright tail, long roof, short sloping bonnet */}
        <path d="M6 48V25c0-3 1-5 2-7l5-10c1-3 4-4 7-4h58c5 0 9 1 13 4l21 15 25 5c6 1 9 5 9 10v7c0 2-2 4-4 4H10c-2 0-4-1-4-1Z" fill="#fff" />
        <path d="M24 3h50" stroke="#c5ccdc" strokeWidth="2.5" />
        <path d="M13 22l5-10c1-2 2-3 4-3h12v13Zm25-13h23v13H38Zm27 0h13c4 0 7 1 10 3l15 10H65Z" fill="#26356a" />
        <path d="M36 25v20M63 25v20M96 25v14" stroke="#c5ccdc" strokeWidth="1.2" />
        <path d="M52 29h6m23 0h6" stroke="#8892ab" strokeWidth="2" />
        <path d="M7 36h134" stroke="#e2c574" strokeWidth="2.5" />
        <path d="M127 28l10 3c2 1 3 2 3 4h-9c-3 0-5-3-4-7Z" fill="#f7e7b4" />
        <path d="M6 22h4v11H6Z" fill="#e11d48" />
        <path d="M98 20c0-3 6-3 6 0v3h-6Z" fill="#fff" stroke="#c5ccdc" />
        <path d="M136 43h9" stroke="#8892ab" strokeWidth="3" />
      </DrivingCar>
      {/* Without motion the cars stand in a row. */}
      <DrivingCar className="veloz motion-reduce:left-40" wheels={[31, 116]}>
        {/* lower and sportier: raked windscreen, dark floating roof end, light bar at the back */}
        <path d="M6 48V28c0-4 2-6 5-8l9-9c2-3 5-4 8-4h48c6 0 10 1 14 4l19 14 27 5c6 1 9 4 9 9v7c0 2-2 4-4 4H10c-2 0-4-1-4-2Z" fill="#aeb8cb" />
        <path d="M18 13l3-3c2-2 4-3 7-3h48c6 0 10 1 14 4l2 2Z" fill="#0b1022" />
        <path d="M30 4h42" stroke="#0b1022" strokeWidth="2" />
        <path d="M14 24l8-9c1-1 2-2 4-2h10v12H16Zm25-11h23v12H39Zm26 0h11c4 0 7 1 10 3l13 9H65Z" fill="#26356a" />
        <path d="M37 27v19M63 27v19M97 28v11" stroke="#7d889f" strokeWidth="1.2" />
        <path d="M52 31h6m23 0h6" stroke="#5d6880" strokeWidth="2" />
        <path d="M10 35c40 3 80 0 118-3" stroke="#7d889f" strokeWidth="1.5" />
        <path d="M44 48h60" stroke="#0b1022" strokeWidth="4" />
        <path d="M124 30l17 4c1 1 2 1 2 2h-13c-4 0-6-2-6-6Z" fill="#f7e7b4" />
        <path d="M6 28h13" stroke="#e11d48" strokeWidth="4" />
        <path d="M99 23c0-3 6-3 6 0v3h-6Z" fill="#0b1022" />
        <path d="M133 43h11" stroke="#0b1022" strokeWidth="4" />
      </DrivingCar>
      <DrivingCar className="rush motion-reduce:left-80" wheels={[33, 113]}>
        {/* short SUV: high body, black cladding, spare wheel on the tailgate */}
        <rect x="1" y="20" width="7" height="20" rx="3" fill="#0b1022" stroke="#c5ccdc" strokeWidth="1.5" />
        <path d="M8 46V24c0-3 1-5 2-7l4-9c1-3 4-4 7-4h52c5 0 8 1 11 4l16 14 27 4c7 1 11 5 11 10v8c0 2-2 3-4 3H12c-2 0-4 0-4-1Z" fill="#8f1d2c" stroke="#d98a94" strokeWidth="1.5" />
        <path d="M22 2h48" stroke="#c5ccdc" strokeWidth="2.5" />
        <path d="M16 21l4-10c1-2 2-3 4-3h10v13Zm21-13h23v13H37Zm26 0h9c4 0 6 1 9 3l12 10H63Z" fill="#26356a" />
        <path d="M35 24v18M61 24v18M94 24v12" stroke="#5e101c" strokeWidth="1.2" />
        <path d="M50 28h6m22 0h6" stroke="#5e101c" strokeWidth="2" />
        <path d="M9 43h128" stroke="#0b1022" strokeWidth="5" />
        <path d="M121 27l14 4c1 1 2 1 2 3h-11c-4 0-6-3-5-7Z" fill="#f7e7b4" />
        <path d="M11 24v9" stroke="#fb7185" strokeWidth="3.5" />
        <path d="M96 19c0-3 6-3 6 0v3h-6Z" fill="#8f1d2c" stroke="#d98a94" />
      </DrivingCar>
      <DrivingCar className="panther motion-reduce:left-[30rem]" wheels={[32, 117]}>
        {/* boxy older MPV: flat roof, upright glass, separate bonnet, side steps */}
        <path d="M5 46V22c0-3 1-5 2-7l3-8c1-2 3-3 6-3h66c4 0 6 1 8 4l10 15 30 3c6 1 10 4 10 9v9c0 2-2 3-4 3H9c-2 0-4 0-4-1Z" fill="#1b1f2a" stroke="#c5ccdc" strokeWidth="1.8" />
        <path d="M13 20l3-9c0-2 1-3 3-3h14v12Zm23-12h22v12H36Zm25 0h18c3 0 5 1 6 3l6 9H61Z" fill="#7f92c4" />
        <path d="M34 23v19M60 23v19M93 24v12" stroke="#5d6880" strokeWidth="1.2" />
        <path d="M49 27h6m22 0h6" stroke="#c5ccdc" strokeWidth="2" />
        <path d="M6 33h126" stroke="#e2c574" strokeWidth="2" />
        <path d="M48 50h52" stroke="#8892ab" strokeWidth="3" />
        <rect x="131" y="27" width="8" height="8" rx="2" fill="#f7e7b4" />
        <path d="M7 24v8" stroke="#e11d48" strokeWidth="4" />
        <path d="M97 18c0-3 6-3 6 0v3h-6Z" fill="#1b1f2a" stroke="#c5ccdc" />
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
