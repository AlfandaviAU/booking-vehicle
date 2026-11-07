import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getUser } from "@/lib/auth";
import { ALLOWED_FILE_TYPES, MAX_FILE_MB } from "@/lib/constants";
import { uploadPrefix } from "@/lib/complaints";
import { rateLimit } from "@/lib/security";

/**
 * Issues short-lived client tokens so the browser uploads complaint attachments
 * straight to the private Blob store (no 4.5 MB function body limit).
 * Uploads are only allowed into the signed-in user's own folder.
 */
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(uploadPrefix(user.email)) || pathname.includes(".."))
          throw new Error("Lokasi unggah tidak valid.");
        const limit = await rateLimit("upload", user.email, 60, 3600);
        if (!limit.ok) throw new Error(`Terlalu banyak unggahan. Coba lagi dalam ${limit.retryAfterMin} menit.`);
        return {
          allowedContentTypes: ALLOWED_FILE_TYPES,
          maximumSizeInBytes: MAX_FILE_MB * 1024 * 1024,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60_000,
        };
      },
    });
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Gagal mengunggah." }, { status: 400 });
  }
}
