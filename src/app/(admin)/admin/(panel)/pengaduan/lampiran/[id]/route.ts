import { getAdmin } from "@/lib/auth";
import { getComplaintFile, streamFile } from "@/lib/complaints";

/** Admin opens any complaint attachment. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdmin())) return new Response("Not found", { status: 404 });
  const row = await getComplaintFile(Number((await ctx.params).id));
  if (!row) return new Response("Not found", { status: 404 });
  return streamFile(row.file, new URL(req.url).searchParams.has("unduh"));
}
