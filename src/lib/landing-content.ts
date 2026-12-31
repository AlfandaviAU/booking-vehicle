import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { db, siteContent } from "@/db";
import { FAQ_MAX, LANDING_DEFAULTS, LINE_MAX, TEXT_MAX, type Landing } from "./landing";

export const LANDING_KEY = "landing";
export const LANDING_TAG = "landing";

const required = (max: number) => z.string().trim().min(1, "Wajib diisi").max(max, `Maks. ${max} karakter`);
const line = required(LINE_MAX);
const text = required(TEXT_MAX);

export const landingSchema = z.object({
  heroTitle: line,
  heroTagline: line,
  heroText: text,
  cardEyebrow: line,
  cardTitle: line,
  heroNote: text,
  aboutEyebrow: line,
  aboutTitle: line,
  aboutText: text,
  featuresEyebrow: line,
  featuresTitle: line,
  features: z.array(z.object({ name: line, brief: line, text })).length(LANDING_DEFAULTS.features.length),
  servicesEyebrow: line,
  servicesTitle: line,
  services: z.array(z.object({ name: line, tag: line, text, cta: line })).length(LANDING_DEFAULTS.services.length),
  stepsTitle: line,
  steps: z.array(z.object({ name: line, text })).length(LANDING_DEFAULTS.steps.length),
  helpEyebrow: line,
  helpTitle: line,
  helpText: text,
  faqs: z.array(z.object({ q: line, a: text })).min(1, "Isi minimal satu pertanyaan").max(FAQ_MAX, `Maks. ${FAQ_MAX} pertanyaan`),
  footerText: text,
  address: text,
}) satisfies z.ZodType<Landing>;

/** Uncached, for the admin form. Anything missing or no longer valid in the stored text falls back to its default. */
export async function readLanding(): Promise<{ content: Landing; updatedAt: Date | null }> {
  const [row] = await db.select().from(siteContent).where(eq(siteContent.key, LANDING_KEY));
  const stored = (row?.data ?? {}) as Record<string, unknown>;
  const content = Object.fromEntries(
    Object.entries(landingSchema.shape).map(([key, schema]) => {
      const parsed = schema.safeParse(stored[key]);
      return [key, parsed.success ? parsed.data : LANDING_DEFAULTS[key as keyof Landing]];
    }),
  ) as Landing;
  return { content, updatedAt: row?.updatedAt ?? null };
}

/** For the public page: cached until the admin saves. The page must stay up without the database, so it then shows the defaults. */
export async function getLanding(): Promise<Landing> {
  "use cache";
  cacheTag(LANDING_TAG);
  try {
    const { content } = await readLanding();
    cacheLife("days");
    return content;
  } catch (e) {
    console.error("Teks halaman depan gagal dimuat, memakai teks awal:", e);
    cacheLife({ revalidate: 60, expire: 3600 });
    return LANDING_DEFAULTS;
  }
}
