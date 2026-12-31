"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, users } from "@/db";
import {
  createSession,
  destroySession,
  isAllowedEmail,
} from "@/lib/auth";
import { ALLOWED_DOMAIN } from "@/lib/constants";
import { mailAlreadyRegistered, mailRegisterLink } from "@/lib/mail";
import { REGISTER_VALID_MIN, createRegisterToken, readRegisterToken, registerUrl } from "@/lib/register-token";
import { fakeVerify, hashPassword, newPasswordSchema, verifyPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/security";
import type { FormState } from "./booking";

const safeNext = (n: unknown) =>
  typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : "/beranda";

const SENT = "Link verifikasi telah dikirim. Buka email Anda dan tekan tombol “Lanjutkan pendaftaran” (berlaku 30 menit).";

/** Turns "nama.pegawai" into "nama.pegawai@kemenkeu.go.id" (the form shows the domain as a fixed suffix). */
function fullEmail(input: string) {
  const v = input.trim().toLowerCase().slice(0, 254);
  return v && !v.includes("@") ? `${v}@${ALLOWED_DOMAIN}` : v;
}

/**
 * Registration step 1: verify the email first. Sends a link that lets the inbox owner
 * (and only them) choose a password. Same answer whether or not the email is registered.
 */
export async function startRegistration(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = fullEmail(String(formData.get("email") ?? ""));
  const values = { email: String(formData.get("email") ?? "").slice(0, 254) };
  if (!z.email().safeParse(email).success) return { errors: { email: "Format email tidak valid" }, values };
  if (!isAllowedEmail(email))
    return { errors: { email: `Pendaftaran hanya untuk email @${ALLOWED_DOMAIN}.` }, values };

  const [byIp, byEmail] = await Promise.all([
    rateLimit("register-ip", await clientIp(), 10, 3600),
    rateLimit("register-email", email, 3, 3600),
  ]);
  if (!byIp.ok) return { message: `Terlalu banyak permintaan. Coba lagi dalam ${byIp.retryAfterMin} menit.`, values };
  if (!byEmail.ok) return { ok: true, message: SENT, values: { email } };

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  try {
    if (existing) await mailAlreadyRegistered(email);
    else await mailRegisterLink(email, registerUrl(createRegisterToken(email)), REGISTER_VALID_MIN);
  } catch (err) {
    console.error("[register] gagal mengirim email:", err);
  }
  return { ok: true, message: SENT, values: { email } };
}

const completeSchema = z
  .object({
    name: z.string().trim().min(2, "Isi nama lengkap").max(120),
    password: newPasswordSchema,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Konfirmasi password tidak sama" });

/** Registration step 2 (from the emailed link): set name + password and create the account. */
export async function completeRegistration(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = readRegisterToken(String(formData.get("token") ?? ""));
  if (!t || !isAllowedEmail(t.email))
    return { message: "Link pendaftaran tidak valid atau sudah kedaluwarsa. Silakan daftar ulang." };
  const raw = {
    name: String(formData.get("name") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  };
  const values = { name: raw.name }; // never echo passwords back
  const parsed = completeSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { errors, values, message: "Periksa kembali isian yang ditandai." };
  }
  if (parsed.data.password.toLowerCase().includes(t.email.split("@")[0]))
    return { errors: { password: "Password tidak boleh mengandung nama email Anda" }, values };

  const [created] = await db
    .insert(users)
    .values({ email: t.email, name: parsed.data.name, passwordHash: await hashPassword(parsed.data.password) })
    .onConflictDoNothing({ target: users.email })
    .returning({ sv: users.sessionVersion });
  if (!created) return { message: "Email ini sudah terdaftar. Silakan masuk." };

  await createSession({ email: t.email, name: parsed.data.name, sv: created.sv });
  redirect("/beranda?selamat=1");
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const password = String(formData.get("password") ?? "").slice(0, 128);
  const values = { email };
  if (!email || !password) return { message: "Isi email dan password.", values };

  // Limit per IP and per account, so one account can't be brute-forced from many IPs either.
  const [byIp, byEmail] = await Promise.all([
    rateLimit("login-ip", await clientIp(), 20, 900),
    rateLimit("login-email", email, 8, 900),
  ]);
  if (!byIp.ok || !byEmail.ok)
    return {
      message: `Terlalu banyak percobaan masuk. Coba lagi dalam ${Math.max(byIp.retryAfterMin, byEmail.retryAfterMin)} menit.`,
      values,
    };

  const [user] = await db.select().from(users).where(eq(users.email, email));
  const ok = user ? await verifyPassword(password, user.passwordHash) : (await fakeVerify(password), false);
  // Same message for unknown email and wrong password.
  if (!ok || !user || !isAllowedEmail(email)) return { message: "Email atau password salah.", values };
  // Only told to someone who knows the password, so it doesn't reveal which accounts exist.
  if (user.deactivatedAt) return { message: "Akun Anda dinonaktifkan. Hubungi Subbagian Umum untuk mengaktifkannya kembali.", values };

  await createSession({ email: user.email, name: user.name, sv: user.sessionVersion });
  if (user.mustChangePassword) redirect("/ganti-password?reset=1");
  redirect(safeNext(formData.get("next")));
}

export async function signOut() {
  await destroySession();
  redirect("/login?keluar=1");
}
