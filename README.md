# MANDARA RAJA: Kendaraan Dinas KPKNL Singaraja

Live: https://kpknl-singaraja-booking.vercel.app (admin: `/admin/login`, not linked in the app)

Web app for borrowing official vehicles and for internal complaints. Users register with email + password, and all data lives in a Postgres database. It runs on Vercel with a Neon database.

## Features

| Feature | Staff | Admin |
|---|---|---|
| Transparansi ketersediaan | `/kendaraan` calendar, today's readiness on `/beranda` | `/admin/kalender`, 7-day grid on `/admin` |
| Peminjaman cepat | `/kendaraan/ajukan`: pick dates, see what is free; repeat an old request | `/admin/pengajuan`: approve, move, reject |
| Kesiapan driver | Choose a free driver in the form | `/admin/driver`: drivers, days off, trips per month |
| Kesiapan kendaraan | Readiness on `/beranda` | `/admin/sumber-daya`: photo, plate, type, specs, BMN number, service and tax due dates |
| Tim responsif | `/kendala`: report a problem during a trip | `/admin/kendala`: call, WhatsApp, respond |
| Evaluasi dan pemeliharaan | Rating and damage in the return form | `/admin/pemeliharaan`: follow-ups, schedule, cost, ratings |

The admin can edit the text of the public front page at `/admin/halaman-depan`; the defaults are in `src/lib/landing.ts`.

Also: internal complaints (`/pengaduan`), recap with Excel export (`/admin/rekap`), and a private `.ics` feed of the schedule.

**Outlook / Teams calendar:** the approval email carries a calendar invitation. Once accepted, the trip shows in Outlook and Teams with a reminder the day before. Moving a trip or changing its driver sends an update; cancelling withdraws it. Needs the `SMTP_*` variables.

## Security

- **Accounts:** register at `/daftar`, sign in at `/login`. Passwords are stored only as a salted **scrypt** hash, never in plain text. Login and registration are rate-limited per IP and per account, and the login error is the same whether the email exists or not.
- **Session:** an encrypted (AES-256-GCM) `HttpOnly` cookie holding only the email and name, valid for 12 hours.
- **Hidden admin:** the admin area isn't linked anywhere and returns a normal 404 to everyone without a valid admin session. This is checked in the proxy before anything renders. The admin email and password are only encrypted Vercel environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`), never stored in the database. Admin login is limited to 5 attempts per 15 minutes, and changing the password signs out all admin sessions.
- **Access control:** apart from the public landing page (`/`) and the login/registration pages, every page and action requires sign-in, and users can only see their own requests. Only `@kemenkeu.go.id` emails, the admin email and a few exceptions can register and sign in; the rule is in the code (`isAllowedEmail` in `src/lib/auth.ts`). The admin can deactivate or delete accounts at `/admin/pengguna`, and choose operators, who get an email for every field report.
- **No double-booking:** approvals take a database lock per vehicle and per driver. Submissions are rate-limited per account.
- **Headers:** anti-clickjacking, HSTS, `nosniff`, strict referrer, and `noindex`.

## Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Set automatically by the Neon integration |
| `SESSION_SECRET` | Random string, at least 32 characters (`openssl rand -hex 32`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin login for `/admin/login` (password at least 8 characters) |
| `APP_URL` | Public address, used in email links |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM_NAME` | Optional email and calendar invitations |
| `ADMIN_NOTIFY_EMAILS` | Comma-separated admin inboxes (requests, field problems, returns, complaints) |

## Local development

```bash
pnpm install
cp .env.example .env        # fill in SESSION_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD
pnpm db:up && pnpm db:push && pnpm db:seed
pnpm dev
```

After a change to `src/db/schema.ts`, run `pnpm db:push` against each database, production included, before the new code goes live.

## Stack

Next.js 16 (App Router, Cache Components, Server Actions) · Tailwind CSS 4 · Drizzle ORM + PostgreSQL (Neon) · Zod. All times are in WIB.
