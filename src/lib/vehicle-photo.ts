import "server-only";
import { eq } from "drizzle-orm";
import { db, resourcePhotos } from "@/db";

export const MAX_PHOTO_BYTES = 800 * 1024;

/** Image type from the file's own first bytes; the name and declared type can't be trusted. */
export function sniffImage(b: Buffer) {
  if (b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.toString("latin1", 1, 4) === "PNG" && b[0] === 0x89) return "image/png";
  return null;
}

/** The caller checks the session first. Links carry ?v=<photoAt>, so a new photo gets a new address. */
export async function photoResponse(id: string) {
  const [photo] = /^\d{1,9}$/.test(id) ? await db.select().from(resourcePhotos).where(eq(resourcePhotos.resourceId, Number(id))) : [];
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(photo.data), { headers: { "Content-Type": photo.mime, "Cache-Control": "private, max-age=31536000, immutable" } });
}
