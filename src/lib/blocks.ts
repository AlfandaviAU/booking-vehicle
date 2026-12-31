import "server-only";
import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { bookings, type db, type Resource } from "@/db";
import { findConflicts } from "./data";
import { logEvent } from "./security";
import { formatRange } from "./time";

type Tx = Pick<typeof db, "execute" | "select" | "insert">;

/** Expected clash with another schedule; its message is shown to the admin. */
export class Conflict extends Error {}

/** Serialize all writes that touch one vehicle or driver, so two approvals can't double-book it. */
export const lockResource = (tx: Pick<Tx, "execute">, id: number) => tx.execute(sql`select pg_advisory_xact_lock(${id}::bigint)`);
export const lockDriver = (tx: Pick<Tx, "execute">, id: number) => tx.execute(sql`select pg_advisory_xact_lock(2, ${id}::int)`);

/** Marks a vehicle "Tidak tersedia" for a period. Throws Conflict when an approved trip is in the way. */
export async function insertBlock(
  tx: Tx,
  p: { resource: Resource; reason: string; notes: string | null; startAt: Date; endAt: Date; actor: string },
) {
  const { resource, startAt, endAt } = p;
  await lockResource(tx, resource.id);
  const [c] = await findConflicts(resource.id, startAt, endAt, undefined, tx);
  if (c)
    throw new Conflict(
      `Sudah ada jadwal disetujui ${c.code} (${c.employeeName}) pada ${formatRange(c.startAt, c.endAt)}. Batalkan/alihkan jadwal tersebut terlebih dahulu.`,
    );
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const rnd = Array.from(randomBytes(4), (b) => alphabet[b % alphabet.length]).join("");
  const [row] = await tx
    .insert(bookings)
    .values({
      code: `BLK-${startAt.toISOString().slice(2, 7).replace("-", "")}-${rnd}`,
      type: resource.type,
      resourceId: resource.id,
      requestedResourceId: resource.id,
      email: "-",
      employeeName: "Subbagian Umum",
      unit: "Subbagian Umum",
      activity: p.reason,
      participants: 0,
      notes: p.notes,
      startAt,
      endAt,
      status: "disetujui",
      isBlock: true,
      decidedAt: new Date(),
    })
    .returning();
  await logEvent(row.id, "diblokir", p.actor, p.reason, tx);
  return row;
}
