/**
 * Driver Router Tests
 * Tests the tRPC driver procedures using the router caller pattern.
 * Uses mocked db functions to avoid needing a real database.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock the db module
vi.mock("./db", () => ({
  // User functions (needed by auth)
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
  getAllGeofenceZones: vi.fn().mockResolvedValue([]),
  getGeofenceZoneById: vi.fn(),
  createGeofenceZone: vi.fn(),
  updateGeofenceZone: vi.fn(),
  deleteGeofenceZone: vi.fn(),
  checkPointInGeofence: vi.fn(),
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

beforeEach(() => {
  vi.clearAllMocks();
});

describe("driver.loginWithPin", () => {
  it("returns driver info on valid PIN", async () => {
    vi.mocked(db.getDriverByPin).mockResolvedValue({
      id: 1,
      name: "Jake Campbell",
      pin: "1234",
      phone: "021 123 4567",
      email: null,
      hiTrakName: "Jake Campbell",
      defaultVehicle: "KHR844",
      employmentType: "full-time",
      hourlyRate: 28.5,
      isActive: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.loginWithPin({ pin: "1234" });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.driver.id).toBe(1);
      expect(result.driver.name).toBe("Jake Campbell");
      expect(result.driver.defaultVehicle).toBe("KHR844");
    }
  });

  it("returns error on invalid PIN", async () => {
    vi.mocked(db.getDriverByPin).mockResolvedValue(undefined);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.loginWithPin({ pin: "9999" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Invalid PIN");
    }
  });
});

describe("driver.clockIn", () => {
  it("creates a new shift when not already clocked in", async () => {
    vi.mocked(db.getActiveShift).mockResolvedValue(undefined);
    vi.mocked(db.clockIn).mockResolvedValue({ id: 1, clockIn: Date.now() });

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.clockIn({ driverId: 1, vehicle: "KHR844" });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.shiftId).toBe(1);
      expect(result.clockIn).toBeGreaterThan(0);
    }
    expect(db.clockIn).toHaveBeenCalledWith(1, "KHR844", undefined);
  });

  it("returns error when already clocked in", async () => {
    vi.mocked(db.getActiveShift).mockResolvedValue({
      id: 5,
      driverId: 1,
      clockIn: Date.now() - 3600000,
      clockOut: null,
      breakMinutes: null,
      vehicle: "KHR844",
      notes: null,
      status: "active",
      totalHours: null,
      createdAt: new Date(),
    });

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.clockIn({ driverId: 1 });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("Already clocked in");
    }
    expect(db.clockIn).not.toHaveBeenCalled();
  });
});

describe("driver.clockOut", () => {
  it("completes the shift with break time and notes", async () => {
    vi.mocked(db.clockOut).mockResolvedValue({ success: true as const, clockOut: Date.now(), totalHours: 7.5, clockOutMethod: "manual" as const });

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.clockOut({
      shiftId: 1,
      breakMinutes: 30,
      notes: "Delivered to Christchurch",
    });

    expect(result.success).toBe(true);
    expect(result.totalHours).toBe(7.5);
    expect(db.clockOut).toHaveBeenCalledWith(1, 30, "Delivered to Christchurch", undefined);
  });
});

describe("driver.submitTimeOff", () => {
  it("creates a time-off request", async () => {
    vi.mocked(db.createTimeOffRequest).mockResolvedValue(42);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.submitTimeOff({
      driverId: 1,
      leaveType: "annual",
      startDate: "2026-03-10",
      endDate: "2026-03-14",
      reason: "Family holiday",
    });

    expect(result.success).toBe(true);
    expect(result.requestId).toBe(42);
    expect(db.createTimeOffRequest).toHaveBeenCalledWith({
      driverId: 1,
      leaveType: "annual",
      startDate: "2026-03-10",
      endDate: "2026-03-14",
      reason: "Family holiday",
    });
  });
});

describe("driver.admin", () => {
  it("admin can list all drivers", async () => {
    vi.mocked(db.getAllDrivers).mockResolvedValue([
      {
        id: 1, name: "Jake Campbell", pin: "1234", phone: null, email: null,
        hiTrakName: "Jake Campbell", defaultVehicle: "KHR844",
        employmentType: "full-time", hourlyRate: 28.5, isActive: 1,
        createdAt: new Date(), updatedAt: new Date(),
      },
    ]);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.listDrivers();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Jake Campbell");
    expect(db.getAllDrivers).toHaveBeenCalledWith(false);
  });

  it("non-admin cannot list drivers", async () => {
    const caller = appRouter.createCaller(createUserContext());
    await expect(caller.driver.admin.listDrivers()).rejects.toThrow();
  });

  it("admin can create a driver", async () => {
    vi.mocked(db.getDriverByPin).mockResolvedValue(undefined);
    vi.mocked(db.createDriver).mockResolvedValue(5);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.createDriver({
      name: "New Driver",
      pin: "5678",
      employmentType: "full-time",
      hourlyRate: 30,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.driverId).toBe(5);
    }
  });

  it("admin cannot create driver with duplicate PIN", async () => {
    vi.mocked(db.getDriverByPin).mockResolvedValue({
      id: 1, name: "Existing", pin: "5678", phone: null, email: null,
      hiTrakName: "Existing", defaultVehicle: null,
      employmentType: "full-time", hourlyRate: 28.5, isActive: 1,
      createdAt: new Date(), updatedAt: new Date(),
    });

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.createDriver({
      name: "New Driver",
      pin: "5678",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe("PIN already in use");
    }
  });

  it("admin can review a time-off request", async () => {
    vi.mocked(db.reviewTimeOffRequest).mockResolvedValue(undefined);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.reviewRequest({
      requestId: 42,
      status: "approved",
      adminNotes: "Enjoy your holiday",
    });

    expect(result.success).toBe(true);
    expect(db.reviewTimeOffRequest).toHaveBeenCalledWith(42, "approved", 1, "Enjoy your holiday");
  });
});
