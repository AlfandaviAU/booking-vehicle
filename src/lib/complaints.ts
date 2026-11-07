import "server-only";
import { get } from "@vercel/blob";
import { and, asc, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { db, complaintEvents, complaintFiles, complaints } from "@/db";
import { sign } from "./crypto-cookie";
import type { ComplaintStatus } from "./constants";

/** Every upload of a user lives under this folder; the token route and the submit action both enforce it. */
export function uploadPrefix(email: string) {
  return `pengaduan/${sign(`upload:${email.toLowerCase()}`).slice(0, 20)}/`;
}

export async function listMyComplaints(email: string) {
  return db.select().from(complaints).where(eq(complaints.email, email)).orderBy(desc(complaints.createdAt)).limit(200);
}

export async function getComplaintByCode(code: string) {
  const [c] = await db.select().from(complaints).where(eq(complaints.code, code.toUpperCase()));
  return c ?? null;
}

export async function getComplaintById(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [c] = await db.select().from(complaints).where(eq(complaints.id, id));
  return c ?? null;
}

export async function complaintDetail(id: string) {
  const [files, events] = await Promise.all([
    db.select().from(complaintFiles).where(eq(complaintFiles.complaintId, id)).orderBy(asc(complaintFiles.id)),
    db.select().from(complaintEvents).where(eq(complaintEvents.complaintId, id)).orderBy(asc(complaintEvents.createdAt), asc(complaintEvents.id)),
  ]);
  return { files, events };
}

export async function adminListComplaints(filter: { status?: ComplaintStatus | "semua"; q?: string }) {
  const conds: SQL[] = [];
  if (filter.status && filter.status !== "semua") conds.push(eq(complaints.status, filter.status));
  if (filter.q) {
    const like = `%${filter.q}%`;
    conds.push(
      or(ilike(complaints.code, like), ilike(complaints.subject, like), ilike(complaints.description, like), ilike(complaints.location, like))!,
    );
  }
  return db
    .select()
    .from(complaints)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(eq(complaints.status, "diterima")), desc(complaints.createdAt))
    .limit(500);
}

export async function countComplaintsByStatus() {
  const rows = await db.select({ status: complaints.status, n: count() }).from(complaints).groupBy(complaints.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<ComplaintStatus, number>>;
}

export async function getComplaintFile(fileId: number) {
  if (!Number.isInteger(fileId) || fileId < 1) return null;
  const [row] = await db
    .select({ file: complaintFiles, complaint: complaints })
    .from(complaintFiles)
    .innerJoin(complaints, eq(complaintFiles.complaintId, complaints.id))
    .where(eq(complaintFiles.id, fileId));
  return row ?? null;
}

/** Streams a private attachment. Call only after checking who may see it. */
export async function streamFile(file: { pathname: string; filename: string; contentType: string }, download: boolean) {
  const res = await get(file.pathname, { access: "private" });
  if (!res || res.statusCode !== 200) return new Response("Not found", { status: 404 });
  const name = file.filename.replace(/[^\w.\- ()]/g, "_");
  return new Response(res.stream, {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${name}"; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    },
  });
}
