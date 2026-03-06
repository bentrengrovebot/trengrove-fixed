/**
 * Celebrations & Active Drivers Tests
 * Tests the tRPC procedures for driver celebrations and active clocked-in drivers.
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

  // Payroll
  getShiftsForPayroll: vi.fn(),
  getApprovedTimeOffForPeriod: vi.fn(),

  // PIN reset
  createPinResetRequest: vi.fn(),
  getPendingPinResetRequests: vi.fn(),
  completePinResetRequest: vi.fn(),
  dismissPinResetRequest: vi.fn(),

  // SOP
  getAllSopCategories: vi.fn(),
  createSopCategory: vi.fn(),
  updateSopCategory: vi.fn(),
  deleteSopCategory: vi.fn(),
  getSopDocuments: vi.fn(),
  getSopDocumentById: vi.fn(),
  createSopDocument: vi.fn(),
  updateSopDocument: vi.fn(),
  deleteSopDocument: vi.fn(),
  searchSopDocuments: vi.fn(),
  getAllSopDocumentsForRag: vi.fn(),

  // Shift notes
  getShiftNotes: vi.fn(),
  createShiftNote: vi.fn(),
  deleteShiftNote: vi.fn(),

  // Geofence events
  logGeofenceEvent: vi.fn(),
  getLastGeofenceExit: vi.fn(),
  markGeofenceEventsProcessed: vi.fn(),
  getAllActiveShifts: vi.fn(),
  getTodayCompletedShifts: vi.fn(),

  // Celebrations & Active Drivers (new)
  getDriverCelebrations: vi.fn(),
  getActiveClockedInDrivers: vi.fn(),

  // Incidents, performance, assets, fleet, email (stubs)
  getAllIncidents: vi.fn(),
  createIncident: vi.fn(),
  updateIncident: vi.fn(),
  deleteIncident: vi.fn(),
  getAllPerformanceEntries: vi.fn(),
  createPerformanceEntry: vi.fn(),
  updatePerformanceEntry: vi.fn(),
  deletePerformanceEntry: vi.fn(),
  getAllAssets: vi.fn(),
  createAsset: vi.fn(),
  updateAsset: vi.fn(),
  deleteAsset: vi.fn(),
  getAllTrucks: vi.fn(),
  getTruckById: vi.fn(),
  createTruck: vi.fn(),
  updateTruck: vi.fn(),
  deleteTruck: vi.fn(),
  getMaintenanceRecords: vi.fn(),
  createMaintenanceRecord: vi.fn(),
  updateMaintenanceRecord: vi.fn(),
  deleteMaintenanceRecord: vi.fn(),
  getFuelRecords: vi.fn(),
  createFuelRecord: vi.fn(),
  updateFuelRecord: vi.fn(),
  deleteFuelRecord: vi.fn(),
  getTruckChecks: vi.fn(),
  createTruckCheck: vi.fn(),
  updateTruckCheck: vi.fn(),
  getFleetSummary: vi.fn(),
  getMailboxes: vi.fn(),
  createMailbox: vi.fn(),
  getEmailThreads: vi.fn(),
  getEmailThread: vi.fn(),
  createEmailThread: vi.fn(),
  updateEmailThread: vi.fn(),
  createEmailMessage: vi.fn(),
  createEmailDraft: vi.fn(),
  updateEmailDraft: vi.fn(),
  getReplyPatterns: vi.fn(),
  createReplyPattern: vi.fn(),
  incrementReplyPatternUsage: vi.fn(),
  getSentMessages: vi.fn(),
  getEmailStats: vi.fn(),
}));

// Mock notification
vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

// Mock LLM
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(),
}));

// Mock voice transcription
vi.mock("./_core/voiceTranscription", () => ({
  transcribeAudio: vi.fn(),
}));

// Mock storage
vi.mock("./storage", () => ({
  storagePut: vi.fn(),
  storageGet: vi.fn(),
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

function createPublicContext(): TrpcContext {
  return {
    user: null,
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

// =============================================
// CELEBRATIONS
// =============================================
describe("driver.getCelebrations (public)", () => {
  it("returns driver celebration data", async () => {
    const mockData = [
      { id: 1, name: "Jake Campbell", birthday: "1995-03-15", startDate: "2022-01-10" },
      { id: 2, name: "Sam Wilson", birthday: "1990-07-22", startDate: "2020-06-01" },
      { id: 3, name: "Tom Brown", birthday: null, startDate: "2023-03-05" },
    ];
    vi.mocked(db.getDriverCelebrations).mockResolvedValue(mockData);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.getCelebrations();

    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({
      id: 1,
      name: "Jake Campbell",
      birthday: "1995-03-15",
      startDate: "2022-01-10",
    });
    expect(db.getDriverCelebrations).toHaveBeenCalledOnce();
  });

  it("returns empty array when no drivers exist", async () => {
    vi.mocked(db.getDriverCelebrations).mockResolvedValue([]);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.getCelebrations();

    expect(result).toHaveLength(0);
  });

  it("handles drivers with null birthday and startDate", async () => {
    const mockData = [
      { id: 1, name: "No Dates Driver", birthday: null, startDate: null },
    ];
    vi.mocked(db.getDriverCelebrations).mockResolvedValue(mockData);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.getCelebrations();

    expect(result).toHaveLength(1);
    expect(result[0].birthday).toBeNull();
    expect(result[0].startDate).toBeNull();
  });
});

// =============================================
// ACTIVE CLOCKED-IN DRIVERS (admin only)
// =============================================
describe("driver.admin.getActiveClockedIn", () => {
  it("returns currently clocked-in drivers", async () => {
    const mockData = [
      {
        shiftId: 101,
        driverId: 1,
        driverName: "Jake Campbell",
        clockIn: Date.now() - 3600000, // 1 hour ago
        vehicle: "KHR844",
        clockInMethod: "manual",
      },
      {
        shiftId: 102,
        driverId: 2,
        driverName: "Sam Wilson",
        clockIn: Date.now() - 7200000, // 2 hours ago
        vehicle: "LDR619",
        clockInMethod: "auto_geofence",
      },
    ];
    vi.mocked(db.getActiveClockedInDrivers).mockResolvedValue(mockData);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.getActiveClockedIn();

    expect(result).toHaveLength(2);
    expect(result[0].driverName).toBe("Jake Campbell");
    expect(result[0].vehicle).toBe("KHR844");
    expect(result[1].driverName).toBe("Sam Wilson");
    expect(db.getActiveClockedInDrivers).toHaveBeenCalledOnce();
  });

  it("returns empty array when no drivers are clocked in", async () => {
    vi.mocked(db.getActiveClockedInDrivers).mockResolvedValue([]);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.getActiveClockedIn();

    expect(result).toHaveLength(0);
  });

  it("rejects non-admin users", async () => {
    const caller = appRouter.createCaller(createUserContext());

    await expect(caller.driver.admin.getActiveClockedIn()).rejects.toThrow();
  });

  it("rejects unauthenticated users", async () => {
    const caller = appRouter.createCaller(createPublicContext());

    await expect(caller.driver.admin.getActiveClockedIn()).rejects.toThrow();
  });
});

// =============================================
// ADMIN CELEBRATIONS (admin only)
// =============================================
describe("driver.admin.getCelebrations", () => {
  it("returns celebration data for admin", async () => {
    const mockData = [
      { id: 1, name: "Jake Campbell", birthday: "1995-03-15", startDate: "2022-01-10" },
    ];
    vi.mocked(db.getDriverCelebrations).mockResolvedValue(mockData);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.getCelebrations();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("Jake Campbell");
  });

  it("rejects non-admin users", async () => {
    const caller = appRouter.createCaller(createUserContext());

    await expect(caller.driver.admin.getCelebrations()).rejects.toThrow();
  });
});

// =============================================
// CREATE DRIVER WITH BIRTHDAY/STARTDATE
// =============================================
describe("driver.admin.createDriver with birthday/startDate", () => {
  it("creates a driver with birthday and startDate", async () => {
    vi.mocked(db.getDriverByPin).mockResolvedValue(null);
    vi.mocked(db.createDriver).mockResolvedValue(42);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.createDriver({
      name: "New Driver",
      pin: "5678",
      birthday: "1990-05-15",
      startDate: "2024-01-01",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.driverId).toBe(42);
    }
    expect(db.createDriver).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "New Driver",
        pin: "5678",
        birthday: "1990-05-15",
        startDate: "2024-01-01",
      })
    );
  });

  it("creates a driver without birthday/startDate (optional fields)", async () => {
    vi.mocked(db.getDriverByPin).mockResolvedValue(null);
    vi.mocked(db.createDriver).mockResolvedValue(43);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.createDriver({
      name: "No Dates Driver",
      pin: "9999",
    });

    expect(result.success).toBe(true);
    expect(db.createDriver).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "No Dates Driver",
        pin: "9999",
      })
    );
  });

  it("rejects invalid date format for birthday", async () => {
    const caller = appRouter.createCaller(createAdminContext());

    await expect(
      caller.driver.admin.createDriver({
        name: "Bad Date",
        pin: "1111",
        birthday: "15/03/1990", // wrong format
      })
    ).rejects.toThrow();
  });

  it("rejects invalid date format for startDate", async () => {
    const caller = appRouter.createCaller(createAdminContext());

    await expect(
      caller.driver.admin.createDriver({
        name: "Bad Date",
        pin: "2222",
        startDate: "Jan 1 2024", // wrong format
      })
    ).rejects.toThrow();
  });
});

// =============================================
// UPDATE DRIVER WITH BIRTHDAY/STARTDATE
// =============================================
describe("driver.admin.updateDriver with birthday/startDate", () => {
  it("updates a driver's birthday and startDate", async () => {
    vi.mocked(db.updateDriver).mockResolvedValue(undefined);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.updateDriver({
      id: 1,
      birthday: "1992-12-25",
      startDate: "2021-06-15",
    });

    expect(result.success).toBe(true);
    expect(db.updateDriver).toHaveBeenCalledWith(1, {
      birthday: "1992-12-25",
      startDate: "2021-06-15",
    });
  });

  it("allows clearing birthday with null", async () => {
    vi.mocked(db.updateDriver).mockResolvedValue(undefined);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.updateDriver({
      id: 1,
      birthday: null,
    });

    expect(result.success).toBe(true);
    expect(db.updateDriver).toHaveBeenCalledWith(1, { birthday: null });
  });
});
