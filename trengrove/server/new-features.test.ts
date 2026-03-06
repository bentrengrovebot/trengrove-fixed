/**
 * Tests for new features: Forgot PIN, SOP viewer, Driver Truck Checks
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
  getShiftsForPayroll: vi.fn(),
  getApprovedTimeOffForPeriod: vi.fn(),
  getUpcomingCelebrations: vi.fn().mockResolvedValue([]),
  getDistanceToNearestZone: vi.fn(),

  // Geofence functions
  getAllGeofenceZones: vi.fn().mockResolvedValue([]),
  getGeofenceZoneById: vi.fn(),
  createGeofenceZone: vi.fn(),
  updateGeofenceZone: vi.fn(),
  deleteGeofenceZone: vi.fn(),
  checkPointInGeofence: vi.fn(),

  // SOP functions
  getAllSopCategories: vi.fn(),
  getSopCategoryById: vi.fn(),
  createSopCategory: vi.fn(),
  updateSopCategory: vi.fn(),
  deleteSopCategory: vi.fn(),
  getSopDocuments: vi.fn(),
  getSopDocumentById: vi.fn(),
  createSopDocument: vi.fn(),
  updateSopDocument: vi.fn(),
  deleteSopDocument: vi.fn(),
  searchSopDocuments: vi.fn(),

  // Truck check functions
  getAllTruckChecks: vi.fn(),
  getTruckCheckById: vi.fn(),
  createTruckCheck: vi.fn(),
  deleteTruckCheck: vi.fn(),

  // Incident functions
  getAllIncidents: vi.fn().mockResolvedValue([]),
  getIncidentById: vi.fn(),
  createIncident: vi.fn(),
  updateIncident: vi.fn(),
  deleteIncident: vi.fn(),

  // Asset functions
  getAllAssets: vi.fn().mockResolvedValue([]),
  getAssetById: vi.fn(),
  createAsset: vi.fn(),
  updateAsset: vi.fn(),
  deleteAsset: vi.fn(),

  // Maintenance functions
  getAllMaintenanceRecords: vi.fn().mockResolvedValue([]),
  getMaintenanceRecordById: vi.fn(),
  createMaintenanceRecord: vi.fn(),
  updateMaintenanceRecord: vi.fn(),
  deleteMaintenanceRecord: vi.fn(),

  // Fuel functions
  getAllFuelRecords: vi.fn().mockResolvedValue([]),
  getFuelRecordById: vi.fn(),
  createFuelRecord: vi.fn(),
  updateFuelRecord: vi.fn(),
  deleteFuelRecord: vi.fn(),

  // Performance log functions
  getAllPerformanceLogs: vi.fn().mockResolvedValue([]),
  getPerformanceLogById: vi.fn(),
  createPerformanceLog: vi.fn(),
  updatePerformanceLog: vi.fn(),
  deletePerformanceLog: vi.fn(),

  // Task functions
  getAllProjects: vi.fn().mockResolvedValue([]),
  getProjectById: vi.fn(),
  createProject: vi.fn(),
  updateProject: vi.fn(),
  deleteProject: vi.fn(),
  getAllTasks: vi.fn().mockResolvedValue([]),
  getTaskById: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
  getTasksByProject: vi.fn().mockResolvedValue([]),

  // Truck functions
  getAllTrucks: vi.fn().mockResolvedValue([]),
  getTruckById: vi.fn(),
  createTruck: vi.fn(),
  updateTruck: vi.fn(),
  deleteTruck: vi.fn(),
}));

// Mock notification module
vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

import * as db from "./db";
import { notifyOwner } from "./_core/notification";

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

beforeEach(() => {
  vi.clearAllMocks();
});

// ============================================
// FORGOT PIN TESTS
// ============================================
describe("driver.forgotPin", () => {
  it("sends notification when driver name matches", async () => {
    vi.mocked(db.getAllDrivers).mockResolvedValue([
      {
        id: 1,
        name: "Jake Campbell",
        pin: "1234",
        phone: null,
        email: null,
        hiTrakName: null,
        defaultVehicle: "KHR844",
        employmentType: "full-time",
        hourlyRate: 28.5,
        isActive: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ] as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.forgotPin({ driverName: "Jake" });

    expect(result.success).toBe(true);
    expect(result.message).toContain("manager has been notified");
    expect(notifyOwner).toHaveBeenCalledWith({
      title: "PIN Reset Request",
      content: expect.stringContaining("Jake Campbell"),
    });
  });

  it("sends notification even when no driver matches (no info leak)", async () => {
    vi.mocked(db.getAllDrivers).mockResolvedValue([]);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.forgotPin({ driverName: "Unknown Person" });

    expect(result.success).toBe(true);
    expect(result.message).toContain("manager has been notified");
    expect(notifyOwner).toHaveBeenCalledWith({
      title: "PIN Reset Request",
      content: expect.stringContaining("Unknown Person"),
    });
  });

  it("matches driver name case-insensitively", async () => {
    vi.mocked(db.getAllDrivers).mockResolvedValue([
      {
        id: 2,
        name: "Sarah Wilson",
        pin: "5678",
        phone: null,
        email: null,
        hiTrakName: null,
        defaultVehicle: null,
        employmentType: "part-time",
        hourlyRate: 25.0,
        isActive: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ] as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.driver.forgotPin({ driverName: "sarah" });

    expect(result.success).toBe(true);
    expect(notifyOwner).toHaveBeenCalledWith({
      title: "PIN Reset Request",
      content: expect.stringContaining("Sarah Wilson"),
    });
  });
});

// ============================================
// ADMIN PIN RESET TESTS
// ============================================
describe("driver.admin.updateDriver (PIN reset)", () => {
  it("allows admin to reset a driver's PIN", async () => {
    vi.mocked(db.updateDriver).mockResolvedValue(undefined);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.driver.admin.updateDriver({
      id: 1,
      pin: "9876",
    });

    expect(result.success).toBe(true);
    expect(db.updateDriver).toHaveBeenCalledWith(1, { pin: "9876" });
  });

  it("rejects non-4-digit PINs", async () => {
    const caller = appRouter.createCaller(createAdminContext());

    await expect(
      caller.driver.admin.updateDriver({ id: 1, pin: "12" })
    ).rejects.toThrow();
  });
});

// ============================================
// SOP / KNOWLEDGE BASE TESTS
// ============================================
describe("sop.getCategories", () => {
  it("returns all SOP categories (public access)", async () => {
    vi.mocked(db.getAllSopCategories).mockResolvedValue([
      { id: 1, name: "Safety", description: "Safety procedures", icon: "Shield", color: "#ef4444", sortOrder: 1, createdAt: new Date(), updatedAt: new Date() },
      { id: 2, name: "Operations", description: "Ops procedures", icon: "Truck", color: "#3b82f6", sortOrder: 2, createdAt: new Date(), updatedAt: new Date() },
    ] as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.sop.getCategories();

    expect(result).toHaveLength(2);
    expect(result[0].name).toBe("Safety");
    expect(result[1].name).toBe("Operations");
  });
});

describe("sop.getDocuments", () => {
  it("returns all SOP documents (public access)", async () => {
    vi.mocked(db.getSopDocuments).mockResolvedValue([
      { id: 1, categoryId: 1, title: "Pre-Trip Inspection", content: "# Pre-Trip...", version: "1.0", status: "published", lastEditedBy: "System", createdAt: new Date(), updatedAt: new Date() },
    ] as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.sop.getDocuments({});

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Pre-Trip Inspection");
  });
});

describe("sop.search", () => {
  it("searches SOP documents by query (public access)", async () => {
    vi.mocked(db.searchSopDocuments).mockResolvedValue([
      { id: 1, categoryId: 1, title: "Fatigue Management", content: "# Fatigue...", version: "1.0", status: "published", lastEditedBy: "System", createdAt: new Date(), updatedAt: new Date() },
    ] as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.sop.search({ query: "fatigue" });

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Fatigue Management");
    expect(db.searchSopDocuments).toHaveBeenCalledWith("fatigue");
  });
});

describe("sop.getDocumentById", () => {
  it("returns a single SOP document by ID (public access)", async () => {
    vi.mocked(db.getSopDocumentById).mockResolvedValue({
      id: 3,
      categoryId: 2,
      title: "Load Securement",
      content: "# Load Securement Standards...",
      version: "1.0",
      status: "published",
      lastEditedBy: "System",
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.sop.getDocumentById({ id: 3 });

    expect(result).not.toBeNull();
    expect(result?.title).toBe("Load Securement");
  });
});

// ============================================
// TRUCK CHECK TESTS
// ============================================
describe("truckCheck.create", () => {
  it("allows driver to submit a pre-trip inspection (public access)", async () => {
    vi.mocked(db.createTruckCheck).mockResolvedValue({ id: 1 } as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.truckCheck.create({
      driverId: 1,
      driverName: "Jake Campbell",
      vehicleRego: "KHR844",
      checkDate: "2026-03-05",
      checkType: "pre_trip",
      odometerReading: 245000,
      checkResult: "pass",
      checkItems: [
        { item: "Tyres", category: "Exterior", status: "ok" },
        { item: "Brakes", category: "Brakes", status: "ok" },
      ],
    });

    expect(result).toEqual({ id: 1 });
    expect(db.createTruckCheck).toHaveBeenCalledWith(
      expect.objectContaining({
        driverId: 1,
        driverName: "Jake Campbell",
        vehicleRego: "KHR844",
        checkResult: "pass",
      })
    );
  });

  it("records defects in truck check submission", async () => {
    vi.mocked(db.createTruckCheck).mockResolvedValue({ id: 2 } as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.truckCheck.create({
      driverId: 1,
      driverName: "Jake Campbell",
      vehicleRego: "FWW266",
      checkDate: "2026-03-05",
      checkType: "pre_trip",
      checkResult: "pass_with_defects",
      checkItems: [
        { item: "Tyres", category: "Exterior", status: "ok" },
        { item: "Windscreen", category: "Exterior", status: "defect", notes: "Small chip" },
      ],
      defectsSummary: "Windscreen: Small chip",
    });

    expect(result).toEqual({ id: 2 });
    expect(db.createTruckCheck).toHaveBeenCalledWith(
      expect.objectContaining({
        checkResult: "pass_with_defects",
        defectsSummary: "Windscreen: Small chip",
      })
    );
  });

  it("handles critical fail result", async () => {
    vi.mocked(db.createTruckCheck).mockResolvedValue({ id: 3 } as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.truckCheck.create({
      driverId: 2,
      driverName: "Sarah Wilson",
      vehicleRego: "ABC123",
      checkDate: "2026-03-05",
      checkType: "pre_trip",
      checkResult: "fail",
      checkItems: [
        { item: "Service brake", category: "Brakes", status: "defect", notes: "Brake failure" },
      ],
      defectsSummary: "Service brake: Brake failure",
    });

    expect(result).toEqual({ id: 3 });
    expect(db.createTruckCheck).toHaveBeenCalledWith(
      expect.objectContaining({
        checkResult: "fail",
      })
    );
  });
});

describe("truckCheck.list", () => {
  it("returns all truck checks (admin only)", async () => {
    vi.mocked(db.getAllTruckChecks).mockResolvedValue([
      {
        id: 1,
        driverId: 1,
        driverName: "Jake Campbell",
        truckId: null,
        vehicleRego: "KHR844",
        checkDate: "2026-03-05",
        checkType: "pre_trip",
        odometerReading: 245000,
        checkResult: "pass",
        checkItems: [],
        defectsSummary: null,
        signatureUrl: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ] as any);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.truckCheck.list();

    expect(result).toHaveLength(1);
    expect(result[0].driverName).toBe("Jake Campbell");
  });
});

describe("truckCheck.delete", () => {
  it("allows admin to delete a truck check", async () => {
    vi.mocked(db.deleteTruckCheck).mockResolvedValue(undefined);

    const caller = appRouter.createCaller(createAdminContext());
    const result = await caller.truckCheck.delete({ id: 1 });

    expect(result.success).toBe(true);
    expect(db.deleteTruckCheck).toHaveBeenCalledWith(1);
  });
});

// ============================================
// ACTIVE TRUCKS ENDPOINT (Vehicle Dropdown)
// ============================================
describe("truckCheck.activeTrucks", () => {
  it("returns only active trucks for driver dropdown (public access)", async () => {
    vi.mocked(db.getAllTrucks).mockResolvedValue([
      { id: 1, registration: "KHR844", name: "Truck 1", make: "Isuzu", model: "FRR", year: 2020, truckStatus: "active", cofDueDate: null, regoDueDate: null, rucDueDate: null, odometer: 245000, notes: null, photoUrl: null, createdAt: new Date(), updatedAt: new Date() },
      { id: 2, registration: "FWW266", name: "Truck 2", make: "Hino", model: "500", year: 2019, truckStatus: "active", cofDueDate: null, regoDueDate: null, rucDueDate: null, odometer: 180000, notes: null, photoUrl: null, createdAt: new Date(), updatedAt: new Date() },
      { id: 3, registration: "OLD001", name: "Old Truck", make: "Fuso", model: "Fighter", year: 2010, truckStatus: "decommissioned", cofDueDate: null, regoDueDate: null, rucDueDate: null, odometer: 500000, notes: null, photoUrl: null, createdAt: new Date(), updatedAt: new Date() },
    ] as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.truckCheck.activeTrucks();

    expect(result).toHaveLength(2);
    expect(result[0].registration).toBe("KHR844");
    expect(result[1].registration).toBe("FWW266");
    // Decommissioned truck should be filtered out
    expect(result.find((t) => t.registration === "OLD001")).toBeUndefined();
  });

  it("returns only id, registration, name, make, model fields", async () => {
    vi.mocked(db.getAllTrucks).mockResolvedValue([
      { id: 1, registration: "KHR844", name: "Truck 1", make: "Isuzu", model: "FRR", year: 2020, truckStatus: "active", cofDueDate: "2026-06-01", regoDueDate: "2026-12-01", rucDueDate: "2026-09-01", odometer: 245000, notes: "Good condition", photoUrl: "https://example.com/photo.jpg", createdAt: new Date(), updatedAt: new Date() },
    ] as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.truckCheck.activeTrucks();

    expect(result).toHaveLength(1);
    const truck = result[0];
    expect(truck).toHaveProperty("id");
    expect(truck).toHaveProperty("registration");
    expect(truck).toHaveProperty("name");
    expect(truck).toHaveProperty("make");
    expect(truck).toHaveProperty("model");
    // Should NOT expose sensitive fields
    expect(truck).not.toHaveProperty("cofDueDate");
    expect(truck).not.toHaveProperty("odometer");
    expect(truck).not.toHaveProperty("notes");
  });

  it("returns empty array when no trucks exist", async () => {
    vi.mocked(db.getAllTrucks).mockResolvedValue([]);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.truckCheck.activeTrucks();

    expect(result).toHaveLength(0);
  });
});

describe("truckCheck.create with truckId", () => {
  it("submits truck check linked to an asset register vehicle", async () => {
    vi.mocked(db.createTruckCheck).mockResolvedValue({ id: 10 } as any);

    const caller = appRouter.createCaller(createPublicContext());
    const result = await caller.truckCheck.create({
      driverId: 1,
      driverName: "Jake Campbell",
      truckId: 5,
      vehicleRego: "KHR844",
      checkDate: "2026-03-05",
      checkType: "pre_trip",
      checkResult: "pass",
      checkItems: [{ item: "Tyres", category: "Exterior", status: "ok" }],
    });

    expect(result).toEqual({ id: 10 });
    expect(db.createTruckCheck).toHaveBeenCalledWith(
      expect.objectContaining({
        truckId: 5,
        vehicleRego: "KHR844",
      })
    );
  });
});
