import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, SESSION_COOKIE, readAdminCookie } from "@/lib/crypto-cookie";

/**
 * - /admin/*: invisible unless a valid admin session exists (fully verified here, before
 *   anything renders). Everyone else gets the normal 404 page. /admin/login is unlinked.
 * - / is the public landing page.
 * - Everything else (except login/register, forgot/reset password and the calendar feed) requires a staff login.
 *   Pages and actions verify the session again.
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (pathname === "/") return NextResponse.next();

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") return NextResponse.next();
    if (readAdminCookie(req.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.next();
    // Behave exactly like any unknown URL, so /admin can't be told apart from a typo:
    // signed out -> login redirect, signed in -> 404.
    if (req.cookies.has(SESSION_COOKIE))
      return NextResponse.rewrite(new URL("/_halaman-tidak-ada", req.url), { status: 404 });
  }

  if (req.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = new URL("/login", req.url);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!login|daftar|lupa-password|reset-password|api/kalender|_next/static|_next/image|favicon.ico|robots.txt|icon|splash/|apple-icon|manifest.webmanifest).*)"],
};
