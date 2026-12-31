import Image from "next/image";
import logo from "@/assets/logo-kemenkeu-djkn.png";
import { APP_NAME, OFFICE_NAME } from "@/lib/constants";
import { cn } from "./ui";

/** Kemenkeu and DJKN logo on a transparent background; set its height with className. */
export function BrandLogo({ className = "h-9", priority }: { className?: string; priority?: boolean }) {
  return <Image src={logo} alt="Logo Kementerian Keuangan dan DJKN" sizes="200px" className={cn("w-auto max-w-none shrink-0", className)} priority={priority} />;
}

/** Logo with the portal name under it. */
export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-3", className ?? "items-start")}>
      <BrandLogo />
      <div className="leading-tight">
        <p className={cn("text-[17px] font-bold tracking-tight", light && "text-white")}>{APP_NAME}</p>
        <p className={cn("text-xs", light ? "text-white/75" : "text-slate-500")}>{OFFICE_NAME}</p>
      </div>
    </div>
  );
}
