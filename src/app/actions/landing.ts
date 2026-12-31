"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db, siteContent } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { LANDING_KEY, LANDING_TAG, landingSchema } from "@/lib/landing-content";

export type LandingState = { message?: string; /** Keyed by path, e.g. "faqs.2.a" */ errors?: Record<string, string> };

export async function saveLanding(_prev: LandingState, formData: FormData): Promise<LandingState> {
  await requireAdmin();
  let input: unknown;
  try {
    input = JSON.parse(String(formData.get("content")));
  } catch {
    return { message: "Isian tidak terbaca. Muat ulang halaman lalu coba lagi." };
  }
  const parsed = landingSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[i.path.join(".")] ??= i.message;
    return { errors, message: "Belum tersimpan. Periksa kembali isian yang ditandai." };
  }
  const row = { data: parsed.data, updatedAt: new Date() };
  await db.insert(siteContent).values({ key: LANDING_KEY, ...row }).onConflictDoUpdate({ target: siteContent.key, set: row });
  updateTag(LANDING_TAG);
  redirect("/admin/halaman-depan?tersimpan=1");
}

/** Drops the admin's text, so the page shows the defaults again. */
export async function resetLanding() {
  await requireAdmin();
  await db.delete(siteContent).where(eq(siteContent.key, LANDING_KEY));
  updateTag(LANDING_TAG);
  redirect("/admin/halaman-depan?direset=1");
}
