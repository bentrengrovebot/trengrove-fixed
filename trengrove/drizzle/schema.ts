import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  float,
  json,
  bigint,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Weekly upload — one row per uploaded week of HiTrak data.
 * Stores the parsed summary + references to the raw files in S3.
 */
export const weeklyUploads = mysqlTable("weekly_uploads", {
  id: int("id").autoincrement().primaryKey(),
  /** e.g. "23-02-2026 to 28-02-2026" */
  weekLabel: varchar("weekLabel", { length: 64 }).notNull(),
  /** Start date as YYYY-MM-DD for sorting */
  weekStart: varchar("weekStart", { length: 10 }).notNull(),
  /** End date as YYYY-MM-DD for sorting */
  weekEnd: varchar("weekEnd", { length: 10 }).notNull(),
  /** Summary stats stored as JSON */
  totalRevenue: float("totalRevenue").notNull().default(0),
  totalCost: float("totalCost").notNull().default(0),
  grossProfit: float("grossProfit").notNull().default(0),
  margin: float("margin").notNull().default(0),
  totalConsignments: int("totalConsignments").notNull().default(0),
  totalHours: float("totalHours").notNull().default(0),
  activeTrucks: int("activeTrucks").notNull().default(0),
  activeDrivers: int("activeDrivers").notNull().default(0),
  /** S3 URL for the original Runs CSV */
  runsFileUrl: text("runsFileUrl"),
  /** S3 URL for the original Invoice file */
  invoiceFileUrl: text("invoiceFileUrl"),
  /** Upload metadata */
  uploadedBy: int("uploadedBy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type WeeklyUpload = typeof weeklyUploads.$inferSelect;
export type InsertWeeklyUpload = typeof weeklyUploads.$inferInsert;

/**
 * Consignments — individual delivery records from HiTrak.
 * One row per consignment per weekly upload.
 */
export const consignments = mysqlTable("consignments", {
  id: int("id").autoincrement().primaryKey(),
  weeklyUploadId: int("weeklyUploadId").notNull(),
  ref: varchar("ref", { length: 64 }).notNull(),
  runRef: varchar("runRef", { length: 64 }).notNull(),
  runDate: varchar("runDate", { length: 16 }).notNull(),
  driver: varchar("driver", { length: 128 }).notNull(),
  vehicle: varchar("vehicle", { length: 32 }).notNull(),
  vehicleFleet: varchar("vehicleFleet", { length: 32 }),
  status: varchar("status", { length: 32 }),
  pickupName: text("pickupName"),
  pickupAddress: text("pickupAddress"),
  deliveryName: text("deliveryName"),
  deliveryAddress: text("deliveryAddress"),
  activated: varchar("activated", { length: 32 }),
  completed: varchar("completed", { length: 32 }),
  sequence: int("sequence").default(0),
  customer: varchar("customer", { length: 256 }),
  customerCode: varchar("customerCode", { length: 64 }),
  invoiceNumber: varchar("invoiceNumber", { length: 64 }),
  serviceType: varchar("serviceType", { length: 64 }),
  itemCount: int("itemCount").default(0),
  volume: float("volume").default(0),
  weight: float("weight").default(0),
  revenue: float("revenue").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ConsignmentRow = typeof consignments.$inferSelect;
export type InsertConsignment = typeof consignments.$inferInsert;

/**
 * Daily runs — truck-day level summaries.
 * One row per vehicle per day per weekly upload.
 */
export const dailyRuns = mysqlTable("daily_runs", {
  id: int("id").autoincrement().primaryKey(),
  weeklyUploadId: int("weeklyUploadId").notNull(),
  date: varchar("date", { length: 16 }).notNull(),
  vehicle: varchar("vehicle", { length: 32 }).notNull(),
  driver: varchar("driver", { length: 128 }).notNull(),
  runRefs: json("runRefs").$type<string[]>().notNull(),
  consignmentCount: int("consignmentCount").notNull().default(0),
  revenue: float("revenue").notNull().default(0),
  hoursWorked: float("hoursWorked").notNull().default(0),
  wageCost: float("wageCost").notNull().default(0),
  maintCost: float("maintCost").notNull().default(0),
  totalCost: float("totalCost").notNull().default(0),
  profit: float("profit").notNull().default(0),
  margin: float("margin").notNull().default(0),
  revenuePerHour: float("revenuePerHour").notNull().default(0),
  revenuePerDrop: float("revenuePerDrop").notNull().default(0),
  costPerDrop: float("costPerDrop").notNull().default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DailyRunRow = typeof dailyRuns.$inferSelect;
export type InsertDailyRun = typeof dailyRuns.$inferInsert;

// =============================================
// DRIVER APP TABLES
// =============================================

/**
 * Drivers — each driver has a name, PIN for login, and status.
 * Links to HiTrak driver names for data matching.
 */
export const drivers = mysqlTable("drivers", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  /** 4-digit PIN for driver login */
  pin: varchar("pin", { length: 4 }).notNull(),
  /** Phone number for contact */
  phone: varchar("phone", { length: 32 }),
  /** Email for notifications */
  email: varchar("email", { length: 320 }),
  /** HiTrak driver name for matching to delivery data */
  hiTrakName: varchar("hiTrakName", { length: 128 }),
  /** iPayroll employee ID for payroll export */
  ipayrollId: varchar("ipayrollId", { length: 32 }),
  /** Default vehicle assignment */
  defaultVehicle: varchar("defaultVehicle", { length: 32 }),
  /** Employment type */
  employmentType: mysqlEnum("employmentType", ["full-time", "part-time", "casual"]).default("full-time").notNull(),
  /** Hourly rate */
  hourlyRate: float("hourlyRate").default(28.5),
  /** Active status */
  isActive: int("isActive").default(1).notNull(),
  /** Birthday in YYYY-MM-DD format */
  birthday: varchar("birthday", { length: 10 }),
  /** Start date (work anniversary) in YYYY-MM-DD format */
  startDate: varchar("startDate", { length: 10 }),
  /** Connecteam user ID for syncing employee data */
  connecteamUserId: int("connecteamUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Driver = typeof drivers.$inferSelect;;
export type InsertDriver = typeof drivers.$inferInsert;

/**
 * Shifts — clock in/out records for each driver.
 */
export const shifts = mysqlTable("shifts", {
  id: int("id").autoincrement().primaryKey(),
  driverId: int("driverId").notNull(),
  /** Clock-in timestamp (UTC ms) */
  clockIn: bigint("clockIn", { mode: "number" }).notNull(),
  /** Clock-out timestamp (UTC ms), null if still clocked in */
  clockOut: bigint("clockOut", { mode: "number" }),
  /** Total break minutes taken during shift */
  breakMinutes: int("breakMinutes").default(0),
  /** Vehicle used for this shift */
  vehicle: varchar("vehicle", { length: 32 }),
  /** Optional notes from driver */
  notes: text("notes"),
  /** GPS latitude at clock-in */
  clockInLat: float("clockInLat"),
  /** GPS longitude at clock-in */
  clockInLng: float("clockInLng"),
  /** GPS latitude at clock-out */
  clockOutLat: float("clockOutLat"),
  /** GPS longitude at clock-out */
  clockOutLng: float("clockOutLng"),
  /** Geofence zone ID matched at clock-in */
  clockInZoneId: int("clockInZoneId"),
  /** Geofence zone ID matched at clock-out */
  clockOutZoneId: int("clockOutZoneId"),
  /** Shift status */
  status: mysqlEnum("status", ["active", "completed", "edited"]).default("active").notNull(),
  /** Total hours worked (computed on clock-out) */
  totalHours: float("totalHours"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Shift = typeof shifts.$inferSelect;
export type InsertShift = typeof shifts.$inferInsert;

/**
 * Time-off requests — drivers submit, admin approves/declines.
 */
export const timeOffRequests = mysqlTable("time_off_requests", {
  id: int("id").autoincrement().primaryKey(),
  driverId: int("driverId").notNull(),
  /** Type of leave */
  leaveType: mysqlEnum("leaveType", ["annual", "sick", "personal", "unpaid", "other"]).notNull(),
  /** Start date YYYY-MM-DD */
  startDate: varchar("startDate", { length: 10 }).notNull(),
  /** End date YYYY-MM-DD */
  endDate: varchar("endDate", { length: 10 }).notNull(),
  /** Reason / notes */
  reason: text("reason"),
  /** Request status */
  status: mysqlEnum("requestStatus", ["pending", "approved", "declined"]).default("pending").notNull(),
  /** Admin response notes */
  adminNotes: text("adminNotes"),
  /** Who approved/declined */
  reviewedBy: int("reviewedBy"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TimeOffRequest = typeof timeOffRequests.$inferSelect;
export type InsertTimeOffRequest = typeof timeOffRequests.$inferInsert;

// =============================================
// GEOFENCING
// =============================================

/**
 * Geofence zones — circular areas on the map where clock-in/out is allowed.
 * Admin places these via a map editor.
 */
export const geofenceZones = mysqlTable("geofence_zones", {
  id: int("id").autoincrement().primaryKey(),
  /** Human-readable name, e.g. "Trengrove Yard", "Christchurch Depot" */
  name: varchar("name", { length: 128 }).notNull(),
  /** Center latitude */
  lat: float("lat").notNull(),
  /** Center longitude */
  lng: float("lng").notNull(),
  /** Radius in metres */
  radiusMetres: int("radiusMetres").notNull().default(200),
  /** Whether this zone is active */
  isActive: int("isActive").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GeofenceZone = typeof geofenceZones.$inferSelect;
export type InsertGeofenceZone = typeof geofenceZones.$inferInsert;


/* ───────────────────────────── Fleet / Trucks ───────────────────────────── */

/**
 * Trucks — fleet register.
 */
export const trucks = mysqlTable("trucks", {
  id: int("id").autoincrement().primaryKey(),
  registration: varchar("registration", { length: 32 }).notNull(),
  name: varchar("name", { length: 128 }),
  make: varchar("make", { length: 64 }),
  model: varchar("model", { length: 64 }),
  year: int("year"),
  cofDueDate: varchar("cofDueDate", { length: 10 }),
  regoDueDate: varchar("regoDueDate", { length: 10 }),
  rucDueDate: varchar("rucDueDate", { length: 10 }),
  odometer: int("odometer"),
  truckStatus: mysqlEnum("truckStatus", ["active", "maintenance", "decommissioned"]).default("active").notNull(),
  notes: text("notes"),
  photoUrl: text("photoUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Truck = typeof trucks.$inferSelect;
export type InsertTruck = typeof trucks.$inferInsert;

/* ───────────────────────────── SOP / Knowledge Base ───────────────────────────── */

/**
 * SOP categories — group documents by topic (e.g. Safety, Operations, Compliance).
 */
export const sopCategories = mysqlTable("sop_categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  description: text("description"),
  icon: varchar("icon", { length: 64 }), // lucide icon name
  color: varchar("color", { length: 32 }), // hex or tailwind color
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type SopCategory = typeof sopCategories.$inferSelect;
export type InsertSopCategory = typeof sopCategories.$inferInsert;

/**
 * SOP documents — individual standard operating procedures.
 */
export const sopDocuments = mysqlTable("sop_documents", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId").notNull(),
  title: varchar("title", { length: 256 }).notNull(),
  /** Markdown content */
  content: text("content").notNull(),
  /** Version string e.g. "1.0", "2.1" */
  version: varchar("version", { length: 16 }).default("1.0").notNull(),
  status: mysqlEnum("status", ["draft", "published", "archived"]).default("published").notNull(),
  /** Who last edited — admin name */
  lastEditedBy: varchar("lastEditedBy", { length: 128 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type SopDocument = typeof sopDocuments.$inferSelect;
export type InsertSopDocument = typeof sopDocuments.$inferInsert;


/**
 * Projects — group tasks by project.
 */
export const projects = mysqlTable("projects", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  description: text("description"),
  color: varchar("color", { length: 7 }).default("#3b82f6").notNull(),
  status: mysqlEnum("status", ["active", "archived"]).default("active").notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

/**
 * Tasks — individual work items with status, priority, assignee, and links.
 */
export const tasks = mysqlTable("tasks", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description"),
  projectId: int("projectId"),
  assignee: varchar("assignee", { length: 128 }),
  taskStatus: mysqlEnum("taskStatus", ["todo", "in_progress", "done"]).default("todo").notNull(),
  taskPriority: mysqlEnum("taskPriority", ["urgent", "high", "normal", "low"]).default("normal").notNull(),
  dueDate: varchar("dueDate", { length: 10 }),
  sortOrder: int("sortOrder").default(0).notNull(),
  linkedTruckId: int("linkedTruckId"),
  linkedDriverId: int("linkedDriverId"),
  linkedEmailThreadId: int("linkedEmailThreadId"),
  taskSource: mysqlEnum("taskSource", ["manual", "fleet_alert", "system"]).default("manual").notNull(),
  sourceRefId: varchar("sourceRefId", { length: 64 }),
  recurrence: varchar("recurrence", { length: 64 }),
  completedAt: bigint("completedAt", { mode: "number" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;

// =============================================
// INCIDENT REGISTER
// =============================================

/**
 * Incidents — safety incidents, near misses, vehicle damage, etc.
 */
export const incidents = mysqlTable("incidents", {
  id: int("id").autoincrement().primaryKey(),
  /** Incident title / short description */
  title: varchar("title", { length: 256 }).notNull(),
  /** Detailed description of what happened */
  description: text("description"),
  /** Type of incident */
  incidentType: mysqlEnum("incidentType", [
    "vehicle_damage", "near_miss", "injury", "property_damage",
    "load_damage", "traffic_incident", "mechanical_failure", "other"
  ]).default("other").notNull(),
  /** Severity level */
  severity: mysqlEnum("severity", ["low", "medium", "high", "critical"]).default("medium").notNull(),
  /** Current status */
  incidentStatus: mysqlEnum("incidentStatus", ["open", "investigating", "resolved", "closed"]).default("open").notNull(),
  /** Date of incident YYYY-MM-DD */
  incidentDate: varchar("incidentDate", { length: 10 }).notNull(),
  /** Time of incident HH:MM */
  incidentTime: varchar("incidentTime", { length: 5 }),
  /** Location where it happened */
  location: varchar("location", { length: 256 }),
  /** Driver involved (optional) */
  driverId: int("driverId"),
  /** Driver name (for display, in case driver record doesn't exist) */
  driverName: varchar("driverName", { length: 128 }),
  /** Vehicle involved (optional) */
  vehicleId: int("vehicleId"),
  /** Vehicle registration (for display) */
  vehicleRego: varchar("vehicleRego", { length: 32 }),
  /** Corrective action taken or planned */
  correctiveAction: text("correctiveAction"),
  /** Root cause analysis */
  rootCause: text("rootCause"),
  /** Any attached photo/document URLs (JSON array) */
  attachments: json("attachments").$type<string[]>(),
  /** Who reported it */
  reportedBy: varchar("reportedBy", { length: 128 }),
  /** Date resolved YYYY-MM-DD */
  resolvedDate: varchar("resolvedDate", { length: 10 }),
  /** Notes from resolution */
  resolutionNotes: text("resolutionNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Incident = typeof incidents.$inferSelect;
export type InsertIncident = typeof incidents.$inferInsert;

// =============================================
// ASSET REGISTER
// =============================================

/**
 * Assets — equipment, trailers, tools, and other non-truck assets.
 * Trucks are tracked separately in the trucks table.
 */
export const assets = mysqlTable("assets", {
  id: int("id").autoincrement().primaryKey(),
  /** Asset name / identifier */
  name: varchar("name", { length: 128 }).notNull(),
  /** Asset type */
  assetType: mysqlEnum("assetType", [
    "trailer", "forklift", "pallet_jack", "trolley", "straps_chains",
    "gps_unit", "camera", "tool", "safety_equipment", "other"
  ]).default("other").notNull(),
  /** Serial number or registration */
  serialNumber: varchar("serialNumber", { length: 64 }),
  /** Current condition */
  condition: mysqlEnum("assetCondition", ["good", "fair", "poor", "out_of_service"]).default("good").notNull(),
  /** Location or assigned vehicle */
  assignedTo: varchar("assignedTo", { length: 128 }),
  /** Purchase date YYYY-MM-DD */
  purchaseDate: varchar("purchaseDate", { length: 10 }),
  /** Purchase cost */
  purchaseCost: float("purchaseCost"),
  /** Warranty expiry YYYY-MM-DD */
  warrantyExpiry: varchar("warrantyExpiry", { length: 10 }),
  /** Next service/inspection due YYYY-MM-DD */
  nextServiceDue: varchar("nextServiceDue", { length: 10 }),
  /** COF/WOF expiry for trailers YYYY-MM-DD */
  cofExpiry: varchar("cofExpiry", { length: 10 }),
  /** Registration expiry for trailers YYYY-MM-DD */
  regoExpiry: varchar("regoExpiry", { length: 10 }),
  /** Photo URL */
  photoUrl: text("photoUrl"),
  /** Notes */
  notes: text("notes"),
  /** Active or decommissioned */
  assetStatus: mysqlEnum("assetStatus", ["active", "maintenance", "decommissioned"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Asset = typeof assets.$inferSelect;
export type InsertAsset = typeof assets.$inferInsert;


/* ───────────────────────────── Maintenance Records ───────────────────────────── */
/**
 * Maintenance records — track service history, repairs, and inspections for trucks/assets.
 */
export const maintenanceRecords = mysqlTable("maintenance_records", {
  id: int("id").autoincrement().primaryKey(),
  /** Linked truck (optional) */
  truckId: int("truckId"),
  /** Linked asset (optional) */
  assetId: int("assetId"),
  /** Vehicle/asset name for display */
  vehicleName: varchar("vehicleName", { length: 128 }).notNull(),
  /** Type of maintenance */
  maintenanceType: mysqlEnum("maintenanceType", [
    "scheduled_service", "repair", "inspection", "cof_wof",
    "tyre_replacement", "brake_service", "electrical", "body_work", "other"
  ]).default("scheduled_service").notNull(),
  /** Description of work done */
  description: text("description"),
  /** Service provider / workshop */
  provider: varchar("provider", { length: 256 }),
  /** Invoice number */
  invoiceNumber: varchar("invoiceNumber", { length: 64 }),
  /** Invoice URL (uploaded to S3) */
  invoiceUrl: text("invoiceUrl"),
  /** Date of service YYYY-MM-DD */
  serviceDate: varchar("serviceDate", { length: 10 }).notNull(),
  /** Next service due YYYY-MM-DD */
  nextServiceDue: varchar("nextServiceDue", { length: 10 }),
  /** Odometer reading at service */
  odometerReading: int("odometerReading"),
  /** Cost (NZD) */
  cost: float("cost"),
  /** Status */
  maintenanceStatus: mysqlEnum("maintenanceStatus", ["completed", "scheduled", "in_progress", "cancelled"]).default("completed").notNull(),
  /** Notes */
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type MaintenanceRecord = typeof maintenanceRecords.$inferSelect;
export type InsertMaintenanceRecord = typeof maintenanceRecords.$inferInsert;

/* ───────────────────────────── Fuel Records ───────────────────────────── */
/**
 * Fuel records — monthly fuel data uploads for cost tracking and comparison.
 */
export const fuelRecords = mysqlTable("fuel_records", {
  id: int("id").autoincrement().primaryKey(),
  /** Linked truck */
  truckId: int("truckId"),
  /** Vehicle registration for display */
  vehicleRego: varchar("vehicleRego", { length: 32 }).notNull(),
  /** Fill date YYYY-MM-DD */
  fillDate: varchar("fillDate", { length: 10 }).notNull(),
  /** Litres filled */
  litres: float("litres").notNull(),
  /** Cost per litre (NZD) */
  costPerLitre: float("costPerLitre"),
  /** Total cost (NZD) */
  totalCost: float("totalCost").notNull(),
  /** Odometer reading at fill */
  odometerReading: int("odometerReading"),
  /** Fuel station / supplier */
  station: varchar("station", { length: 256 }),
  /** Fuel type */
  fuelType: mysqlEnum("fuelType", ["diesel", "petrol", "adblue", "other"]).default("diesel").notNull(),
  /** Receipt URL (uploaded to S3) */
  receiptUrl: text("receiptUrl"),
  /** Notes */
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type FuelRecord = typeof fuelRecords.$inferSelect;
export type InsertFuelRecord = typeof fuelRecords.$inferInsert;

/* ───────────────────────────── Truck Checks (Pre-Trip Inspections) ───────────────────────────── */
/**
 * Truck checks — daily pre-trip inspection forms completed by drivers.
 */
export const truckChecks = mysqlTable("truck_checks", {
  id: int("id").autoincrement().primaryKey(),
  /** Driver who performed the check */
  driverId: int("driverId").notNull(),
  /** Driver name for display */
  driverName: varchar("driverName", { length: 128 }).notNull(),
  /** Truck checked */
  truckId: int("truckId"),
  /** Vehicle registration */
  vehicleRego: varchar("vehicleRego", { length: 32 }).notNull(),
  /** Check date YYYY-MM-DD */
  checkDate: varchar("checkDate", { length: 10 }).notNull(),
  /** Check type */
  checkType: mysqlEnum("checkType", ["pre_trip", "post_trip", "weekly"]).default("pre_trip").notNull(),
  /** Odometer reading */
  odometerReading: int("odometerReading"),
  /** Overall result */
  checkResult: mysqlEnum("checkResult", ["pass", "fail", "pass_with_defects"]).default("pass").notNull(),
  /** JSON array of check items: [{item: string, status: "ok"|"defect"|"na", notes?: string}] */
  checkItems: json("checkItems"),
  /** Defects found (summary) */
  defectsSummary: text("defectsSummary"),
  /** Driver signature (base64 or URL) */
  signatureUrl: text("signatureUrl"),
  /** Notes */
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type TruckCheck = typeof truckChecks.$inferSelect;
export type InsertTruckCheck = typeof truckChecks.$inferInsert;

/* ───────────────────────────── Performance Log ───────────────────────────── */
/**
 * Performance log — track driver performance, warnings, commendations.
 */
export const performanceLogs = mysqlTable("performance_logs", {
  id: int("id").autoincrement().primaryKey(),
  /** Driver this entry is about */
  driverId: int("driverId").notNull(),
  /** Driver name for display */
  driverName: varchar("driverName", { length: 128 }).notNull(),
  /** Type of entry */
  entryType: mysqlEnum("entryType", [
    "commendation", "warning", "coaching", "incident_note",
    "customer_feedback", "safety_observation", "other"
  ]).default("other").notNull(),
  /** Severity / impact */
  severity: mysqlEnum("performanceSeverity", ["positive", "neutral", "minor", "major", "critical"]).default("neutral").notNull(),
  /** Date YYYY-MM-DD */
  entryDate: varchar("entryDate", { length: 10 }).notNull(),
  /** Title / subject */
  title: varchar("title", { length: 256 }).notNull(),
  /** Detailed description */
  description: text("description"),
  /** Action taken or required */
  actionTaken: text("actionTaken"),
  /** Follow-up date YYYY-MM-DD */
  followUpDate: varchar("followUpDate", { length: 10 }),
  /** Linked incident ID (optional) */
  incidentId: int("incidentId"),
  /** Recorded by (admin name) */
  recordedBy: varchar("recordedBy", { length: 128 }),
  /** Status */
  performanceStatus: mysqlEnum("performanceStatus", ["open", "acknowledged", "resolved", "closed"]).default("open").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type PerformanceLog = typeof performanceLogs.$inferSelect;
export type InsertPerformanceLog = typeof performanceLogs.$inferInsert;

/* ───────────────────────────── Daily Roster ───────────────────────────── */
/**
 * Daily rosters — one record per day capturing the overall plan.
 */
export const dailyRosters = mysqlTable("daily_rosters", {
  id: int("id").autoincrement().primaryKey(),
  /** Roster date YYYY-MM-DD */
  rosterDate: varchar("rosterDate", { length: 10 }).notNull(),
  /** General notes for the day */
  notes: text("notes"),
  /** Who created/last edited */
  createdBy: varchar("createdBy", { length: 128 }),
  /** Status */
  rosterStatus: mysqlEnum("rosterStatus", ["draft", "published"]).default("draft").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type DailyRoster = typeof dailyRosters.$inferSelect;
export type InsertDailyRoster = typeof dailyRosters.$inferInsert;

/**
 * Roster assignments — one row per driver assignment on a given roster.
 * Captures driver, offsider, department/customer, truck, and three-seater truck.
 */
export const rosterAssignments = mysqlTable("roster_assignments", {
  id: int("id").autoincrement().primaryKey(),
  /** Link to the daily roster */
  rosterId: int("rosterId").notNull(),
  /** Driver assigned */
  driverId: int("driverId").notNull(),
  /** Driver name for display */
  driverName: varchar("driverName", { length: 128 }).notNull(),
  /** Offsider driver ID (nullable) */
  offsiderId: int("offsiderId"),
  /** Offsider name for display */
  offsiderName: varchar("offsiderName", { length: 128 }),
  /** Department or customer for this run */
  department: varchar("department", { length: 256 }),
  /** Primary truck assigned */
  truckId: int("truckId"),
  /** Truck registration for display */
  truckRego: varchar("truckRego", { length: 32 }),
  /** Truck used for the run (may differ from primary) */
  usedTruckRego: varchar("usedTruckRego", { length: 32 }),
  /** Three-seater truck assignment */
  threeSeaterTruckRego: varchar("threeSeaterTruckRego", { length: 32 }),
  /** Sort order within the roster */
  sortOrder: int("sortOrder").default(0).notNull(),
  /** Notes for this assignment */
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type RosterAssignment = typeof rosterAssignments.$inferSelect;
export type InsertRosterAssignment = typeof rosterAssignments.$inferInsert;

/**
 * Truck day status — track which trucks are off-road for a given day.
 */
export const truckDayStatus = mysqlTable("truck_day_status", {
  id: int("id").autoincrement().primaryKey(),
  /** Date YYYY-MM-DD */
  statusDate: varchar("statusDate", { length: 10 }).notNull(),
  /** Truck ID */
  truckId: int("truckId").notNull(),
  /** Truck registration for display */
  truckRego: varchar("truckRego", { length: 32 }).notNull(),
  /** Is this truck off the road today? */
  isOffRoad: int("isOffRoad").default(0).notNull(),
  /** Reason for being off-road */
  reason: text("reason"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type TruckDayStatus = typeof truckDayStatus.$inferSelect;
export type InsertTruckDayStatus = typeof truckDayStatus.$inferInsert;

/* ───────────────────────────── Roles & Responsibilities ───────────────────────────── */
/**
 * Roles — job roles within the organisation (e.g. Transport Manager, Driver Class 5).
 */
export const roles = mysqlTable("roles", {
  id: int("id").autoincrement().primaryKey(),
  /** Role title */
  title: varchar("title", { length: 256 }).notNull(),
  /** Role description / purpose */
  description: text("description"),
  /** Department this role belongs to */
  department: varchar("department", { length: 128 }),
  /** Key accountabilities (high-level responsibilities) stored as JSON array of strings */
  accountabilities: json("accountabilities").$type<string[]>(),
  /** Sort order for display */
  sortOrder: int("sortOrder").default(0).notNull(),
  /** Whether this role is active */
  isActive: int("isActive").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Role = typeof roles.$inferSelect;
export type InsertRole = typeof roles.$inferInsert;

/**
 * Role tasks — recurring duties/tasks tied to a role.
 * These are the things that need to be handed over when someone goes on leave.
 */
export const roleTasks = mysqlTable("role_tasks", {
  id: int("id").autoincrement().primaryKey(),
  /** Link to the role */
  roleId: int("roleId").notNull(),
  /** Task title */
  title: varchar("title", { length: 256 }).notNull(),
  /** Task description */
  description: text("description"),
  /** How often this task recurs */
  frequency: mysqlEnum("taskFrequency", ["daily", "weekly", "fortnightly", "monthly", "as_needed"]).default("weekly").notNull(),
  /** Day of week for weekly tasks (0=Sun, 1=Mon, ...) */
  dayOfWeek: int("dayOfWeek"),
  /** Day of month for monthly tasks */
  dayOfMonth: int("dayOfMonth"),
  /** Priority */
  priority: mysqlEnum("taskPriority", ["critical", "high", "medium", "low"]).default("medium").notNull(),
  /** Whether this task is active */
  isActive: int("isActive").default(1).notNull(),
  /** Sort order within the role */
  sortOrder: int("taskSortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type RoleTask = typeof roleTasks.$inferSelect;
export type InsertRoleTask = typeof roleTasks.$inferInsert;

/**
 * Role assignments — who currently holds each role.
 * A person can hold multiple roles, and a role can be held by multiple people.
 */
export const roleAssignments = mysqlTable("role_assignments", {
  id: int("id").autoincrement().primaryKey(),
  /** Link to the role */
  roleId: int("roleId").notNull(),
  /** Driver/staff member assigned to this role */
  driverId: int("driverId").notNull(),
  /** Staff member name for display */
  staffName: varchar("staffName", { length: 128 }).notNull(),
  /** Whether this is the primary holder of the role */
  isPrimary: int("isPrimary").default(1).notNull(),
  /** Start date of assignment YYYY-MM-DD */
  startDate: varchar("assignmentStartDate", { length: 10 }),
  /** End date (null = ongoing) */
  endDate: varchar("assignmentEndDate", { length: 10 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type RoleAssignment = typeof roleAssignments.$inferSelect;
export type InsertRoleAssignment = typeof roleAssignments.$inferInsert;

/**
 * Handovers — generated when a role holder goes on leave.
 * Tracks which tasks need delegation and their status.
 */
export const handovers = mysqlTable("handovers", {
  id: int("id").autoincrement().primaryKey(),
  /** The person going on leave */
  driverId: int("driverId").notNull(),
  /** Staff name for display */
  staffName: varchar("handoverStaffName", { length: 128 }).notNull(),
  /** Linked time-off request */
  timeOffRequestId: int("timeOffRequestId"),
  /** Leave start date YYYY-MM-DD */
  leaveStart: varchar("leaveStart", { length: 10 }).notNull(),
  /** Leave end date YYYY-MM-DD */
  leaveEnd: varchar("leaveEnd", { length: 10 }).notNull(),
  /** Overall handover status */
  handoverStatus: mysqlEnum("handoverStatus", ["pending", "partial", "complete"]).default("pending").notNull(),
  /** Notes from the person going on leave */
  notes: text("handoverNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Handover = typeof handovers.$inferSelect;
export type InsertHandover = typeof handovers.$inferInsert;

/**
 * Handover delegations — individual task delegations within a handover.
 */
export const handoverDelegations = mysqlTable("handover_delegations", {
  id: int("id").autoincrement().primaryKey(),
  /** Link to the handover */
  handoverId: int("handoverId").notNull(),
  /** The role task being delegated */
  roleTaskId: int("roleTaskId").notNull(),
  /** Task title for display */
  taskTitle: varchar("delegationTaskTitle", { length: 256 }).notNull(),
  /** Who it's delegated to (null = unassigned) */
  delegateDriverId: int("delegateDriverId"),
  /** Delegate name for display */
  delegateName: varchar("delegateName", { length: 128 }),
  /** Delegation status */
  delegationStatus: mysqlEnum("delegationStatus", ["unassigned", "assigned", "accepted", "completed"]).default("unassigned").notNull(),
  /** Notes for the delegate */
  delegationNotes: text("delegationNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type HandoverDelegation = typeof handoverDelegations.$inferSelect;
export type InsertHandoverDelegation = typeof handoverDelegations.$inferInsert;

/* ───────────────────────────── Driver Progression / Gamification ───────────────────────────── */

/**
 * Progression levels — configurable tiers drivers can advance through.
 * Default: Starter → Reliable → Skilled → Senior → Elite
 */
export const progressionLevels = mysqlTable("progression_levels", {
  id: int("id").autoincrement().primaryKey(),
  /** Level number (1 = lowest, higher = better) */
  levelNumber: int("levelNumber").notNull(),
  /** Display name e.g. "Starter", "Reliable", "Skilled" */
  name: varchar("name", { length: 128 }).notNull(),
  /** Short description of what this level means */
  description: text("description"),
  /** Colour for badges/UI (hex) */
  color: varchar("color", { length: 16 }).default("#6b7280").notNull(),
  /** Icon name (lucide) */
  icon: varchar("icon", { length: 64 }).default("shield").notNull(),
  /** Minimum tenure in months to qualify */
  minTenureMonths: int("minTenureMonths").default(0).notNull(),
  /** Minimum truck check compliance % (0-100) */
  minTruckCheckPct: int("minTruckCheckPct").default(0).notNull(),
  /** Minimum attendance rate % (0-100) */
  minAttendancePct: int("minAttendancePct").default(0).notNull(),
  /** Minimum number of SOPs/training docs read */
  minTrainingCount: int("minTrainingCount").default(0).notNull(),
  /** Maximum performance warnings allowed (lower = stricter) */
  maxWarnings: int("maxWarnings").default(99).notNull(),
  /** Minimum commendations required */
  minCommendations: int("minCommendations").default(0).notNull(),
  /** Suggested hourly rate for this level (NZD) — guidance for pay conversations */
  suggestedRate: float("suggestedRate"),
  /** Whether this level is active */
  isActive: int("isActive").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type ProgressionLevel = typeof progressionLevels.$inferSelect;
export type InsertProgressionLevel = typeof progressionLevels.$inferInsert;

/**
 * Driver progression — tracks each driver's current level and metric snapshots.
 * Updated periodically or on-demand when admin reviews.
 */
export const driverProgression = mysqlTable("driver_progression", {
  id: int("id").autoincrement().primaryKey(),
  /** Driver */
  driverId: int("driverId").notNull(),
  /** Current level ID */
  currentLevelId: int("currentLevelId"),
  /** Snapshot: tenure in months */
  tenureMonths: int("tenureMonths").default(0).notNull(),
  /** Snapshot: truck check compliance % */
  truckCheckPct: int("truckCheckPct").default(0).notNull(),
  /** Snapshot: attendance rate % */
  attendancePct: int("attendancePct").default(0).notNull(),
  /** Snapshot: training/SOP docs completed */
  trainingCount: int("trainingCount").default(0).notNull(),
  /** Snapshot: active warnings count */
  warningCount: int("warningCount").default(0).notNull(),
  /** Snapshot: commendations count */
  commendationCount: int("commendationCount").default(0).notNull(),
  /** Overall score (0-100) computed from weighted metrics */
  overallScore: int("overallScore").default(0).notNull(),
  /** Next level ID (what they're working toward) */
  nextLevelId: int("nextLevelId"),
  /** Admin notes on this driver's progression */
  adminNotes: text("adminNotes"),
  /** Last time metrics were recalculated */
  lastCalculated: timestamp("lastCalculated").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type DriverProgression = typeof driverProgression.$inferSelect;
export type InsertDriverProgression = typeof driverProgression.$inferInsert;

/**
 * Progression history — log of level changes for each driver.
 */
export const progressionHistory = mysqlTable("progression_history", {
  id: int("id").autoincrement().primaryKey(),
  /** Driver */
  driverId: int("driverId").notNull(),
  /** Driver name for display */
  driverName: varchar("driverName", { length: 128 }).notNull(),
  /** Previous level ID (null if first assignment) */
  fromLevelId: int("fromLevelId"),
  /** New level ID */
  toLevelId: int("toLevelId").notNull(),
  /** Reason for change */
  reason: text("reason"),
  /** Who triggered the change */
  changedBy: varchar("changedBy", { length: 128 }),
  /** Snapshot of metrics at time of change */
  metricsSnapshot: json("metricsSnapshot").$type<{
    tenureMonths: number;
    truckCheckPct: number;
    attendancePct: number;
    trainingCount: number;
    warningCount: number;
    commendationCount: number;
    overallScore: number;
  }>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type ProgressionHistoryRow = typeof progressionHistory.$inferSelect;
export type InsertProgressionHistory = typeof progressionHistory.$inferInsert;
