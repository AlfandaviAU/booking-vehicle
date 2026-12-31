import Image from "next/image";
import logo from "@/assets/logo-kemenkeu-djkn.png";
import { APP_NAME, OFFICE_NAME } from "@/lib/constants";
import { cn } from "./ui";

/** Kemenkeu and DJKN logo on a transparent background; set its height with className. */
export function BrandLogo({ className = "h-9", priority }: { className?: string; priority?: boolean }) {
  return <Image src={logo} alt="Logo Kementerian Keuangan dan DJKN" sizes="200px" className={cn("w-auto max-w-none shrink-0", className)} priority={priority} />;
}

const GATE = "M29.5 7 21.5 55H4V50H8V42L4 39V35.5H13V28.5L9 25.5V22H18V17Q26 15.5 29.5 7Z";

/** MANDARA RAJA logo: a candi bentar with a road through it. `light` is for dark backgrounds. The app icons use the same shape. */
export function AppMark({ className = "size-10", light }: { className?: string; light?: boolean }) {
  return (
    <svg viewBox="4 7 56 48" className={cn("shrink-0", className)} aria-hidden>
      <g fill={light ? "#e2c574" : "#1a2445"}>
        <path d={GATE} />
        <path d={GATE} transform="matrix(-1 0 0 1 64 0)" />
      </g>
      <path d="M31 19h2l6.3 36H24.7Z" fill={light ? "#fff" : "#e2c574"} />
      <path d="M32 25v3.5M32 33v5M32 43v7" stroke="#1a2445" strokeWidth="1.8" />
    </svg>
  );
}

/** Kemenkeu and DJKN logo with the portal's own logo and name under it. */
export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-3", className ?? "items-start")}>
      <BrandLogo />
      <div className="flex items-center gap-2.5 leading-tight">
        <AppMark light={light} />
        <div>
          <p className={cn("text-[17px] font-bold tracking-tight", light && "text-white")}>{APP_NAME}</p>
          <p className={cn("text-xs", light ? "text-white/75" : "text-slate-500")}>{OFFICE_NAME}</p>
        </div>
      </div>
    </div>
  );
}
