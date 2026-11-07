import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/** Rules for a new password (registration and password change). */
export const newPasswordSchema = z
  .string()
  .min(8, "Minimal 8 karakter")
  .max(128, "Maksimal 128 karakter")
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Gunakan kombinasi huruf dan angka");

/** scrypt (memory-hard) password hashing: "scrypt$N$r$p$salt$hash". */
const N = 16384, R = 8, P = 1, KEYLEN = 64;

function derive(password: string, salt: Buffer, n = N, r = R, p = P) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, KEYLEN, { N: n, r, p, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return ["scrypt", N, R, P, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string) {
  const [alg, n, r, p, salt, hash] = stored.split("$");
  if (alg !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const key = await derive(password, Buffer.from(salt, "base64url"), Number(n), Number(r), Number(p));
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/** Used when the email doesn't exist, so response time doesn't reveal registered emails. */
const DUMMY = "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA$" + "A".repeat(86);
export async function fakeVerify(password: string) {
  await verifyPassword(password, DUMMY).catch(() => false);
}
