import "server-only";
import { seal, sign, unseal } from "./crypto-cookie";

/**
 * Stateless "lupa password" token: encrypted + authenticated (AES-GCM with SESSION_SECRET).
 * It carries a tag derived from the account's current password hash, so it stops working
 * as soon as the password changes: one use only, and old links die after any change.
 */
export const RESET_VALID_MIN = 30;

type ResetToken = { p: "reset"; uid: number; exp: number; tag: string };

const hashTag = (uid: number, passwordHash: string) => sign(`reset:${uid}:${passwordHash}`).slice(0, 22);

export function createResetToken(uid: number, passwordHash: string) {
  const exp = Math.floor(Date.now() / 1000) + RESET_VALID_MIN * 60;
  return seal({ p: "reset", uid, exp, tag: hashTag(uid, passwordHash) } satisfies ResetToken);
}

/** Decrypts and checks purpose + expiry. The caller must still call tokenMatches() with the stored hash. */
export function readResetToken(token: string | undefined) {
  const t = unseal<ResetToken>(token);
  if (!t || t.p !== "reset" || !Number.isInteger(t.uid) || t.exp * 1000 <= Date.now()) return null;
  return t;
}

export function tokenMatches(t: ResetToken, passwordHash: string) {
  return t.tag === hashTag(t.uid, passwordHash);
}

export function resetUrl(token: string) {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${base}/reset-password?token=${encodeURIComponent(token)}`;
}
