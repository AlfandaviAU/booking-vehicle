import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { Car } from "lucide-react";
import { UserMenu } from "@/components/user-menu";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Layanan Internal Subbagian Umum — KPKNL Singaraja",
    template: "%s — KPKNL Singaraja",
  },
  description:
    "Layanan internal KPKNL Singaraja: peminjaman kendaraan dinas operasional dan pengaduan internal.",
};


export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1e3a8a",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={geist.variable}>
      <body className="flex min-h-dvh flex-col bg-slate-50 font-sans text-slate-900 antialiased [--header-h:64px]">
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-blue-900 focus:shadow-lg"
        >
          Langsung ke konten
        </a>
        <header className="sticky top-0 z-30 h-[var(--header-h)] border-b border-blue-950/20 bg-blue-900 text-white">
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4">
            <Link href="/" className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-lg bg-amber-400 text-blue-950">
                <Car className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-sm font-bold">Layanan Internal</span>
                <span className="block truncate text-xs text-blue-200">Subbagian Umum KPKNL Singaraja</span>
              </span>
            </Link>
            <nav aria-label="Navigasi" className="flex items-center justify-end">
              <Suspense>
                <UserMenu />
              </Suspense>
            </nav>
          </div>
        </header>
        <main id="konten" className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6 sm:py-8">{children}</main>
        <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
          Subbagian Umum KPKNL Singaraja · Semua waktu dalam WIB
        </footer>
      </body>
    </html>
  );
}
