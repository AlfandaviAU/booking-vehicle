/**
 * Cookie crypto shared by server code and the proxy (no Next.js request APIs here).
 * Values are encrypted + authenticated with AES-256-GCM using SESSION_SECRET.
 */
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const prod = process.env.NODE_ENV === "production";
export const SESSION_COOKIE = prod ? "__Host-session" : "session";
export const ADMIN_COOKIE = prod ? "__Host-admin" : "admin";

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET belum diatur (min. 32 karakter).");
  return s;
}

export function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

const key = () => createHash("sha256").update(`enc:${secret()}`).digest();

export function seal(data: unknown) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(JSON.stringify(data)), c.final()]);
  return [iv, c.getAuthTag(), body].map((b) => b.toString("base64url")).join(".");
}

export function unseal<T>(value: string | undefined): T | null {
  if (!value) return null;
  try {
    const [iv, tag, body] = value.split(".").map((p) => Buffer.from(p, "base64url"));
    const d = createDecipheriv("aes-256-gcm", key(), iv);
    d.setAuthTag(tag);
    return JSON.parse(Buffer.concat([d.update(body), d.final()]).toString()) as T;
  } catch {
    return null;
  }
}

/** Changes whenever ADMIN_PASSWORD changes, so old admin sessions stop working. */
export const adminPasswordTag = () => sign(`admin-pw:${process.env.ADMIN_PASSWORD ?? ""}`).slice(0, 16);

export type AdminSession = { name: string; exp: number; tag: string };

/** Full verification of the admin cookie: decrypts, checks expiry and password tag. */
export function readAdminCookie(value: string | undefined): { name: string } | null {
  if (!process.env.ADMIN_PASSWORD) return null;
  const s = unseal<AdminSession>(value);
  if (!s || s.exp * 1000 <= Date.now() || !safeEqual(s.tag, adminPasswordTag())) return null;
  return { name: s.name };
}
