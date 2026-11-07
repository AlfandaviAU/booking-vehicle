/** Seed default vehicles & meeting rooms (idempotent). Run: pnpm db:seed */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { resources } from "../src/db/schema";

const client = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
const db = drizzle({ client });

const defaults = [
  { type: "kendaraan", name: "Toyota Innova", detail: "DK 1001 VP", capacity: 7, color: "#2563eb" },
  { type: "kendaraan", name: "Toyota Avanza", detail: "DK 1002 VP", capacity: 7, color: "#059669" },
  { type: "kendaraan", name: "Mitsubishi L300", detail: "DK 1003 VP", capacity: 3, color: "#d97706" },
  { type: "ruangan", name: "Ruang Rapat Utama", detail: "Lantai 2", capacity: 40, color: "#7c3aed" },
  { type: "ruangan", name: "Ruang Rapat Kecil", detail: "Lantai 1", capacity: 12, color: "#0891b2" },
  { type: "ruangan", name: "Aula Lelang", detail: "Lantai 1", capacity: 80, color: "#db2777" },
] as const;

const existing = await db.select().from(resources);
if (existing.length) {
  console.log(`Sudah ada ${existing.length} data, seed dilewati.`);
} else {
  await db.insert(resources).values([...defaults]);
  console.log(`Ditambahkan ${defaults.length} kendaraan/ruangan contoh. Ubah di /admin/sumber-daya.`);
}
await client.end();
