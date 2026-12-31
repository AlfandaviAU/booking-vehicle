import { getAdmin } from "@/lib/auth";
import { photoResponse } from "@/lib/vehicle-photo";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await getAdmin())) return new Response("Not found", { status: 404 });
  return photoResponse((await ctx.params).id);
}
