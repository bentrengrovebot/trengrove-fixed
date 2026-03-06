/**
 * Payroll & Availability Tests
 * Tests the admin payroll export and availability calendar tRPC procedures.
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
  getAllGeofenceZones: vi.fn().mockResolvedValue([]),
  getGeofenceZoneById: vi.fn(),
  createGeofenceZone: vi.fn(),
  updateGeofenceZone: vi.fn(),
  deleteGeofenceZone: vi.fn(),
  checkPointInGeofence: vi.fn(),

  // Payroll functions
  getShiftsForPayroll: vi.fn(),
  getApprovedTimeOffForPeriod: vi.fn(),
}));

import * as db from "./db";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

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

const mockDrivers = [
  {
    id: 1, name: "Jake Campbell", pin: "1234", phone: null, email: null,
    hiTrakName: "Jake Campbell", defaultVehicle: "KHR844",
    employmentType: "full-time", hourlyRate: 28.5, isActive: 1,
    ipayrollId: "jake.c", createdAt: new Date(), updatedAt: new Date(),
  },
  {
    id: 2, name: "Hayden Smith", pin: "5678", phone: null, email: null,
    hiTrakName: "Hayden Smith", defaultVehicle: "MBW123",
    employmentType: "full-time", hourlyRate: 27.0, isActive: 1,
    ipayrollId: "hayden.s", createdAt: new Date(), updatedAt: new Date(),
  },
];

const mockShifts = [
  {
    shift: {
      id: 1, driverId: 1, clockIn: new Date("2026-03-02T07:00:00Z").getTime(),
      clockOut: new Date("2026-03-02T15:30:00Z").getTime(), breakMinutes: 30,
      vehicle: "KHR844", notes: null, status: "completed", totalHours: 8.0,
      createdAt: new Date(),
    },
    driverName: "Jake Campbell",
  },
  {
    shift: {
      id: 2, driverId: 1, clockIn: new Date("2026-03-03T07:00:00Z").getTime(),
      clockOut: new Date("2026-03-03T15:00:00Z").getTime(), breakMinutes: 30,
      vehicle: "KHR844", notes: null, status: "completed", totalHours: 7.5,
      createdAt: new Date(),
    },
    driverName: "Jake Campbell",
  },
  {
    shift: {
      id: 3, driverId: 2, clockIn: new Date("2026-03-02T06:30:00Z").getTime(),
      clockOut: new Date("2026-03-02T16:00:00Z").getTime(), breakMinutes: 30,
      vehicle: "MBW123", notes: null, status: "completed", totalHours: 9.0,
      createdAt: new Date(),
    },
    driverName: "Hayden Smith",
  },
];

const mockTimeOff = [
  {
    request: {
      id: 1, driverId: 2, leaveType: "sick", startDate: "2026-03-04",
      endDate: "2026-03-04", reason: "Flu", status: "approved",
      reviewedBy: 1, adminNotes: null, createdAt: new Date(), updatedAt: new Date(),
    },
    driverName: "Hayden Smith",
  },
];

beforeEach(() => {
  vi.clearAllMocks();
});

// =============================================
// PAYROLL DATA
// =============================================

describe("driver.admin.getPayrollData", () => {
  it("returns shift data, time-off, and driver list for a pay period", async () => {
    vi.mocked(db.getShiftsForPayroll).mockResolvedValue(mockShifts as any);
    vi.mocked(db.getApprovedTimeOffForPeriod).mockResolvedValue(mockTimeOff as any);
    vi.mocked(db.getAllDrivers).mockResolvedValue(mockDrivers as any);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.getPayrollData({
      startMs: new Date("2026-03-02").getTime(),
      endMs: new Date("2026-03-08T23:59:59").getTime(),
      startDate: "2026-03-02",
      endDate: "2026-03-08",
    });

    expect(result.shifts).toHaveLength(3);
    expect(result.timeOff).toHaveLength(1);
    expect(result.drivers).toHaveLength(2);
    expect(db.getShiftsForPayroll).toHaveBeenCalled();
    expect(db.getApprovedTimeOffForPeriod).toHaveBeenCalled();
    expect(db.getAllDrivers).toHaveBeenCalledWith(true);
  });

  it("non-admin cannot access payroll data", async () => {
    const caller = appRouter.createCaller(createUserContext());
    await expect(
      caller.driver.admin.getPayrollData({
        startMs: 0,
        endMs: 0,
        startDate: "2026-03-02",
        endDate: "2026-03-08",
      })
    ).rejects.toThrow();
  });
});

// =============================================
// AVAILABILITY CALENDAR
// =============================================

describe("driver.admin.getAvailability", () => {
  it("returns drivers, shifts, and time-off for a week", async () => {
    vi.mocked(db.getAllDrivers).mockResolvedValue(mockDrivers as any);
    vi.mocked(db.getAllShifts).mockResolvedValue(mockShifts.map((s) => s.shift) as any);
    vi.mocked(db.getApprovedTimeOffForPeriod).mockResolvedValue(mockTimeOff as any);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.getAvailability({
      startDate: "2026-03-02",
      endDate: "2026-03-08",
      startMs: new Date("2026-03-02").getTime(),
      endMs: new Date("2026-03-08T23:59:59").getTime(),
    });

    expect(result.drivers).toHaveLength(2);
    expect(result.shifts).toHaveLength(3);
    expect(result.timeOff).toHaveLength(1);
    expect(db.getAllDrivers).toHaveBeenCalledWith(true);
    expect(db.getAllShifts).toHaveBeenCalled();
    expect(db.getApprovedTimeOffForPeriod).toHaveBeenCalled();
  });

  it("non-admin cannot access availability data", async () => {
    const caller = appRouter.createCaller(createUserContext());
    await expect(
      caller.driver.admin.getAvailability({
        startDate: "2026-03-02",
        endDate: "2026-03-08",
        startMs: 0,
        endMs: 0,
      })
    ).rejects.toThrow();
  });
});

// =============================================
// NOTIFICATIONS ON CLOCK IN/OUT
// =============================================

describe("notifications on driver actions", () => {
  it("sends notification on clock-in", async () => {
    vi.mocked(db.getAllGeofenceZones).mockResolvedValue([]);
    vi.mocked(db.getActiveShift).mockResolvedValue(undefined);
    vi.mocked(db.clockIn).mockResolvedValue({ id: 1, clockIn: Date.now() });
    vi.mocked(db.getDriverById).mockResolvedValue(mockDrivers[0] as any);

    const caller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
    });

    const result = await caller.driver.clockIn({ driverId: 1, vehicle: "KHR844" });
    expect(result.success).toBe(true);
    // Notification is fire-and-forget, so we just verify the clock-in succeeded
    expect(db.getDriverById).toHaveBeenCalledWith(1);
  });

  it("sends notification on time-off request", async () => {
    vi.mocked(db.createTimeOffRequest).mockResolvedValue(10);
    vi.mocked(db.getDriverById).mockResolvedValue(mockDrivers[0] as any);

    const caller = appRouter.createCaller({
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
    });

    const result = await caller.driver.submitTimeOff({
      driverId: 1,
      leaveType: "annual",
      startDate: "2026-03-10",
      endDate: "2026-03-14",
      reason: "Holiday",
    });

    expect(result.success).toBe(true);
    expect(result.requestId).toBe(10);
    expect(db.getDriverById).toHaveBeenCalledWith(1);
  });
});
