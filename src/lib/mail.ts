import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import type { Booking, Complaint, Driver, FieldReport, Resource, VehicleReturn } from "@/db/schema";
import { bookingInvite } from "./invite";
import { CLEANLINESS_LABEL, COMPLAINT_STATUS_LABEL, COMPLAINT_THEME_LABEL, fieldCategoryText, FIELD_STATUS_LABEL, ISSUE_LABEL, NATURE_LABEL, OFFICE_NAME, STATUS_LABEL, TYPE_LABEL } from "./constants";
import { formatDate, formatRange, startOfWibDay } from "./time";

let transporter: Transporter | null = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    // Gmail shows App Passwords as "abcd efgh ijkl mnop"; spaces must be removed.
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS?.replace(/\s+/g, "") },
  });
  return transporter;
}

export function mailConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function sender() {
  // Gmail rewrites any other "From" address, so always send as the SMTP account.
  return {
    name: process.env.MAIL_FROM_NAME || `Subbagian Umum ${OFFICE_NAME}`,
    address: process.env.SMTP_USER!,
  };
}

type Invite = { method: "REQUEST" | "CANCEL"; content: string };

/** Throws on SMTP failure. */
async function deliver(to: string | string[], subject: string, html: string, invite?: Invite) {
  const t = getTransporter();
  if (!t || !mailConfigured()) {
    console.info(`[mail:nonaktif] SMTP belum diatur. to=${[to].flat().join(",")} subject="${subject}"`);
    return false;
  }
  await t.sendMail({ from: sender(), to, subject, html, icalEvent: invite && { ...invite, filename: "undangan.ics" } });
  return true;
}

async function send(to: string | string[], subject: string, html: string, invite?: Invite) {
  try {
    await deliver(to, subject, html, invite);
  } catch (err) {
    // Never fail the user's action because email is down.
    console.error("[mail] gagal mengirim email:", err);
  }
}

/** Used by the admin "Kirim email uji" button: returns a readable error instead of swallowing it. */
export async function sendTestEmail(to: string) {
  if (!mailConfigured())
    return { ok: false, message: "SMTP belum diatur: isi SMTP_HOST, SMTP_USER dan SMTP_PASS di environment variables." };
  try {
    await getTransporter()!.verify();
    await deliver(
      to,
      `Email uji: Layanan Internal ${OFFICE_NAME}`,
      layout("Email uji berhasil", "<p>Pengiriman email notifikasi sudah berfungsi.</p>"),
    );
    return { ok: true, message: `Email uji terkirim ke ${to}. Cek kotak masuk (dan folder Spam).` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const hint = /535|Username and Password not accepted|BadCredentials/i.test(msg)
      ? " Gunakan App Password Gmail (16 karakter), bukan password akun biasa. Aktifkan Verifikasi 2 Langkah dulu."
      : /ETIMEDOUT|ECONNREFUSED|ENOTFOUND/i.test(msg)
        ? " Periksa SMTP_HOST/SMTP_PORT (Gmail: smtp.gmail.com, 465)."
        : "";
    return { ok: false, message: `Gagal mengirim: ${msg}.${hint}` };
  }
}

export function statusUrl(b: Pick<Booking, "code">) {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
  return `${base}/pengajuan/${b.code}`;
}

const esc = (s: string | null | undefined) =>
  (s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function detailTable(b: Booking, resource: Resource, driver?: Driver | null) {
  const rows: [string, string][] = [
    ["Kode", b.code],
    ["Jenis", TYPE_LABEL[b.type]],
    [b.type === "kendaraan" ? "Kendaraan" : "Ruang Rapat", resource.name],
    ["Tanggal", formatRange(b.startAt, b.endAt)],
    ["Nama Pegawai", b.employeeName],
    ["Unit", b.unit],
    [b.type === "kendaraan" ? "Nomor Dasar Penugasan" : "Nama Kegiatan", b.activity],
  ];
  if (b.destination) rows.push(["Tujuan", b.destination]);
  if (driver) rows.push(["Driver", `${driver.name}${driver.phone ? ` (${driver.phone})` : ""}`]);
  if (b.nature)
    rows.push([
      "Sifat Kegiatan",
      b.nature === "lainnya" ? `Lainnya: ${b.natureOther ?? ""}` : NATURE_LABEL[b.nature],
    ]);
  return `<table cellpadding="6" style="border-collapse:collapse;font-size:14px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="color:#64748b;vertical-align:top">${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`,
    )
    .join("")}</table>`;
}

function layout(title: string, body: string, link?: string, linkLabel = "Lihat status pengajuan") {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#0f172a">
<h2 style="color:#1a2445">${esc(title)}</h2>${body}
${link ? `<p><a href="${esc(link)}" style="display:inline-block;background:#1a2445;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">${esc(linkLabel)}</a></p>` : ""}
<p style="color:#64748b;font-size:12px">Email otomatis dari Layanan Internal Subbagian Umum ${OFFICE_NAME}. Mohon tidak membalas email ini.</p></div>`;
}

export async function mailSubmitted(b: Booking, resource: Resource) {
  const link = statusUrl(b);
  await send(
    b.email,
    `[${b.code}] Pengajuan ${TYPE_LABEL[b.type]} diterima`,
    layout(
      "Pengajuan Anda telah diterima",
      `<p>Yth. ${esc(b.employeeName)},</p><p>Pengajuan Anda sedang menunggu persetujuan Subbagian Umum.</p>${detailTable(b, resource)}`,
      link,
    ),
  );
  const admins = (process.env.ADMIN_NOTIFY_EMAILS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (admins.length) {
    const base = (process.env.APP_URL || "").replace(/\/$/, "");
    await send(
      admins,
      `[${b.code}] Pengajuan baru: ${TYPE_LABEL[b.type]}`,
      layout(
        "Pengajuan baru masuk",
        detailTable(b, resource),
        `${base}/admin/pengajuan/${b.id}`,
      ),
    );
  }
}

/**
 * Tells the requester about a decision. Approvals carry a calendar invitation (Outlook / Teams), later
 * changes update it, and cancelling an approved trip withdraws it.
 */
export async function mailStatusChanged(
  b: Booking,
  resource: Resource,
  opts: { previous?: Resource; driver?: Driver | null; wasApproved?: boolean; driverChanged?: boolean } = {},
) {
  const { previous, driver, wasApproved, driverChanged } = opts;
  const approved = b.status === "disetujui" || b.status === "dialihkan";
  const method = approved ? "REQUEST" : wasApproved ? "CANCEL" : null;
  const invite: Invite | undefined =
    method && mailConfigured()
      ? { method, content: bookingInvite(b, resource, driver ?? null, { method, organizer: sender(), url: statusUrl(b) }) }
      : undefined;
  const intro: Record<string, string> = {
    disetujui: "Pengajuan Anda telah <b>disetujui</b>.",
    dialihkan: `Pengajuan Anda <b>dialihkan</b>${previous ? ` dari <b>${esc(previous.name)}</b>` : ""} ke <b>${esc(resource.name)}</b> dan telah disetujui.`,
    ditolak: "Mohon maaf, pengajuan Anda <b>ditolak</b>.",
    dibatalkan: "Pengajuan Anda telah <b>dibatalkan</b>.",
  };
  await send(
    b.email,
    `[${b.code}] ${driverChanged ? "Driver diperbarui" : STATUS_LABEL[b.status]}: ${TYPE_LABEL[b.type]}`,
    layout(
      driverChanged ? "Driver perjalanan Anda diperbarui" : `Status pengajuan: ${STATUS_LABEL[b.status]}`,
      `<p>Yth. ${esc(b.employeeName)},</p><p>${driverChanged ? "Subbagian Umum memperbarui driver untuk perjalanan Anda." : (intro[b.status] ?? "")}</p>${
        b.adminNote ? `<p><b>Catatan Subbagian Umum:</b> ${esc(b.adminNote)}</p>` : ""
      }${detailTable(b, resource, driver)}${approved ? "<p>Terima undangan kalender di email ini agar perjalanan tercatat di kalender Outlook dan Microsoft Teams Anda.</p>" : ""}`,
      statusUrl(b),
    ),
    invite,
  );
}

/** "Lupa password" link. Unlike other mail, failures are reported to the caller (logged, never shown). */
export async function mailPasswordReset(to: string, name: string, link: string, validMin: number) {
  if (!mailConfigured() && process.env.NODE_ENV !== "production") {
    // Local dev without SMTP: print the link so the flow can still be tested.
    console.info(`[mail:nonaktif] Link reset password untuk ${to}: ${link}`);
    return;
  }
  await send(
    to,
    `Reset password: Layanan Internal ${OFFICE_NAME}`,
    layout(
      "Reset password akun Anda",
      `<p>Yth. ${esc(name)},</p><p>Kami menerima permintaan reset password untuk akun ini. Tekan tombol di bawah dalam ${validMin} menit, lalu segera ganti password Anda.</p><p>Jika Anda tidak meminta reset, abaikan email ini. Password Anda tidak berubah.</p>`,
      link,
      "Reset password",
    ),
  );
}

const adminRecipients = () =>
  (process.env.ADMIN_NOTIFY_EMAILS || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

/** Tells Subbagian Umum that a vehicle came back, highlighting repair needs. */
export async function mailReturned(b: Booking, resource: Resource, r: VehicleReturn, operators: string[] = []) {
  const admins = adminRecipients();
  const adminSet = new Set(admins.map((a) => a.toLowerCase()));
  const others = operators.filter((o) => !adminSet.has(o.toLowerCase()));
  const issues = r.issues.map((i) => ISSUE_LABEL[i] ?? i).join(", ") || "Tidak ada";
  const rows: [string, string][] = [
    ["Kode", b.code],
    ["Kendaraan", `${resource.name}${resource.detail ? ` (${resource.detail})` : ""}`],
    ["Dikembalikan oleh", r.returnedBy],
    ["Tanggal pengembalian", formatDate(startOfWibDay(r.returnDate))],
    ["Kebersihan", CLEANLINESS_LABEL[r.cleanliness] ?? r.cleanliness],
    ["Perlu perbaikan", r.needsRepair ? "Ya" : "Tidak"],
    ["Kendala selama pemakaian", issues],
  ];
  if (r.issueNotes) rows.push(["Keterangan", r.issueNotes]);
  const subject = `[${b.code}] ${r.confirmedAt ? "Kendaraan dikembalikan" : "Perlu persetujuan: pengembalian kendaraan"}${r.needsRepair ? " — perlu perbaikan" : ""}: ${resource.name}`;
  const title = r.needsRepair ? "Kendaraan dikembalikan, perlu perbaikan" : "Kendaraan dikembalikan";
  const ask = r.confirmedAt
    ? ""
    : `<p><b>Pengembalian ini menunggu persetujuan Anda.</b> Periksa kendaraan dan kuncinya, lalu setujui. ${esc(b.employeeName)} baru dapat meminjam lagi setelah disetujui.</p>`;
  const action = r.confirmedAt ? "Lihat detail" : "Periksa dan setujui";
  await Promise.all([
    admins.length && send(admins, subject, layout(title, ask + kv(rows), `${appBase()}/admin/pengajuan/${b.id}`, action)),
    // Operators have no admin access and approve on their own page.
    others.length && send(others, subject, layout(title, ask + kv(rows), `${appBase()}/pengembalian`, action)),
  ]);
}

/** Tells the borrower that the return was approved. */
export async function mailReturnConfirmed(b: Booking, resource: Resource) {
  await send(
    b.email,
    `[${b.code}] Pengembalian disetujui: ${resource.name}`,
    layout(
      "Pengembalian kendaraan disetujui",
      `<p>Yth. ${esc(b.employeeName)},</p><p>Pengembalian <b>${esc(resource.name)}</b> sudah diperiksa dan disetujui. Anda dapat meminjam kendaraan lagi.</p>`,
      statusUrl(b),
    ),
  );
}

const appBase = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const kv = (rows: [string, string][]) =>
  `<table cellpadding="6" style="border-collapse:collapse;font-size:14px">${rows
    .map(([k, v]) => `<tr><td style="color:#64748b;vertical-align:top">${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`)
    .join("")}</table>`;
const themeOf = (c: Complaint) => (c.theme === "lainnya" ? `Lainnya: ${c.themeOther ?? "-"}` : (COMPLAINT_THEME_LABEL[c.theme] ?? c.theme));

/** Receipt to the reporter + notice to Subbagian Umum. */
export async function mailComplaintSubmitted(c: Complaint, fileCount: number) {
  await send(
    c.email,
    `[${c.code}] Pengaduan Anda telah diterima`,
    layout(
      "Pengaduan telah diterima",
      `<p>Yth. ${esc(c.reporterName)},</p><p>Terima kasih. Pengaduan Anda telah kami terima dan akan ditindaklanjuti. Anda dapat memantau tanggapannya melalui aplikasi.</p>${kv([
        ["Kode", c.code],
        ["Tema", themeOf(c)],
        ["Perihal", c.subject],
      ])}`,
      `${appBase()}/pengaduan/${c.code}`,
      "Lihat pengaduan",
    ),
  );
  const to = adminRecipients();
  if (!to.length) return;
  await send(
    to,
    `[${c.code}] Pengaduan baru: ${themeOf(c)}`,
    layout(
      "Pengaduan internal baru",
      kv([
        ["Kode", c.code],
        ["Pelapor", c.confidential ? "Identitas dirahasiakan" : `${c.reporterName} (${c.unit})`],
        ["Tema", themeOf(c)],
        ["Perihal", c.subject],
        ["Lampiran", `${fileCount} file`],
      ]),
      `${appBase()}/admin/pengaduan/${c.id}`,
      "Tindak lanjuti",
    ),
  );
}

export async function mailComplaintUpdated(c: Complaint) {
  const label = COMPLAINT_STATUS_LABEL[c.status as keyof typeof COMPLAINT_STATUS_LABEL] ?? c.status;
  await send(
    c.email,
    `[${c.code}] Status pengaduan: ${label}`,
    layout(
      `Status pengaduan: ${label}`,
      `<p>Yth. ${esc(c.reporterName)},</p><p>Pengaduan Anda “${esc(c.subject)}” telah diperbarui.</p>${
        c.response ? `<p><b>Tanggapan Subbagian Umum:</b><br>${esc(c.response).replace(/\n/g, "<br>")}</p>` : ""
      }`,
      `${appBase()}/pengaduan/${c.code}`,
      "Lihat pengaduan",
    ),
  );
}

/** Step 1 of registration: link to finish creating the account. */
export async function mailRegisterLink(to: string, link: string, validMin: number) {
  if (!mailConfigured() && process.env.NODE_ENV !== "production") {
    console.info(`[mail:nonaktif] Link pendaftaran untuk ${to}: ${link}`);
    return;
  }
  await send(
    to,
    `Verifikasi email pendaftaran: Layanan Internal ${OFFICE_NAME}`,
    layout(
      "Verifikasi email Anda",
      `<p>Seseorang (semoga Anda) ingin mendaftar akun Layanan Internal Subbagian Umum ${OFFICE_NAME} dengan email ini.</p><p>Tekan tombol di bawah dalam ${validMin} menit untuk melanjutkan pendaftaran dan membuat password.</p><p>Jika Anda tidak mendaftar, abaikan email ini. Tidak ada akun yang dibuat.</p>`,
      link,
      "Lanjutkan pendaftaran",
    ),
  );
}

/** Someone tried to register an email that already has an account (sent instead of a link, so nothing leaks). */
export async function mailAlreadyRegistered(to: string) {
  if (!mailConfigured() && process.env.NODE_ENV !== "production") {
    console.info(`[mail:nonaktif] ${to} sudah terdaftar; email pemberitahuan tidak dikirim.`);
    return;
  }
  await send(
    to,
    `Akun Anda sudah terdaftar: Layanan Internal ${OFFICE_NAME}`,
    layout(
      "Akun Anda sudah terdaftar",
      `<p>Ada permintaan pendaftaran dengan email ini, tetapi email ini sudah memiliki akun.</p><p>Silakan masuk. Jika lupa password, gunakan menu “Lupa password?” di halaman masuk. Jika Anda tidak meminta ini, abaikan email ini.</p>`,
      `${appBase()}/login`,
      "Masuk",
    ),
  );
}

/** Field problem reported during a trip: goes to Subbagian Umum and the operators right away. */
export async function mailFieldReport(b: Booking, resource: Resource, r: FieldReport, operators: string[]) {
  const admins = adminRecipients();
  const adminSet = new Set(admins.map((a) => a.toLowerCase()));
  const others = operators.filter((o) => !adminSet.has(o.toLowerCase()));
  const subject = `${r.urgent ? "[DARURAT] " : ""}Kendala lapangan: ${resource.name}, ${fieldCategoryText(r)}`;
  const title = r.urgent ? "Kendala darurat di lapangan" : "Kendala di lapangan";
  const details = kv([
    ["Pelapor", `${b.employeeName} (${b.unit})`],
    ["Telepon", r.phone],
    ["Lokasi", r.location],
    ["Kendaraan", `${resource.name}${resource.detail ? ` (${resource.detail})` : ""}`],
    ["Kendala", fieldCategoryText(r)],
    ["Keterangan", r.description],
    ["Kode peminjaman", b.code],
  ]);
  await Promise.all([
    admins.length && send(admins, subject, layout(title, details, `${appBase()}/admin/kendala`, "Tangani kendala")),
    // Operators have no admin access, so their email has every detail and no link to the admin page.
    others.length && send(others, subject, layout(title, `${details}<p>Anda menerima email ini sebagai operator. Hubungi pelapor lewat nomor telepon di atas.</p>`)),
  ]);
}

/** Tells the employee that Subbagian Umum responded to their field report. */
export async function mailFieldReportUpdated(b: Booking, resource: Resource, r: FieldReport) {
  await send(
    b.email,
    `[${b.code}] Kendala lapangan: ${FIELD_STATUS_LABEL[r.status] ?? r.status}`,
    layout(
      `Kendala lapangan: ${FIELD_STATUS_LABEL[r.status] ?? r.status}`,
      `<p>Yth. ${esc(b.employeeName)},</p>${kv([
        ["Kendaraan", resource.name],
        ["Kendala", fieldCategoryText(r)],
        ["Tanggapan", r.response ?? "-"],
        ["Ditangani oleh", "Subbagian Umum"],
      ])}`,
      `${appBase()}/kendala`,
      "Lihat laporan",
    ),
  );
}
