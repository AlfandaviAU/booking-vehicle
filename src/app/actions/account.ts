"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, users } from "@/db";
import { createSession, isAllowedEmail, requireAdmin, requireUser } from "@/lib/auth";
import { RESET_PASSWORD } from "@/lib/constants";
import { mailPasswordReset } from "@/lib/mail";
import { hashPassword, newPasswordSchema, verifyPassword } from "@/lib/password";
import { RESET_VALID_MIN, createResetToken, readResetToken, resetUrl, tokenMatches } from "@/lib/password-reset";
import { clientIp, rateLimit } from "@/lib/security";
import type { FormState } from "./booking";

/** Signed-in staff: change own password (requires the current one). */
export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("/ganti-password");
  const current = String(formData.get("current") ?? "").slice(0, 128);
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const limit = await rateLimit("change-password", user.email, 8, 900);
  if (!limit.ok) return { message: `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfterMin} menit.` };

  const errors: Record<string, string> = {};
  if (!current) errors.current = "Isi password saat ini";
  const parsed = newPasswordSchema.safeParse(password);
  if (!parsed.success) errors.password = parsed.error.issues[0].message;
  else if (password === current) errors.password = "Password baru harus berbeda dari password saat ini";
  else if (password === RESET_PASSWORD) errors.password = "Jangan gunakan password bawaan reset";
  if (password !== confirm) errors.confirm = "Konfirmasi password tidak sama";
  if (Object.keys(errors).length) return { errors, message: "Periksa kembali isian yang ditandai." };

  const [row] = await db.select().from(users).where(eq(users.email, user.email));
  if (!row || !(await verifyPassword(current, row.passwordHash)))
    return { errors: { current: "Password saat ini salah" }, message: "Periksa kembali isian yang ditandai." };

  // New session version: every other device is signed out; this one gets a fresh cookie.
  const [u] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(password), sessionVersion: sql`${users.sessionVersion} + 1`, mustChangePassword: false })
    .where(eq(users.id, row.id))
    .returning({ sv: users.sessionVersion });
  await createSession({ email: row.email, name: row.name, sv: u.sv });
  return { ok: true, message: "Password berhasil diubah. Perangkat lain yang masih masuk telah dikeluarkan." };
}

/** Admin: reset an account's password to RESET_PASSWORD. */
export async function resetUserPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id < 1) return { message: "Akun tidak valid." };

  const [row] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(RESET_PASSWORD), sessionVersion: sql`${users.sessionVersion} + 1`, mustChangePassword: true })
    .where(eq(users.id, id))
    .returning({ email: users.email });
  if (!row) return { message: "Akun tidak ditemukan." };

  revalidatePath("/admin/pengguna");
  return {
    ok: true,
    message: `Password ${row.email} direset menjadi "${RESET_PASSWORD}". Pengguna wajib menggantinya saat masuk.`,
  };
}

/**
 * Admin: deactivate, reactivate or delete an account, or make it an operator. Requests, returns and complaints are stored by email,
 * not by account, so they stay in the records either way.
 */
export async function manageUser(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id) || id < 1) return { message: "Akun tidak valid." };

  const byId = eq(users.id, id);
  const intent = formData.get("intent");
  let row: { email: string } | undefined;
  let done: string;
  if (intent === "nonaktifkan") {
    // New session version: sessions from before stay signed out even after reactivation.
    [row] = await db
      .update(users)
      .set({ deactivatedAt: new Date(), sessionVersion: sql`${users.sessionVersion} + 1` })
      .where(byId)
      .returning({ email: users.email });
    done = "dinonaktifkan";
  } else if (intent === "aktifkan") {
    [row] = await db.update(users).set({ deactivatedAt: null }).where(byId).returning({ email: users.email });
    done = "diaktifkan kembali";
  } else if (intent === "operator" || intent === "bukan-operator") {
    const isOperator = intent === "operator";
    [row] = await db.update(users).set({ isOperator }).where(byId).returning({ email: users.email });
    done = isOperator ? "dijadikan operator" : "tidak lagi menjadi operator";
  } else if (intent === "hapus") {
    [row] = await db.delete(users).where(byId).returning({ email: users.email });
    done = "dihapus";
  } else return { message: "Tindakan tidak valid." };
  if (!row) return { message: "Akun tidak ditemukan." };

  revalidatePath("/admin/pengguna");
  return { ok: true, message: `Akun ${row.email} ${done}.` };
}

const SENT_MESSAGE =
  "Jika email tersebut terdaftar, link reset password telah dikirim. Cek kotak masuk (dan folder Spam). Link berlaku 30 menit.";

/** Public "Lupa password": emails a one-use reset link. Same answer whether or not the email exists. */
export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const values = { email: raw };
  const email = z.email().safeParse(raw);
  if (!email.success) return { errors: { email: "Format email tidak valid" }, values };

  const [byIp, byEmail] = await Promise.all([
    rateLimit("reset-ip", await clientIp(), 10, 3600),
    rateLimit("reset-email", email.data, 3, 3600),
  ]);
  if (!byIp.ok) return { message: `Terlalu banyak permintaan. Coba lagi dalam ${byIp.retryAfterMin} menit.`, values };
  // Per-email limit hit: answer as if sent, so the limit doesn't reveal whether the account exists.
  if (!byEmail.ok) return { ok: true, message: SENT_MESSAGE };

  const [user] = await db.select().from(users).where(eq(users.email, email.data));
  if (user && !user.deactivatedAt && isAllowedEmail(user.email)) {
    try {
      await mailPasswordReset(user.email, user.name, resetUrl(createResetToken(user.id, user.passwordHash)), RESET_VALID_MIN);
    } catch (err) {
      console.error("[reset] gagal mengirim email reset:", err);
    }
  }
  return { ok: true, message: SENT_MESSAGE };
}

/**
 * Confirm step from the emailed link (a POST, so mail scanners that open links don't trigger it):
 * resets the password to RESET_PASSWORD, signs the user in and sends them to Ganti Password.
 */
export async function confirmPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const invalid = { message: "Link reset tidak valid, sudah dipakai, atau kedaluwarsa. Minta link baru." };
  const t = readResetToken(String(formData.get("token") ?? ""));
  if (!t) return invalid;

  const [user] = await db.select().from(users).where(eq(users.id, t.uid));
  if (!user || user.deactivatedAt || !tokenMatches(t, user.passwordHash) || !isAllowedEmail(user.email)) return invalid;

  // Only update if the hash is still the one the token was made for (two clicks can't both win).
  const [done] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(RESET_PASSWORD), sessionVersion: sql`${users.sessionVersion} + 1`, mustChangePassword: true })
    .where(and(eq(users.id, user.id), eq(users.passwordHash, user.passwordHash), isNull(users.deactivatedAt)))
    .returning({ id: users.id, sv: users.sessionVersion });
  if (!done) return invalid;

  await createSession({ email: user.email, name: user.name, sv: done.sv });
  redirect("/ganti-password?reset=1");
}
