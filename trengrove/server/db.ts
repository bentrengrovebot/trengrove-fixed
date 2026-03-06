import { eq, and, gte, lte, desc, isNull, asc, or, like, sql, not } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser, users,
  drivers, InsertDriver, Driver,
  shifts, InsertShift, Shift,
  timeOffRequests, InsertTimeOffRequest, TimeOffRequest,
  geofenceZones, InsertGeofenceZone, GeofenceZone,
  sopCategories, InsertSopCategory, SopCategory,
  sopDocuments, InsertSopDocument, SopDocument,
  projects, InsertProject, Project,
  tasks, InsertTask, Task,
  trucks, InsertTruck, Truck,
  incidents, InsertIncident, Incident,
  assets, InsertAsset, Asset,
  maintenanceRecords, InsertMaintenanceRecord, MaintenanceRecord,
  fuelRecords, InsertFuelRecord, FuelRecord,
  truckChecks, InsertTruckCheck, TruckCheck,
  performanceLogs, InsertPerformanceLog, PerformanceLog,
  dailyRosters, InsertDailyRoster, DailyRoster,
  rosterAssignments, InsertRosterAssignment, RosterAssignment,
  truckDayStatus, InsertTruckDayStatus, TruckDayStatus,
  roles, InsertRole, Role,
  roleTasks, InsertRoleTask, RoleTask,
  roleAssignments, InsertRoleAssignment, RoleAssignment,
  handovers, InsertHandover, Handover,
  handoverDelegations, InsertHandoverDelegation, HandoverDelegation,
  progressionLevels, InsertProgressionLevel, ProgressionLevel,
  driverProgression, InsertDriverProgression, DriverProgression,
  progressionHistory, InsertProgressionHistory, ProgressionHistoryRow,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// =============================================
// DRIVER QUERIES
// =============================================

/** Get all active drivers */
export async function getAllDrivers(activeOnly = true) {
  const db = await getDb();
  if (!db) return [];
  if (activeOnly) {
    return db.select().from(drivers).where(eq(drivers.isActive, 1)).orderBy(asc(drivers.name));
  }
  return db.select().from(drivers).orderBy(asc(drivers.name));
}

/** Get a driver by ID */
export async function getDriverById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(drivers).where(eq(drivers.id, id)).limit(1);
  return result[0];
}

/** Get a driver by PIN */
export async function getDriverByPin(pin: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(drivers)
    .where(and(eq(drivers.pin, pin), eq(drivers.isActive, 1)))
    .limit(1);
  return result[0];
}

/** Get a driver by Connecteam user ID */
export async function getDriverByConnecteamId(connecteamUserId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(drivers)
    .where(eq(drivers.connecteamUserId, connecteamUserId))
    .limit(1);
  return result[0];
}

/** Create a new driver (validates PIN uniqueness) */
export async function createDriver(driver: InsertDriver) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Check PIN uniqueness before insert
  if (driver.pin) {
    const existing = await db.select({ id: drivers.id }).from(drivers)
      .where(and(eq(drivers.pin, driver.pin), eq(drivers.isActive, 1)))
      .limit(1);
    if (existing.length > 0) {
      throw new Error(`PIN already in use by another active driver`);
    }
  }
  const result = await db.insert(drivers).values(driver);
  return result[0].insertId;
}

/** Update a driver (validates PIN uniqueness if PIN is being changed) */
export async function updateDriver(id: number, data: Partial<InsertDriver>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Check PIN uniqueness if PIN is being updated
  if (data.pin) {
    const existing = await db.select({ id: drivers.id }).from(drivers)
      .where(and(
        eq(drivers.pin, data.pin),
        eq(drivers.isActive, 1),
        not(eq(drivers.id, id))
      ))
      .limit(1);
    if (existing.length > 0) {
      throw new Error(`PIN already in use by another active driver`);
    }
  }
  await db.update(drivers).set(data).where(eq(drivers.id, id));
}

// =============================================
// SHIFT QUERIES
// =============================================

/** Get active shift for a driver (clocked in, not yet clocked out) */
export async function getActiveShift(driverId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(shifts)
    .where(and(eq(shifts.driverId, driverId), eq(shifts.status, "active")))
    .limit(1);
  return result[0];
}

/** Clock in — create a new shift */
export async function clockIn(
  driverId: number,
  vehicle?: string,
  gps?: { lat: number; lng: number; zoneId?: number }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const now = Date.now();
  const result = await db.insert(shifts).values({
    driverId,
    clockIn: now,
    vehicle: vehicle || null,
    status: "active",
    clockInLat: gps?.lat ?? null,
    clockInLng: gps?.lng ?? null,
    clockInZoneId: gps?.zoneId ?? null,
  });
  return { id: result[0].insertId, clockIn: now };
}

/** Clock out — complete an active shift */export async function clockOut( shiftId: number,
  breakMinutes = 0,
  notes?: string,
  gps?: { lat: number; lng: number; zoneId?: number }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const shiftRow = await db.select().from(shifts).where(eq(shifts.id, shiftId)).limit(1);
  if (!shiftRow[0]) throw new Error("Shift not found");

  const now = Date.now();
  const totalMs = now - shiftRow[0].clockIn;
  const totalHours = Math.round(((totalMs / 3600000) - (breakMinutes / 60)) * 100) / 100;

  await db.update(shifts).set({
    clockOut: now,
    breakMinutes,
    notes: notes || null,
    status: "completed",
    totalHours: Math.max(0, totalHours),
    clockOutLat: gps?.lat ?? null,
    clockOutLng: gps?.lng ?? null,
    clockOutZoneId: gps?.zoneId ?? null,
  }).where(eq(shifts.id, shiftId));

  return { clockOut: now, totalHours: Math.max(0, totalHours) };
}

/** Get shift history for a driver */
export async function getShiftHistory(driverId: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(shifts)
    .where(eq(shifts.driverId, driverId))
    .orderBy(desc(shifts.clockIn))
    .limit(limit);
}

/** Get all shifts in a date range (for admin) */
export async function getAllShifts(startMs: number, endMs: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    shift: shifts,
    driverName: drivers.name,
  })
    .from(shifts)
    .innerJoin(drivers, eq(shifts.driverId, drivers.id))
    .where(and(gte(shifts.clockIn, startMs), lte(shifts.clockIn, endMs)))
    .orderBy(desc(shifts.clockIn));
}

// =============================================
// TIME-OFF REQUEST QUERIES
// =============================================

/** Create a time-off request */
export async function createTimeOffRequest(req: InsertTimeOffRequest) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(timeOffRequests).values(req);
  return result[0].insertId;
}

/** Get time-off requests for a driver */
export async function getDriverTimeOffRequests(driverId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(timeOffRequests)
    .where(eq(timeOffRequests.driverId, driverId))
    .orderBy(desc(timeOffRequests.createdAt));
}

/** Get all pending time-off requests (for admin) */
export async function getPendingTimeOffRequests() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    request: timeOffRequests,
    driverName: drivers.name,
  })
    .from(timeOffRequests)
    .innerJoin(drivers, eq(timeOffRequests.driverId, drivers.id))
    .where(eq(timeOffRequests.status, "pending"))
    .orderBy(asc(timeOffRequests.startDate));
}

/** Get all time-off requests (for admin) */
export async function getAllTimeOffRequests() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    request: timeOffRequests,
    driverName: drivers.name,
  })
    .from(timeOffRequests)
    .innerJoin(drivers, eq(timeOffRequests.driverId, drivers.id))
    .orderBy(desc(timeOffRequests.createdAt));
}

// =============================================
// GEOFENCE QUERIES
// =============================================

/** Get all geofence zones */
export async function getAllGeofenceZones(activeOnly = true) {
  const db = await getDb();
  if (!db) return [];
  if (activeOnly) {
    return db.select().from(geofenceZones).where(eq(geofenceZones.isActive, 1));
  }
  return db.select().from(geofenceZones);
}

/** Get a geofence zone by ID */
export async function getGeofenceZoneById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(geofenceZones).where(eq(geofenceZones.id, id)).limit(1);
  return result[0];
}

/** Create a geofence zone */
export async function createGeofenceZone(zone: InsertGeofenceZone) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(geofenceZones).values(zone);
  return result[0].insertId;
}

/** Update a geofence zone */
export async function updateGeofenceZone(id: number, data: Partial<InsertGeofenceZone>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(geofenceZones).set(data).where(eq(geofenceZones.id, id));
}

/** Delete a geofence zone */
export async function deleteGeofenceZone(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(geofenceZones).where(eq(geofenceZones.id, id));
}

/**
 * Check if a GPS point is inside any active geofence zone.
 * Uses the Haversine formula to calculate distance.
 * Returns the matching zone or null.
 */
export async function checkPointInGeofence(
  lat: number,
  lng: number,
  gpsAccuracy?: number
): Promise<{ zone: GeofenceZone; distance: number } | null> {
  const zones = await getAllGeofenceZones(true);
  // Add GPS accuracy tolerance (minimum 20m buffer for phone GPS drift)
  const accuracyBuffer = Math.max(gpsAccuracy ?? 20, 20);
  let closestZone: GeofenceZone | null = null;
  let closestDistance = Infinity;

  for (const zone of zones) {
    const distance = haversineDistance(lat, lng, zone.lat, zone.lng);
    // Allow zone radius + GPS accuracy buffer
    if (distance <= zone.radiusMetres + accuracyBuffer) {
      return { zone, distance: Math.round(distance) };
    }
    if (distance < closestDistance) {
      closestDistance = distance;
      closestZone = zone;
    }
  }
  return null;
}

/**
 * Get distance to the nearest geofence zone (for error messages).
 */
export async function getDistanceToNearestZone(
  lat: number,
  lng: number
): Promise<{ zone: GeofenceZone; distance: number } | null> {
  const zones = await getAllGeofenceZones(true);
  let closest: { zone: GeofenceZone; distance: number } | null = null;
  for (const zone of zones) {
    const distance = haversineDistance(lat, lng, zone.lat, zone.lng);
    if (!closest || distance < closest.distance) {
      closest = { zone, distance: Math.round(distance) };
    }
  }
  return closest;
}

/**
 * Haversine formula — distance between two GPS points in metres.
 */
function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371000; // Earth radius in metres
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// =============================================
// PAYROLL QUERIES
// =============================================

/** Get completed shifts for a date range (for payroll export) */
export async function getShiftsForPayroll(startMs: number, endMs: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    shift: shifts,
    driverName: drivers.name,
    ipayrollId: drivers.ipayrollId,
    employmentType: drivers.employmentType,
    hourlyRate: drivers.hourlyRate,
  })
    .from(shifts)
    .innerJoin(drivers, eq(shifts.driverId, drivers.id))
    .where(and(
      eq(shifts.status, "completed"),
      gte(shifts.clockIn, startMs),
      lte(shifts.clockIn, endMs),
    ))
    .orderBy(asc(drivers.name), asc(shifts.clockIn));
}

/** Get approved time-off requests that overlap a date range */
export async function getApprovedTimeOffForPeriod(startDate: string, endDate: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    request: timeOffRequests,
    driverName: drivers.name,
    ipayrollId: drivers.ipayrollId,
  })
    .from(timeOffRequests)
    .innerJoin(drivers, eq(timeOffRequests.driverId, drivers.id))
    .where(and(
      eq(timeOffRequests.status, "approved"),
      lte(timeOffRequests.startDate, endDate),
      gte(timeOffRequests.endDate, startDate),
    ))
    .orderBy(asc(drivers.name));
}

/** Approve or decline a time-off request */
export async function reviewTimeOffRequest(
  requestId: number,
  status: "approved" | "declined",
  reviewedBy: number,
  adminNotes?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(timeOffRequests).set({
    status,
    reviewedBy,
    adminNotes: adminNotes || null,
    reviewedAt: new Date(),
  }).where(eq(timeOffRequests.id, requestId));
}


/* ───────────────────────────── SOP / Knowledge Base ───────────────────────────── */

export async function getAllSopCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(sopCategories).orderBy(sopCategories.sortOrder);
}

export async function createSopCategory(data: Omit<InsertSopCategory, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(sopCategories).values(data).$returningId();
  return result;
}

export async function updateSopCategory(id: number, data: Partial<Omit<InsertSopCategory, "id" | "createdAt" | "updatedAt">>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(sopCategories).set(data).where(eq(sopCategories.id, id));
}

export async function deleteSopCategory(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(sopDocuments).where(eq(sopDocuments.categoryId, id));
  await db.delete(sopCategories).where(eq(sopCategories.id, id));
}

export async function getSopDocuments(categoryId?: number) {
  const db = await getDb();
  if (!db) return [];
  if (categoryId) {
    return db.select().from(sopDocuments)
      .where(and(eq(sopDocuments.categoryId, categoryId), eq(sopDocuments.status, "published")))
      .orderBy(sopDocuments.title);
  }
  return db.select().from(sopDocuments)
    .where(eq(sopDocuments.status, "published"))
    .orderBy(sopDocuments.title);
}

export async function getSopDocumentById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [doc] = await db.select().from(sopDocuments).where(eq(sopDocuments.id, id));
  return doc || null;
}

export async function createSopDocument(data: Omit<InsertSopDocument, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(sopDocuments).values(data).$returningId();
  return result;
}

export async function updateSopDocument(id: number, data: Partial<Omit<InsertSopDocument, "id" | "createdAt" | "updatedAt">>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(sopDocuments).set(data).where(eq(sopDocuments.id, id));
}

export async function deleteSopDocument(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(sopDocuments).where(eq(sopDocuments.id, id));
}

export async function searchSopDocuments(query: string) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(sopDocuments)
    .where(
      and(
        eq(sopDocuments.status, "published"),
        or(
          like(sopDocuments.title, `%${query}%`),
          like(sopDocuments.content, `%${query}%`)
        )
      )
    )
    .orderBy(sopDocuments.title);
}

export async function getAllSopDocumentsForRag() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: sopDocuments.id,
    title: sopDocuments.title,
    content: sopDocuments.content,
    categoryId: sopDocuments.categoryId,
  }).from(sopDocuments)
    .where(eq(sopDocuments.status, "published"));
}


/* ───────────────────────────── Projects & Tasks ───────────────────────────── */

export async function getAllProjects(includeArchived = false) {
  const db = await getDb();
  if (!db) return [];
  if (includeArchived) {
    return db.select().from(projects).orderBy(projects.sortOrder);
  }
  return db.select().from(projects).where(eq(projects.status, "active")).orderBy(projects.sortOrder);
}

export async function getProjectById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select().from(projects).where(eq(projects.id, id));
  return row || null;
}

export async function createProject(data: Omit<InsertProject, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(projects).values(data).$returningId();
  return result.id;
}

export async function updateProject(id: number, data: Partial<Omit<InsertProject, "id" | "createdAt" | "updatedAt">>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(projects).set(data).where(eq(projects.id, id));
}

export async function deleteProject(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Unlink tasks from this project
  await db.update(tasks).set({ projectId: null }).where(eq(tasks.projectId, id));
  await db.delete(projects).where(eq(projects.id, id));
}

export async function getAllTasks(filters?: {
  status?: string;
  priority?: string;
  projectId?: number;
  assignee?: string;
}) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (filters?.status) {
    conditions.push(eq(tasks.taskStatus, filters.status as "todo" | "in_progress" | "done"));
  }
  if (filters?.priority) {
    conditions.push(eq(tasks.taskPriority, filters.priority as "urgent" | "high" | "normal" | "low"));
  }
  if (filters?.projectId) {
    conditions.push(eq(tasks.projectId, filters.projectId));
  }
  if (filters?.assignee) {
    conditions.push(eq(tasks.assignee, filters.assignee));
  }
  if (conditions.length > 0) {
    return db.select().from(tasks).where(and(...conditions)).orderBy(tasks.sortOrder);
  }
  return db.select().from(tasks).orderBy(tasks.sortOrder);
}

export async function getTaskById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select().from(tasks).where(eq(tasks.id, id));
  return row || null;
}

export async function createTask(data: Omit<InsertTask, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const [result] = await db.insert(tasks).values(data).$returningId();
  return result.id;
}

export async function updateTask(id: number, data: Partial<Omit<InsertTask, "id" | "createdAt" | "updatedAt">>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(tasks).set(data).where(eq(tasks.id, id));
}

export async function deleteTask(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(tasks).where(eq(tasks.id, id));
}

export async function reorderTasks(updates: { id: number; sortOrder: number }[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  for (const u of updates) {
    await db.update(tasks).set({ sortOrder: u.sortOrder }).where(eq(tasks.id, u.id));
  }
}

export async function getTaskStats() {
  const db = await getDb();
  if (!db) return { todo: 0, inProgress: 0, done: 0, overdue: 0 };
  const allTasks = await db.select().from(tasks);
  const today = new Date().toISOString().slice(0, 10);
  return {
    todo: allTasks.filter(t => t.taskStatus === "todo").length,
    inProgress: allTasks.filter(t => t.taskStatus === "in_progress").length,
    done: allTasks.filter(t => t.taskStatus === "done").length,
    overdue: allTasks.filter(t => t.dueDate && t.dueDate < today && t.taskStatus !== "done").length,
  };
}


/* ───────────────────────────── Fleet / Trucks ───────────────────────────── */

export async function getAllTrucks() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(trucks).orderBy(trucks.registration);
}

export async function getTruckById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select().from(trucks).where(eq(trucks.id, id));
  return row || null;
}

// ─── Celebrations ───────────────────────────────────────────────

export interface Celebration {
  driverId: number;
  driverName: string;
  type: "birthday" | "anniversary";
  date: string; // YYYY-MM-DD
  daysUntil: number;
  isToday: boolean;
  years?: number; // for anniversaries
}

export async function getUpcomingCelebrations(days: number = 30): Promise<Celebration[]> {
  const db = await getDb();
  if (!db) return [];

  const allDrivers = await db
    .select()
    .from(drivers)
    .where(eq(drivers.isActive, 1));

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayMonth = today.getMonth();
  const todayDate = today.getDate();
  const todayYear = today.getFullYear();

  const celebrations: Celebration[] = [];

  for (const driver of allDrivers) {
    // Birthday
    if (driver.birthday) {
      const [bYear, bMonth, bDay] = driver.birthday.split("-").map(Number);
      const bm = bMonth - 1; // zero-indexed month
      let nextBirthday = new Date(todayYear, bm, bDay);
      if (nextBirthday < today) {
        nextBirthday = new Date(todayYear + 1, bm, bDay);
      }
      const diffMs = nextBirthday.getTime() - today.getTime();
      const daysUntil = Math.round(diffMs / 86400000);
      if (daysUntil <= days) {
        celebrations.push({
          driverId: driver.id,
          driverName: driver.name,
          type: "birthday",
          date: driver.birthday,
          daysUntil,
          isToday: daysUntil === 0,
        });
      }
    }

    // Work anniversary
    if (driver.startDate) {
      const [sYear, sMonth, sDay] = driver.startDate.split("-").map(Number);
      const sm = sMonth - 1;
      let nextAnniv = new Date(todayYear, sm, sDay);
      if (nextAnniv < today) {
        nextAnniv = new Date(todayYear + 1, sm, sDay);
      }
      const diffMs = nextAnniv.getTime() - today.getTime();
      const daysUntil = Math.round(diffMs / 86400000);
      const years = nextAnniv.getFullYear() - sYear;
      if (daysUntil <= days && years > 0) {
        celebrations.push({
          driverId: driver.id,
          driverName: driver.name,
          type: "anniversary",
          date: driver.startDate,
          daysUntil,
          isToday: daysUntil === 0,
          years,
        });
      }
    }
  }

  celebrations.sort((a, b) => a.daysUntil - b.daysUntil);
  return celebrations;
}

// =============================================
// INCIDENT REGISTER
// =============================================

export async function getAllIncidents(): Promise<Incident[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(incidents).orderBy(desc(incidents.createdAt));
}

export async function getIncidentById(id: number): Promise<Incident | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(incidents).where(eq(incidents.id, id));
  return rows[0] ?? null;
}

export async function createIncident(data: Omit<InsertIncident, "id" | "createdAt" | "updatedAt">): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(incidents).values(data);
  return Number(result[0].insertId);
}

export async function updateIncident(id: number, data: Partial<InsertIncident>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(incidents).set(data).where(eq(incidents.id, id));
}

export async function deleteIncident(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(incidents).where(eq(incidents.id, id));
}

// =============================================
// ASSET REGISTER
// =============================================

export async function getAllAssets(): Promise<Asset[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(assets).orderBy(desc(assets.createdAt));
}

export async function getAssetById(id: number): Promise<Asset | null> {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(assets).where(eq(assets.id, id));
  return rows[0] ?? null;
}

export async function createAsset(data: Omit<InsertAsset, "id" | "createdAt" | "updatedAt">): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(assets).values(data);
  return Number(result[0].insertId);
}

export async function updateAsset(id: number, data: Partial<InsertAsset>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(assets).set(data).where(eq(assets.id, id));
}

export async function deleteAsset(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(assets).where(eq(assets.id, id));
}


// ─── MAINTENANCE RECORDS ────────────────────────────────────────────────────

export async function getAllMaintenanceRecords() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(maintenanceRecords).orderBy(desc(maintenanceRecords.serviceDate));
}

export async function getMaintenanceRecordById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [record] = await db.select().from(maintenanceRecords).where(eq(maintenanceRecords.id, id));
  return record ?? null;
}

export async function createMaintenanceRecord(data: InsertMaintenanceRecord) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const [result] = await db.insert(maintenanceRecords).values(data).$returningId();
  return result;
}

export async function updateMaintenanceRecord(id: number, data: Partial<InsertMaintenanceRecord>) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.update(maintenanceRecords).set(data).where(eq(maintenanceRecords.id, id));
}

export async function deleteMaintenanceRecord(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.delete(maintenanceRecords).where(eq(maintenanceRecords.id, id));
}

// ─── FUEL RECORDS ───────────────────────────────────────────────────────────

export async function getAllFuelRecords() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(fuelRecords).orderBy(desc(fuelRecords.fillDate));
}

export async function getFuelRecordById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [record] = await db.select().from(fuelRecords).where(eq(fuelRecords.id, id));
  return record ?? null;
}

export async function createFuelRecord(data: InsertFuelRecord) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const [result] = await db.insert(fuelRecords).values(data).$returningId();
  return result;
}

export async function updateFuelRecord(id: number, data: Partial<InsertFuelRecord>) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.update(fuelRecords).set(data).where(eq(fuelRecords.id, id));
}

export async function deleteFuelRecord(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.delete(fuelRecords).where(eq(fuelRecords.id, id));
}

// ─── TRUCK CHECKS ───────────────────────────────────────────────────────────

export async function getAllTruckChecks() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(truckChecks).orderBy(desc(truckChecks.checkDate));
}

export async function getTruckCheckById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [record] = await db.select().from(truckChecks).where(eq(truckChecks.id, id));
  return record ?? null;
}

export async function createTruckCheck(data: InsertTruckCheck) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const [result] = await db.insert(truckChecks).values(data).$returningId();
  return result;
}

export async function deleteTruckCheck(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.delete(truckChecks).where(eq(truckChecks.id, id));
}

// ─── PERFORMANCE LOGS ───────────────────────────────────────────────────────

export async function getAllPerformanceLogs() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(performanceLogs).orderBy(desc(performanceLogs.entryDate));
}

export async function getPerformanceLogById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [record] = await db.select().from(performanceLogs).where(eq(performanceLogs.id, id));
  return record ?? null;
}

export async function createPerformanceLog(data: InsertPerformanceLog) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const [result] = await db.insert(performanceLogs).values(data).$returningId();
  return result;
}

export async function updatePerformanceLog(id: number, data: Partial<InsertPerformanceLog>) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.update(performanceLogs).set(data).where(eq(performanceLogs.id, id));
}

export async function deletePerformanceLog(id: number) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.delete(performanceLogs).where(eq(performanceLogs.id, id));
}

// =============================================
// DAILY ROSTER
// =============================================

export async function getRosterByDate(date: string): Promise<DailyRoster | null> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const rows = await db.select().from(dailyRosters).where(eq(dailyRosters.rosterDate, date));
  return rows[0] ?? null;
}

export async function createRoster(data: Omit<InsertDailyRoster, "id" | "createdAt" | "updatedAt">): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  const result = await db.insert(dailyRosters).values(data as InsertDailyRoster);
  return Number(result[0].insertId);
}

export async function updateRoster(id: number, data: Partial<InsertDailyRoster>) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  await db.update(dailyRosters).set(data).where(eq(dailyRosters.id, id));
}

export async function getRosterAssignments(rosterId: number): Promise<RosterAssignment[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return db.select().from(rosterAssignments).where(eq(rosterAssignments.rosterId, rosterId)).orderBy(rosterAssignments.sortOrder);
}

export async function saveRosterAssignments(rosterId: number, assignments: Omit<InsertRosterAssignment, "id" | "createdAt" | "updatedAt">[]) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  // Delete existing assignments for this roster
  await db.delete(rosterAssignments).where(eq(rosterAssignments.rosterId, rosterId));
  // Insert new ones
  if (assignments.length > 0) {
    await db.insert(rosterAssignments).values(assignments as InsertRosterAssignment[]);
  }
}

export async function getTruckDayStatuses(date: string): Promise<TruckDayStatus[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return db.select().from(truckDayStatus).where(eq(truckDayStatus.statusDate, date));
}

export async function setTruckDayStatus(data: Omit<InsertTruckDayStatus, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  // Upsert: delete existing for this truck+date, then insert
  const existing = await db.select().from(truckDayStatus)
    .where(and(eq(truckDayStatus.statusDate, data.statusDate), eq(truckDayStatus.truckId, data.truckId)));
  if (existing.length > 0) {
    await db.update(truckDayStatus)
      .set({ isOffRoad: data.isOffRoad, reason: data.reason })
      .where(eq(truckDayStatus.id, existing[0].id));
  } else {
    await db.insert(truckDayStatus).values(data as InsertTruckDayStatus);
  }
}

export async function getRecentRosters(limit = 14): Promise<DailyRoster[]> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return db.select().from(dailyRosters).orderBy(desc(dailyRosters.rosterDate)).limit(limit);
}

export async function getApprovedTimeOffForDate(date: string) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return db.select().from(timeOffRequests)
    .where(
      and(
        eq(timeOffRequests.status, "approved"),
        lte(timeOffRequests.startDate, date),
        gte(timeOffRequests.endDate, date)
      )
    );
}

export async function getPendingTimeOffForDate(date: string) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  return db.select().from(timeOffRequests)
    .where(
      and(
        eq(timeOffRequests.status, "pending"),
        lte(timeOffRequests.startDate, date),
        gte(timeOffRequests.endDate, date)
      )
    );
}

// =============================================
// ROLES & RESPONSIBILITIES
// =============================================

export async function getAllRoles() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(roles).orderBy(roles.sortOrder);
}

export async function getRoleById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(roles).where(eq(roles.id, id));
  return rows[0] ?? null;
}

export async function createRole(data: Omit<InsertRole, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(roles).values(data);
  return result[0].insertId;
}

export async function updateRole(id: number, data: Partial<InsertRole>) {
  const db = await getDb();
  if (!db) return;
  await db.update(roles).set(data).where(eq(roles.id, id));
}

export async function deleteRole(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(roleTasks).where(eq(roleTasks.roleId, id));
  await db.delete(roleAssignments).where(eq(roleAssignments.roleId, id));
  await db.delete(roles).where(eq(roles.id, id));
}

// Role Tasks
export async function getTasksByRole(roleId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(roleTasks).where(eq(roleTasks.roleId, roleId)).orderBy(roleTasks.sortOrder);
}

export async function createRoleTask(data: Omit<InsertRoleTask, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(roleTasks).values(data);
  return result[0].insertId;
}

export async function updateRoleTask(id: number, data: Partial<InsertRoleTask>) {
  const db = await getDb();
  if (!db) return;
  await db.update(roleTasks).set(data).where(eq(roleTasks.id, id));
}

export async function deleteRoleTask(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(roleTasks).where(eq(roleTasks.id, id));
}

// Role Assignments
export async function getAssignmentsByRole(roleId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(roleAssignments).where(eq(roleAssignments.roleId, roleId));
}

export async function getAssignmentsByDriver(driverId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(roleAssignments).where(eq(roleAssignments.driverId, driverId));
}

export async function createRoleAssignment(data: Omit<InsertRoleAssignment, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(roleAssignments).values(data);
  return result[0].insertId;
}

export async function deleteRoleAssignment(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(roleAssignments).where(eq(roleAssignments.id, id));
}

// =============================================
// HANDOVERS
// =============================================

export async function getHandoversByDriver(driverId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(handovers).where(eq(handovers.driverId, driverId)).orderBy(desc(handovers.createdAt));
}

export async function getHandoverById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(handovers).where(eq(handovers.id, id));
  return rows[0] ?? null;
}

export async function getAllPendingHandovers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(handovers)
    .where(sql`${handovers.handoverStatus} != 'complete'`)
    .orderBy(handovers.leaveStart);
}

export async function createHandover(data: Omit<InsertHandover, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(handovers).values(data);
  return result[0].insertId;
}

export async function updateHandover(id: number, data: Partial<InsertHandover>) {
  const db = await getDb();
  if (!db) return;
  await db.update(handovers).set(data).where(eq(handovers.id, id));
}

export async function deleteHandover(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(handoverDelegations).where(eq(handoverDelegations.handoverId, id));
  await db.delete(handovers).where(eq(handovers.id, id));
}

// Handover Delegations
export async function getDelegationsByHandover(handoverId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(handoverDelegations).where(eq(handoverDelegations.handoverId, handoverId));
}

export async function createHandoverDelegation(data: Omit<InsertHandoverDelegation, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(handoverDelegations).values(data);
  return result[0].insertId;
}

export async function updateHandoverDelegation(id: number, data: Partial<InsertHandoverDelegation>) {
  const db = await getDb();
  if (!db) return;
  await db.update(handoverDelegations).set(data).where(eq(handoverDelegations.id, id));
}

// Get all tasks for a driver across all their roles (for handover generation)
export async function getAllTasksForDriver(driverId: number) {
  const db = await getDb();
  if (!db) return [];
  const assignments = await db.select().from(roleAssignments).where(eq(roleAssignments.driverId, driverId));
  if (assignments.length === 0) return [];
  const roleIds = assignments.map(a => a.roleId);
  const allTasks: RoleTask[] = [];
  for (const roleId of roleIds) {
    const tasks = await db.select().from(roleTasks)
      .where(and(eq(roleTasks.roleId, roleId), eq(roleTasks.isActive, 1)));
    allTasks.push(...tasks);
  }
  return allTasks;
}

// =============================================
// DRIVER PROGRESSION / GAMIFICATION
// =============================================

/** Get all progression levels ordered by level number */
export async function getAllProgressionLevels() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(progressionLevels).orderBy(asc(progressionLevels.levelNumber));
}

/** Get a progression level by ID */
export async function getProgressionLevelById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select().from(progressionLevels).where(eq(progressionLevels.id, id));
  return row ?? null;
}

/** Create a progression level */
export async function createProgressionLevel(data: Omit<InsertProgressionLevel, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(progressionLevels).values(data);
  return result[0].insertId;
}

/** Update a progression level */
export async function updateProgressionLevel(id: number, data: Partial<InsertProgressionLevel>) {
  const db = await getDb();
  if (!db) return;
  await db.update(progressionLevels).set(data).where(eq(progressionLevels.id, id));
}

/** Delete a progression level */
export async function deleteProgressionLevel(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(progressionLevels).where(eq(progressionLevels.id, id));
}

/** Get driver progression record */
export async function getDriverProgression(driverId: number) {
  const db = await getDb();
  if (!db) return null;
  const [row] = await db.select().from(driverProgression).where(eq(driverProgression.driverId, driverId));
  return row ?? null;
}

/** Get all driver progression records */
export async function getAllDriverProgressions() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(driverProgression);
}

/** Upsert driver progression record */
export async function upsertDriverProgression(data: Omit<InsertDriverProgression, "id" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // Check if record exists
  const existing = await db.select().from(driverProgression).where(eq(driverProgression.driverId, data.driverId));
  if (existing.length > 0) {
    await db.update(driverProgression).set({
      ...data,
      lastCalculated: new Date(),
    }).where(eq(driverProgression.driverId, data.driverId));
    return existing[0].id;
  } else {
    const result = await db.insert(driverProgression).values(data);
    return result[0].insertId;
  }
}

/** Add progression history entry */
export async function addProgressionHistory(data: Omit<InsertProgressionHistory, "id" | "createdAt">) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(progressionHistory).values(data);
  return result[0].insertId;
}

/** Get progression history for a driver */
export async function getDriverProgressionHistory(driverId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(progressionHistory)
    .where(eq(progressionHistory.driverId, driverId))
    .orderBy(desc(progressionHistory.createdAt));
}

/**
 * Calculate driver metrics from real data.
 * Returns computed metrics for a given driver.
 */
export async function calculateDriverMetrics(driverId: number) {
  const db = await getDb();
  if (!db) return null;

  // 1. Get driver info (for tenure)
  const [driver] = await db.select().from(drivers).where(eq(drivers.id, driverId));
  if (!driver) return null;

  // Calculate tenure in months from startDate
  let tenureMonths = 0;
  if (driver.startDate) {
    const start = new Date(driver.startDate);
    const now = new Date();
    tenureMonths = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30.44));
    if (tenureMonths < 0) tenureMonths = 0;
  }

  // 2. Truck check compliance: % of days worked that have a pre-trip check in last 90 days
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const ninetyDaysStr = ninetyDaysAgo.toISOString().slice(0, 10);

  const recentShifts = await db.select().from(shifts)
    .where(and(
      eq(shifts.driverId, driverId),
      eq(shifts.status, "completed"),
      gte(shifts.clockIn, ninetyDaysAgo.getTime())
    ));

  const recentChecks = await db.select().from(truckChecks)
    .where(and(
      eq(truckChecks.driverId, driverId),
      gte(truckChecks.checkDate, ninetyDaysStr)
    ));

  // Unique days worked
  const daysWorked = new Set(recentShifts.map(s => new Date(s.clockIn).toISOString().slice(0, 10)));
  const daysChecked = new Set(recentChecks.map(c => c.checkDate));
  const truckCheckPct = daysWorked.size > 0
    ? Math.round((daysChecked.size / daysWorked.size) * 100)
    : 100; // If no shifts, assume 100%

  // 3. Attendance rate: % of scheduled shifts actually worked (simplified: shifts completed / expected)
  // For now, use a simpler metric: % of shifts in last 90 days that were completed (not abandoned)
  const allRecentShifts = await db.select().from(shifts)
    .where(and(
      eq(shifts.driverId, driverId),
      gte(shifts.clockIn, ninetyDaysAgo.getTime())
    ));
  const completedCount = allRecentShifts.filter(s => s.status === "completed").length;
  const attendancePct = allRecentShifts.length > 0
    ? Math.round((completedCount / allRecentShifts.length) * 100)
    : 100;

  // 4. Training count: SOPs read (for now, count all published SOPs as "available" — 
  //    in future, track which ones each driver has read)
  //    Simplified: count of truck checks with "pass" result as a proxy for diligence
  const passChecks = recentChecks.filter(c => c.checkResult === "pass").length;
  const trainingCount = passChecks; // Placeholder until SOP read tracking is built

  // 5. Performance log: warnings and commendations
  const perfLogs = await db.select().from(performanceLogs)
    .where(eq(performanceLogs.driverId, driverId));

  const warningCount = perfLogs.filter(p =>
    p.entryType === "warning" && (p.performanceStatus === "open" || p.performanceStatus === "acknowledged")
  ).length;

  const commendationCount = perfLogs.filter(p => p.entryType === "commendation").length;

  // 6. Overall score (weighted average)
  const tenureScore = Math.min(tenureMonths / 24 * 100, 100); // Max at 24 months
  const overallScore = Math.round(
    tenureScore * 0.20 +
    truckCheckPct * 0.25 +
    attendancePct * 0.25 +
    Math.min(trainingCount / 10 * 100, 100) * 0.15 +
    Math.min(commendationCount / 5 * 100, 100) * 0.10 +
    Math.max(100 - warningCount * 25, 0) * 0.05
  );

  return {
    driverId,
    tenureMonths,
    truckCheckPct: Math.min(truckCheckPct, 100),
    attendancePct: Math.min(attendancePct, 100),
    trainingCount,
    warningCount,
    commendationCount,
    overallScore: Math.min(overallScore, 100),
  };
}
// force-ts-recheck
