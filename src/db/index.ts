import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

function client() {
  // Connection is lazy: a missing DATABASE_URL only fails when a query runs.
  const url = process.env.DATABASE_URL ?? "postgres://DATABASE_URL-belum-diatur@localhost:1/none";
  // Reuse one pool across hot reloads in dev.
  globalForDb.pg ??= postgres(url, { max: 10, prepare: false });
  return globalForDb.pg;
}

export const db = drizzle({ client: client(), schema });
export * from "./schema";
