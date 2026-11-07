"use server";

import { redirect } from "next/navigation";
import { adminPasswordProblem, checkAdminCredentials, createAdminSession, destroyAdminSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/security";
import type { FormState } from "./booking";

export async function adminLogin(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  const values = { email };
  if (adminPasswordProblem()) return { message: "Email atau password salah.", values };

  // 5 attempts per 15 minutes per IP
  const limit = await rateLimit("admin-login", await clientIp(), 5, 900);
  if (!limit.ok) return { message: `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfterMin} menit.`, values };

  if (!checkAdminCredentials(email, password)) return { message: "Email atau password salah.", values };

  // The email is recorded as the actor in each request's history.
  await createAdminSession(email);
  redirect("/admin");
}

export async function adminLogout() {
  await destroyAdminSession();
  redirect("/");
}
