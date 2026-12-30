import { Bike, CarFront } from "lucide-react";
import { cn } from "./ui";

/** Photo of a vehicle, or a plain silhouette while it has none. Served through a signed-in route, so not next/image. */
export function VehiclePhoto({ vehicle: v, admin, className }: { vehicle: { id: number; name: string; kind: string; photoAt: Date | null }; admin?: boolean; className?: string }) {
  const Icon = v.kind === "motor" ? Bike : CarFront;
  if (!v.photoAt) return <span className={cn("grid shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400", className)} aria-hidden><Icon className="size-6" /></span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${admin ? "/admin" : ""}/foto-kendaraan/${v.id}?v=${v.photoAt.getTime()}`} alt={v.name} loading="lazy" decoding="async" className={cn("shrink-0 rounded-xl bg-slate-100 object-cover", className)} />;
}
