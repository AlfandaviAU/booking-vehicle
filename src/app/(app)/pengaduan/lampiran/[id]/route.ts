import { getUser } from "@/lib/auth";
import { getComplaintFile, streamFile } from "@/lib/complaints";

/** Reporter opens their own attachment. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  const row = await getComplaintFile(Number((await ctx.params).id));
  if (!user || !row || row.complaint.email !== user.email) return new Response("Not found", { status: 404 });
  return streamFile(row.file, new URL(req.url).searchParams.has("unduh"));
}
