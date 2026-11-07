import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/** "ruangan" is kept only so older rows stay valid; the app now handles vehicles only. */
export const resourceType = pgEnum("resource_type", ["kendaraan", "ruangan"]);

export const bookingStatus = pgEnum("booking_status", [
  "menunggu", // waiting for Subbagian Umum
  "disetujui", // approved
  "dialihkan", // approved, but moved to another vehicle/room
  "ditolak", // rejected
  "dibatalkan", // cancelled (by requester or admin)
]);

export const activityNature = pgEnum("activity_nature", [
  "internal",
  "internal_eksternal",
  "full_eksternal",
  "lainnya",
]);

/** Vehicles and meeting rooms that can be borrowed. */
export const resources = pgTable("resources", {
  id: serial("id").primaryKey(),
  type: resourceType("type").notNull(),
  name: text("name").notNull(),
  /** Vehicle: plate number. Room: floor / location. */
  detail: text("detail"),
  /** Vehicle: seats. Room: max participants. */
  capacity: integer("capacity"),
  color: text("color").notNull().default("#2563eb"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Human friendly code, e.g. KND-2611-7Q4M */
    code: text("code").notNull().unique(),
    type: resourceType("type").notNull(),
    /** Resource the booking currently uses (changes when "dialihkan"). */
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id),
    /** Resource originally requested by the employee. */
    requestedResourceId: integer("requested_resource_id")
      .notNull()
      .references(() => resources.id),

    email: text("email").notNull(),
    employeeName: text("employee_name").notNull(),
    unit: text("unit").notNull(),
    /** Vehicle: Nomor Dasar Penugasan (e.g. ST-123/KNL.1405/2026). Block: reason. (Old room rows: Nama Kegiatan.) */
    activity: text("activity").notNull(),
    /** Room: estimated participants. Vehicle: passengers. */
    participants: integer("participants").notNull(),
    nature: activityNature("nature"),
    natureOther: text("nature_other"),
    /** Vehicle only */
    destination: text("destination"),
    needDriver: boolean("need_driver"),
    notes: text("notes"),

    /** Vehicle bookings are whole WIB days: startAt = 00.00 of the first day, endAt = 00.00 after the last day. */
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),

    status: bookingStatus("status").notNull().default("menunggu"),
    /** Admin-created block (maintenance, VIP use, renovation): occupies the slot, not a request. */
    isBlock: boolean("is_block").notNull().default(false),
    adminNote: text("admin_note"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    /** When the H-1 reminder email was sent (cron). */
    remindedAt: timestamp("reminded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("bookings_resource_time_idx").on(t.resourceId, t.startAt, t.endAt),
    index("bookings_status_idx").on(t.status),
    index("bookings_email_idx").on(t.email),
  ],
);

export type Resource = typeof resources.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type ResourceType = (typeof resourceType.enumValues)[number];
export type BookingStatus = (typeof bookingStatus.enumValues)[number];
export type ActivityNature = (typeof activityNature.enumValues)[number];

/** Audit trail: every state change of a booking. */
export const bookingEvents = pgTable(
  "booking_events",
  {
    id: serial("id").primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    /** diajukan | disetujui | dialihkan | ditolak | dibatalkan | pengingat | kedaluwarsa */
    action: text("action").notNull(),
    actor: text("actor").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("booking_events_booking_idx").on(t.bookingId)],
);

/** Fixed-window rate limiting that works across serverless instances. */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export type BookingEvent = typeof bookingEvents.$inferSelect;

/** Accounts. Only a one-way scrypt hash of the password is stored, never the password. */
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  /** Bumped on every password change/reset; sessions carrying an older value stop working. */
  sessionVersion: integer("session_version").notNull().default(0),
  /** Set after a reset to the default password: the user must pick a new one before using the app. */
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Vehicle return report (pengembalian), one per booking, filled in by the borrower or the admin. */
export const vehicleReturns = pgTable("vehicle_returns", {
  id: serial("id").primaryKey(),
  bookingId: uuid("booking_id")
    .notNull()
    .unique()
    .references(() => bookings.id, { onDelete: "cascade" }),
  returnedBy: text("returned_by").notNull(),
  returnDate: date("return_date", { mode: "string" }).notNull(),
  /** bersih | kurang_bersih | kotor */
  cleanliness: text("cleanliness").notNull(),
  needsRepair: boolean("needs_repair").notNull(),
  /** Problems during use, see ISSUE_OPTIONS (rem, ac, lainnya). */
  issues: text("issues").array().notNull().default([]),
  /** Free text for "lainnya" / extra explanation. */
  issueNotes: text("issue_notes"),
  /** Who filled in the form (borrower name or admin). */
  recordedBy: text("recorded_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type VehicleReturn = typeof vehicleReturns.$inferSelect;

/* ---------- Pengaduan internal ---------- */

/** Internal complaints about KPKNL services. Status: diterima | diproses | selesai | ditolak. */
export const complaints = pgTable(
  "complaints",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Human friendly code, e.g. ADU-2611-7Q4M */
    code: text("code").notNull().unique(),
    email: text("email").notNull(),
    reporterName: text("reporter_name").notNull(),
    unit: text("unit").notNull(),
    phone: text("phone"),
    /** See COMPLAINT_THEMES */
    theme: text("theme").notNull(),
    themeOther: text("theme_other"),
    subject: text("subject").notNull(),
    description: text("description").notNull(),
    incidentDate: date("incident_date", { mode: "string" }),
    /** Layanan / unit / lokasi yang diadukan */
    location: text("location"),
    expectation: text("expectation"),
    /** Hide the reporter's identity from the admin views and exports. */
    confidential: boolean("confidential").notNull().default(false),
    status: text("status").notNull().default("diterima"),
    response: text("response"),
    respondedBy: text("responded_by"),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("complaints_email_idx").on(t.email), index("complaints_status_idx").on(t.status)],
);

/** Files in the private Blob store: bukti pelayanan (evidence) and dokumen pendukung (supporting docs). */
export const complaintFiles = pgTable(
  "complaint_files",
  {
    id: serial("id").primaryKey(),
    complaintId: uuid("complaint_id")
      .notNull()
      .references(() => complaints.id, { onDelete: "cascade" }),
    /** bukti | dokumen */
    kind: text("kind").notNull(),
    pathname: text("pathname").notNull(),
    filename: text("filename").notNull(),
    contentType: text("content_type").notNull(),
    size: integer("size").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("complaint_files_complaint_idx").on(t.complaintId)],
);

export const complaintEvents = pgTable(
  "complaint_events",
  {
    id: serial("id").primaryKey(),
    complaintId: uuid("complaint_id")
      .notNull()
      .references(() => complaints.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    actor: text("actor").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("complaint_events_complaint_idx").on(t.complaintId)],
);

export type Complaint = typeof complaints.$inferSelect;
export type ComplaintFile = typeof complaintFiles.$inferSelect;
