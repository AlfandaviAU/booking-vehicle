import type { Metadata } from "next";
import { SchedulePage } from "@/components/schedule-page";

export const metadata: Metadata = { title: "Jadwal Kendaraan" };

export default function Page({ searchParams }: PageProps<"/kendaraan">) {
  return <SchedulePage type="kendaraan" searchParams={searchParams as Promise<{ bulan?: string }>} />;
}
