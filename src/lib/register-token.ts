import "server-only";
import { seal, unseal } from "./crypto-cookie";

/**
 * Email-first registration: the link proves the person controls the inbox, and only then may
 * they choose a password. Encrypted + authenticated with SESSION_SECRET; single use in practice
 * because completing it creates the account (a second use finds the email already registered).
 */
export const REGISTER_VALID_MIN = 30;

type RegisterToken = { p: "register"; email: string; exp: number };

export function createRegisterToken(email: string) {
  return seal({ p: "register", email, exp: Math.floor(Date.now() / 1000) + REGISTER_VALID_MIN * 60 } satisfies RegisterToken);
}

export function readRegisterToken(token: string | undefined | null) {
  const t = unseal<RegisterToken>(token ?? undefined);
  if (!t || t.p !== "register" || typeof t.email !== "string" || t.exp * 1000 <= Date.now()) return null;
  return t;
}

export function registerUrl(token: string) {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${base}/daftar/lanjut?token=${encodeURIComponent(token)}`;
}
