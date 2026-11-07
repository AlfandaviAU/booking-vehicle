import type { Metadata } from "next";
import { RequestPage } from "@/components/request-page";

export const metadata: Metadata = {
  title: "Peminjaman Kendaraan Dinas",
};

export default function Page({ searchParams }: PageProps<"/kendaraan/ajukan">) {
  return <RequestPage searchParams={searchParams as Promise<{ id?: string }>} />;
}
