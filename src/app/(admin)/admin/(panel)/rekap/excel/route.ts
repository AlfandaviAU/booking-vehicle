import { getAdmin } from "@/lib/auth";
import { buildRecap, parseRecapFilter } from "@/lib/rekap";
import { recapWorkbook } from "@/lib/rekap-excel";

/** GET /admin/rekap/excel?dari=&sampai=&kendaraan= → .xlsx (admin only; others get a plain 404). */
export async function GET(req: Request) {
  if (!(await getAdmin())) return new Response("Not found", { status: 404 });
  const filter = parseRecapFilter(Object.fromEntries(new URL(req.url).searchParams));
  const recap = await buildRecap(filter);
  const file = await recapWorkbook(recap, filter);
  const name = `Rekap-Peminjaman-Kendaraan_${filter.from}_sd_${filter.to}.xlsx`;
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
