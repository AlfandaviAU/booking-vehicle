import {
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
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
  /** mobil | motor */
  kind: text("kind").notNull().default("mobil"),
  /** Next routine service and STNK/tax deadline; drive the readiness status. */
  serviceDue: date("service_due", { mode: "string" }),
  taxDue: date("tax_due", { mode: "string" }),
  year: integer("year"),
  /** Paint color as on the STNK; `color` above is only the calendar color. */
  paint: text("paint"),
  transmission: text("transmission"),
  fuel: text("fuel"),
  odometer: integer("odometer"),
  /** Day the odometer was read. */
  odometerDate: date("odometer_date", { mode: "string" }),
  /** BMN asset number (kode barang / NUP) */
  assetNo: text("asset_no"),
  notes: text("notes"),
  /** Set when resource_photos has a photo; doubles as its cache key. */
  photoAt: timestamp("photo_at", { withTimezone: true }),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/** Vehicle photo, resized in the browser before upload. Its own table so lists never load the bytes. */
export const resourcePhotos = pgTable("resource_photos", {
  resourceId: integer("resource_id")
    .primaryKey()
    .references(() => resources.id, { onDelete: "cascade" }),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
});

/** Office drivers that can be assigned to a vehicle booking. */
export const drivers = pgTable("drivers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Days a driver can't drive (cuti, sakit, tugas lain); both dates inclusive. */
export const driverOffs = pgTable(
  "driver_offs",
  {
    id: serial("id").primaryKey(),
    driverId: integer("driver_id")
      .notNull()
      .references(() => drivers.id, { onDelete: "cascade" }),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("driver_offs_driver_idx").on(t.driverId)],
);

export type Driver = typeof drivers.$inferSelect;
export type DriverOff = typeof driverOffs.$inferSelect;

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
    /** Driver asked for by the employee; confirmed or changed by the admin on approval. */
    driverId: integer("driver_id").references(() => drivers.id),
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
  /** Operators get an email for every field report (Kendala Lapangan). Chosen by the admin. */
  isOperator: boolean("is_operator").notNull().default(false),
  /** Set when an admin deactivates the account: it can't sign in or reset its password until reactivated. */
  deactivatedAt: timestamp("deactivated_at", { withTimezone: true }),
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
  /** Borrower's rating of the vehicle, 1–5. */
  rating: integer("rating"),
  /** Who filled in the form (borrower name or admin). */
  recordedBy: text("recorded_by").notNull(),
  /** When an admin approved the return. Until then the borrower cannot request another vehicle. */
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type VehicleReturn = typeof vehicleReturns.$inferSelect;

/* ---------- Kendala lapangan & pemeliharaan ---------- */

/** Problem reported during a trip. Status: baru | ditangani | selesai. */
export const fieldReports = pgTable(
  "field_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    /** Vehicle at the time of the report (the booking may be moved later). */
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id),
    /** See FIELD_CATEGORIES */
    category: text("category").notNull(),
    /** What the employee typed when the category is "lainnya". */
    categoryOther: text("category_other"),
    urgent: boolean("urgent").notNull().default(false),
    location: text("location").notNull(),
    phone: text("phone").notNull(),
    description: text("description").notNull(),
    status: text("status").notNull().default("baru"),
    response: text("response"),
    respondedBy: text("responded_by"),
    /** First response, for the response time. */
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("field_reports_booking_idx").on(t.bookingId), index("field_reports_status_idx").on(t.status)],
);

/** Service and repair log. Status: terjadwal | selesai | batal. */
export const maintenances = pgTable(
  "maintenances",
  {
    id: serial("id").primaryKey(),
    resourceId: integer("resource_id")
      .notNull()
      .references(() => resources.id),
    /** See MAINTENANCE_KINDS */
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    workshop: text("workshop"),
    /** Rupiah */
    cost: integer("cost"),
    notes: text("notes"),
    status: text("status").notNull().default("terjadwal"),
    completedOn: date("completed_on", { mode: "string" }),
    /** What triggered it, if anything. */
    returnId: integer("return_id").references(() => vehicleReturns.id, { onDelete: "set null" }),
    reportId: uuid("report_id").references(() => fieldReports.id, { onDelete: "set null" }),
    /** The "Tidak tersedia" block it put on the calendar. */
    blockId: uuid("block_id").references(() => bookings.id, { onDelete: "set null" }),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("maintenances_resource_idx").on(t.resourceId), index("maintenances_status_idx").on(t.status)],
);

export type FieldReport = typeof fieldReports.$inferSelect;
export type Maintenance = typeof maintenances.$inferSelect;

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

/** Texts the admin can edit, one row per page. "landing" holds the front page (see lib/landing.ts). */
export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
