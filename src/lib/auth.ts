import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  SESSION_COOKIE,
  adminPasswordTag,
  readAdminCookie,
  safeEqual,
  seal,
  sign,
  unseal,
} from "./crypto-cookie";
import { db, users } from "@/db";
import { ALLOWED_DOMAIN } from "./constants";

/**
 * Two separate kinds of sign-in:
 *  - Staff accounts: email + password (only scrypt hashes stored, see lib/password.ts).
 *  - Admin: a separate credential (ADMIN_EMAIL + ADMIN_PASSWORD env vars, never in the database),
 *    entered at the unlinked page /admin/login. Admin pages return 404 to everyone else.
 * Both sessions are encrypted HttpOnly cookies.
 */

export { SESSION_COOKIE, ADMIN_COOKIE, seal, unseal, sign };

const MAX_AGE = 60 * 60 * 12; // 12 hours
const cookieOpts = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

export type User = { email: string; name: string; mustChangePassword?: boolean; /** Gets field reports by email and may approve returns. */ isOperator?: boolean };
type SessionData = { email: string; name: string; sv?: number; exp: number };

/* ---------- access rules ---------- */

/** Emails outside ALLOWED_DOMAIN that may use the portal (lowercase). */
const ALLOWED_EMAILS = ["alfanau18@gmail.com"];

/** Who may register and sign in: ALLOWED_DOMAIN, the ALLOWED_EMAILS exceptions and the admin's own email. */
export function isAllowedEmail(email: string) {
  const e = email.trim().toLowerCase();
  return e.split("@")[1] === ALLOWED_DOMAIN || ALLOWED_EMAILS.includes(e) || e === process.env.ADMIN_EMAIL?.trim().toLowerCase();
}

/* ---------- staff session ---------- */

/** `sv` must be the account's current session_version (see users table). */
export async function createSession(user: { email: string; name: string; sv: number }) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  (await cookies()).set(
    SESSION_COOKIE,
    seal({ email: user.email, name: user.name, sv: user.sv, exp } satisfies SessionData),
    cookieOpts(MAX_AGE),
  );
}

export async function destroySession() {
  // A __Host- cookie can only be replaced by one with the same Secure/Path attributes,
  // so overwrite it explicitly instead of cookies().delete() (which omits Secure).
  (await cookies()).set(SESSION_COOKIE, "", cookieOpts(0));
}

/**
 * The signed-in user, or null. Besides decrypting the cookie it checks the account still exists and
 * that its session_version matches, so a password change/reset signs out every other device.
 * Cached per request (the header and the page both ask).
 */
export const getUser = cache(async (): Promise<User | null> => {
  await connection(); // expiry check depends on the current time: always request-time
  const s = unseal<SessionData>((await cookies()).get(SESSION_COOKIE)?.value);
  if (!s || s.exp * 1000 <= Date.now() || !isAllowedEmail(s.email)) return null;
  const [row] = await db
    .select({ name: users.name, sv: users.sessionVersion, mustChange: users.mustChangePassword, deactivatedAt: users.deactivatedAt, isOperator: users.isOperator })
    .from(users)
    .where(eq(users.email, s.email));
  if (!row || row.deactivatedAt || row.sv !== (s.sv ?? 0)) return null;
  return { email: s.email, name: row.name, mustChangePassword: row.mustChange, isOperator: row.isOperator };
});

/**
 * Use in every page/action that needs a signed-in user. Accounts reset to the default password
 * are sent to Ganti Password until they choose a new one.
 */
export async function requireUser(next = "/beranda") {
  const u = await getUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (u.mustChangePassword && !next.startsWith("/ganti-password")) redirect("/ganti-password?reset=1");
  return u;
}

/** Staff pages for operators, chosen by an admin on the Pengguna page. Everyone else gets a plain 404. */
export async function requireOperator(next: string) {
  const u = await requireUser(next);
  if (!u.isOperator) notFound();
  return u;
}

/* ---------- admin session (separate credential) ---------- */

/** Returns an error message when the admin credential can't be used. */
export function adminPasswordProblem() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || !process.env.ADMIN_EMAIL) return "Admin belum dikonfigurasi.";
  if (process.env.NODE_ENV === "production" && pw.length < 8) return "Admin belum dikonfigurasi dengan benar.";
  return null;
}

/** Email + password check against ADMIN_EMAIL / ADMIN_PASSWORD (constant-time). */
export function checkAdminCredentials(email: string, password: string) {
  if (adminPasswordProblem()) return false;
  const emailOk = safeEqual(sign(`em:${email.trim().toLowerCase()}`), sign(`em:${process.env.ADMIN_EMAIL!.trim().toLowerCase()}`));
  const pwOk = safeEqual(sign(`pw:${password}`), sign(`pw:${process.env.ADMIN_PASSWORD}`));
  return emailOk && pwOk;
}

export async function createAdminSession(name: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  (await cookies()).set(ADMIN_COOKIE, seal({ name, exp, tag: adminPasswordTag() }), cookieOpts(MAX_AGE));
}

export async function destroyAdminSession() {
  (await cookies()).set(ADMIN_COOKIE, "", cookieOpts(0));
}

export async function getAdmin() {
  await connection();
  return readAdminCookie((await cookies()).get(ADMIN_COOKIE)?.value);
}

/** Use at the top of every admin page and admin server action. Non-admins get a plain 404. */
export async function requireAdmin() {
  const a = await getAdmin();
  if (!a) notFound();
  return a;
}

/* ---------- calendar feed ---------- */

/** Secret URL token for the read-only .ics calendar feed (calendar apps can't log in). */
export function feedToken(type: string) {
  return sign(`ics:${type}`).slice(0, 24);
}

export function verifyFeedToken(type: string, token: string | null) {
  return !!token && safeEqual(feedToken(type), token);
}
