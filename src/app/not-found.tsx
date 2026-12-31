import Link from "next/link";
import { Logo } from "@/components/logo";

/**
 * The only 404 page. Keep it that way: unknown URLs and notFound() (e.g. from requireAdmin) must
 * look identical, so don't add another not-found.tsx inside a route group.
 */
export default function NotFound() {
  return (
    <main id="konten" className="grid min-h-dvh place-items-center px-5 py-16 text-center">
      <div>
        <Logo className="items-center" />
        <p className="mt-12 text-6xl font-bold tracking-tight">404</p>
        <h1 className="mt-3 text-xl font-bold">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-slate-600">Periksa kembali alamat yang Anda buka.</p>
        <Link href="/beranda" className="mt-8 inline-flex min-h-11 items-center rounded-xl bg-brand px-5 font-semibold text-white hover:bg-brand-800">
          Kembali ke beranda
        </Link>
      </div>
    </main>
  );
}
