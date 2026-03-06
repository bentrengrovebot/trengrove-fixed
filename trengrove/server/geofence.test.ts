/**
 * Geofence Tests
 * Tests geofence CRUD operations, GPS validation, and clock-in/out enforcement.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the db module
vi.mock("./db", () => ({
  // User functions
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),

  // Driver functions
  getDriverByPin: vi.fn(),
  getDriverById: vi.fn(),
  getAllDrivers: vi.fn(),
  createDriver: vi.fn(),
  updateDriver: vi.fn(),
  getActiveShift: vi.fn(),
  clockIn: vi.fn(),
  clockOut: vi.fn(),
  getShiftHistory: vi.fn(),
  getAllShifts: vi.fn(),
  createTimeOffRequest: vi.fn(),
  getDriverTimeOffRequests: vi.fn(),
  getPendingTimeOffRequests: vi.fn(),
  getAllTimeOffRequests: vi.fn(),
  reviewTimeOffRequest: vi.fn(),

  // Geofence functions
  getAllGeofenceZones: vi.fn(),
  getGeofenceZoneById: vi.fn(),
  createGeofenceZone: vi.fn(),
  updateGeofenceZone: vi.fn(),
  deleteGeofenceZone: vi.fn(),
  checkPointInGeofence: vi.fn(),
  getDistanceToNearestZone: vi.fn(),

  // Payroll & celebrations
  getShiftsForPayroll: vi.fn(),
  getApprovedTimeOffForPeriod: vi.fn(),
  getUpcomingCelebrations: vi.fn(),
}));

// Mock notification
vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

import * as db from "./db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@trengrove.co.nz",
    name: "Admin",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createUserContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "regular-user",
    email: "user@example.com",
    name: "Regular User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

const mockZone = {
  id: 1,
  name: "Trengrove Yard",
  lat: -43.53,
  lng: 172.63,
  radiusMetres: 200,
  isActive: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  vi.clearAllMocks();
});

// =============================================
// ADMIN GEOFENCE CRUD
// =============================================

describe("driver.admin.createGeofenceZone", () => {
  it("admin can create a geofence zone", async () => {
    vi.mocked(db.createGeofenceZone).mockResolvedValue(1);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.createGeofenceZone({
      name: "Trengrove Yard",
      lat: -43.53,
      lng: 172.63,
      radiusMetres: 200,
    });

    expect(result.success).toBe(true);
    expect(result.zoneId).toBe(1);
    expect(db.createGeofenceZone).toHaveBeenCalledWith({
      name: "Trengrove Yard",
      lat: -43.53,
      lng: 172.63,
      radiusMetres: 200,
    });
  });

  it("non-admin cannot create a geofence zone", async () => {
    const caller = appRouter.createCaller(createUserContext());
    await expect(
      caller.driver.admin.createGeofenceZone({
        name: "Test",
        lat: -43.53,
        lng: 172.63,
        radiusMetres: 200,
      })
    ).rejects.toThrow();
  });
});

describe("driver.admin.updateGeofenceZone", () => {
  it("admin can update a geofence zone radius", async () => {
    vi.mocked(db.updateGeofenceZone).mockResolvedValue(undefined);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.updateGeofenceZone({
      id: 1,
      radiusMetres: 300,
    });

    expect(result.success).toBe(true);
    expect(db.updateGeofenceZone).toHaveBeenCalledWith(1, { radiusMetres: 300 });
  });

  it("admin can update zone position", async () => {
    vi.mocked(db.updateGeofenceZone).mockResolvedValue(undefined);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.updateGeofenceZone({
      id: 1,
      lat: -43.54,
      lng: 172.64,
    });

    expect(result.success).toBe(true);
    expect(db.updateGeofenceZone).toHaveBeenCalledWith(1, { lat: -43.54, lng: 172.64 });
  });
});

describe("driver.admin.deleteGeofenceZone", () => {
  it("admin can delete a geofence zone", async () => {
    vi.mocked(db.deleteGeofenceZone).mockResolvedValue(undefined);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.deleteGeofenceZone({ id: 1 });

    expect(result.success).toBe(true);
    expect(db.deleteGeofenceZone).toHaveBeenCalledWith(1);
  });
});

describe("driver.admin.getGeofenceZones", () => {
  it("admin can list all geofence zones (including inactive)", async () => {
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([mockZone]);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.getGeofenceZones();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Trengrove Yard");
    expect(db.getAllGeofenceZones).toHaveBeenCalledWith(false);
  });
});

// =============================================
// PUBLIC GEOFENCE ZONES (for driver app)
// =============================================

describe("driver.getGeofenceZones", () => {
  it("returns only active zones for drivers", async () => {
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([mockZone]);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.getGeofenceZones();

    expect(result).toHaveLength(1);
    expect(db.getAllGeofenceZones).toHaveBeenCalledWith(true);
  });
});

// =============================================
// CLOCK IN WITH GEOFENCE ENFORCEMENT
// =============================================

describe("driver.clockIn with geofencing", () => {
  it("allows clock-in when inside a geofence zone", async () => {
    // Geofencing is enabled (zones exist)
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([mockZone]);
    vi.mocked(db.getActiveShift).mockResolvedValue(undefined);
    // checkPointInGeofence now returns { zone, distance } or null
    vi.mocked(db.checkPointInGeofence).mockResolvedValue({ zone: mockZone, distance: 50 });
    vi.mocked(db.clockIn).mockResolvedValue({ id: 1, clockIn: Date.now() });

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.clockIn({
      driverId: 1,
      vehicle: "KHR844",
      lat: -43.53,
      lng: 172.63,
    });

    expect(result.success).toBe(true);
    expect(db.clockIn).toHaveBeenCalledWith(1, "KHR844", {
      lat: -43.53,
      lng: 172.63,
      zoneId: 1,
    });
  });

  it("passes gpsAccuracy to checkPointInGeofence", async () => {
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([mockZone]);
    vi.mocked(db.getActiveShift).mockResolvedValue(undefined);
    vi.mocked(db.checkPointInGeofence).mockResolvedValue({ zone: mockZone, distance: 30 });
    vi.mocked(db.clockIn).mockResolvedValue({ id: 1, clockIn: Date.now() });

    const caller = appRouter.createCaller(createPublicContext());
    await caller.driver.clockIn({
      driverId: 1,
      lat: -43.53,
      lng: 172.63,
      gpsAccuracy: 15,
    });

    expect(db.checkPointInGeofence).toHaveBeenCalledWith(-43.53, 172.63, 15);
  });

  it("blocks clock-in when outside all geofence zones", async () => {
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([mockZone]);
    vi.mocked(db.getActiveShift).mockResolvedValue(undefined);
    vi.mocked(db.checkPointInGeofence).mockResolvedValue(null);
    // getDistanceToNearestZone provides helpful error info
    vi.mocked(db.getDistanceToNearestZone).mockResolvedValue({
      zone: mockZone,
      distance: 500,
    });

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.clockIn({
      driverId: 1,
      lat: -44.0, // Far away from the zone
      lng: 171.0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("approved location");
    }
    expect(db.clockIn).not.toHaveBeenCalled();
  });

  it("blocks clock-in when GPS not provided but geofencing is enabled", async () => {
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([mockZone]);
    vi.mocked(db.getActiveShift).mockResolvedValue(undefined);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.clockIn({
      driverId: 1,
      // No lat/lng provided
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("Location access is required");
    }
    expect(db.clockIn).not.toHaveBeenCalled();
  });

  it("allows clock-in without GPS when no geofence zones configured", async () => {
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([]);
    vi.mocked(db.getActiveShift).mockResolvedValue(undefined);
    vi.mocked(db.clockIn).mockResolvedValue({ id: 1, clockIn: Date.now() });

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.clockIn({
      driverId: 1,
      vehicle: "KHR844",
    });

    expect(result.success).toBe(true);
    expect(db.clockIn).toHaveBeenCalledWith(1, "KHR844", undefined);
  });
});

// =============================================
// CLOCK OUT WITH GEOFENCE ENFORCEMENT
// =============================================

describe("driver.clockOut with geofencing", () => {
  it("allows clock-out when inside a geofence zone", async () => {
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([mockZone]);
    vi.mocked(db.checkPointInGeofence).mockResolvedValue({ zone: mockZone, distance: 50 });
    vi.mocked(db.clockOut).mockResolvedValue({ clockOut: Date.now(), totalHours: 8 });

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.clockOut({
      shiftId: 1,
      breakMinutes: 30,
      notes: "Good day",
      lat: -43.53,
      lng: 172.63,
    });

    expect(result.success).toBe(true);
    expect(db.clockOut).toHaveBeenCalledWith(1, 30, "Good day", {
      lat: -43.53,
      lng: 172.63,
      zoneId: 1,
    });
  });

  it("blocks clock-out when outside all geofence zones", async () => {
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([mockZone]);
    vi.mocked(db.checkPointInGeofence).mockResolvedValue(null);
    vi.mocked(db.getDistanceToNearestZone).mockResolvedValue({
      zone: mockZone,
      distance: 500,
    });

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.clockOut({
      shiftId: 1,
      breakMinutes: 0,
      lat: -44.0,
      lng: 171.0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("approved location");
    }
    expect(db.clockOut).not.toHaveBeenCalled();
  });

  it("blocks clock-out when GPS not provided but geofencing is enabled", async () => {
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([mockZone]);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.clockOut({
      shiftId: 1,
      breakMinutes: 0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("Location access is required");
    }
    expect(db.clockOut).not.toHaveBeenCalled();
  });
});
