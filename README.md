# Layanan Internal Subbagian Umum: KPKNL Singaraja

Live: https://kpknl-singaraja-booking.vercel.app (admin: `/admin/login`, not linked in the app)

Web app for borrowing **Kendaraan Dinas Operasional** (official vehicles) and **Ruang Rapat** (meeting rooms). It replaces the Google Form + Google Calendar setup. Users register and sign in with email + password, and all data lives in a Postgres database. It runs for free on Vercel (Hobby) with a Neon (Free) database.

## Features

**Employees (register with email + password)**
- **Schedule** (`/kendaraan`, `/ruangan`): a monthly calendar of approved bookings, plus a per-day availability timeline for each vehicle and room.
- **Request form:** clickable choices for unit and vehicle/room, our own date & time pickers, and Sifat Kegiatan (Internal / Internal & Eksternal / Full Eksternal / Lainnya). It checks **live** whether the chosen slot is free and suggests free alternatives you can pick with one click.
- **Pengajuan Saya** (`/saya`): your own requests, with status, history, and a cancel button.
- **Google Calendar:** a private `.ics` link you can copy from the schedule page (Google Calendar → *Other calendars → From URL*).

**Admin (hidden: separate credential at `/admin/login`)**
- **Dashboard:** request counts, which vehicles/rooms are in use right now, a 7-day availability grid, and the approval queue.
- **Requests:** approve, *alihkan* (move to another vehicle/room or time), reject, or cancel. Clashes are blocked, free alternatives are suggested, and every action is recorded in an audit trail with the admin's name.
- **Calendar** with pending requests and blocked periods; **vehicles & rooms** management with usage per month, plus blocked periods (servicing, use by the head of office, etc.).

## Security

- **Accounts:** register at `/daftar`, sign in at `/login`. Passwords are stored only as a salted **scrypt** hash, never in plain text. Login and registration are rate-limited per IP and per account, and the login error is the same whether the email exists or not.
- **Session:** an encrypted (AES-256-GCM) `HttpOnly` cookie holding only the email and name, valid for 12 hours.
- **Hidden admin:** the admin area isn't linked anywhere and returns a normal 404 to everyone without a valid admin session. This is checked in the proxy before anything renders. The admin email and password are only encrypted Vercel environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`), never stored in the database. Admin login is limited to 5 attempts per 15 minutes, and changing the password signs out all admin sessions.
- **Access control:** every page and action requires sign-in, and users can only see their own requests. `ALLOWED_DOMAINS` / `ALLOWED_EMAILS` can restrict who is allowed to register.
- **No double-booking:** approvals take a database lock per vehicle/room. Submissions are rate-limited per account.
- **Headers:** anti-clickjacking, HSTS, `nosniff`, strict referrer, and `noindex`.

## Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | Set automatically by the Neon integration |
| `SESSION_SECRET` | Random string, at least 32 characters (`openssl rand -hex 32`) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin login for `/admin/login` (password at least 8 characters) |
| `ALLOWED_DOMAINS`, `ALLOWED_EMAILS` | Optional registration restriction |

## Local development

```bash
pnpm install
cp .env.example .env        # fill in SESSION_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD
pnpm db:up && pnpm db:push && pnpm db:seed
pnpm dev
```


## Stack

Next.js 16 (App Router, Cache Components, Server Actions) · Tailwind CSS 4 · Drizzle ORM + PostgreSQL (Neon) · Zod. All times are in WIB.
