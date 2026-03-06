import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

/**
 * Tests for the progression router.
 * We mock the db module to avoid needing a real database connection.
 */

let levels: any[] = [];
let progressions: any[] = [];
let history: any[] = [];
let idCounter = 1;

function resetState() {
  levels = [];
  progressions = [];
  history = [];
  idCounter = 1;
}

vi.mock("./db", () => ({
  getAllProgressionLevels: vi.fn(() => [...levels].sort((a: any, b: any) => a.levelNumber - b.levelNumber)),
  getProgressionLevelById: vi.fn((id: number) => levels.find((l: any) => l.id === id) ?? null),
  createProgressionLevel: vi.fn((data: any) => {
    const id = idCounter++;
    levels.push({ id, ...data, isActive: data.isActive ?? 1, createdAt: new Date(), updatedAt: new Date() });
    return id;
  }),
  updateProgressionLevel: vi.fn((id: number, data: any) => {
    const idx = levels.findIndex((l: any) => l.id === id);
    if (idx >= 0) levels[idx] = { ...levels[idx], ...data };
  }),
  deleteProgressionLevel: vi.fn((id: number) => {
    levels = levels.filter((l: any) => l.id !== id);
  }),
  getDriverProgression: vi.fn((driverId: number) => progressions.find((p: any) => p.driverId === driverId) ?? null),
  getAllDriverProgressions: vi.fn(() => [...progressions]),
  upsertDriverProgression: vi.fn((data: any) => {
    const idx = progressions.findIndex((p: any) => p.driverId === data.driverId);
    if (idx >= 0) {
      progressions[idx] = { ...progressions[idx], ...data };
      return progressions[idx].id;
    } else {
      const id = idCounter++;
      progressions.push({ id, ...data });
      return id;
    }
  }),
  addProgressionHistory: vi.fn((data: any) => {
    const id = idCounter++;
    history.push({ id, ...data, createdAt: new Date() });
    return id;
  }),
  getDriverProgressionHistory: vi.fn((driverId: number) =>
    history.filter((h: any) => h.driverId === driverId).sort((a: any, b: any) => b.createdAt - a.createdAt)
  ),
  calculateDriverMetrics: vi.fn((driverId: number) => ({
    driverId,
    tenureMonths: 6,
    truckCheckPct: 85,
    attendancePct: 95,
    trainingCount: 5,
    warningCount: 0,
    commendationCount: 3,
    overallScore: 72,
  })),
  getAllDrivers: vi.fn(() => [
    { id: 1, name: "Test Driver", startDate: "2025-06-01", employmentType: "full_time", hourlyRate: 25 },
  ]),
  getDriverById: vi.fn((id: number) => {
    if (id === 1) return { id: 1, name: "Test Driver", startDate: "2025-06-01", employmentType: "full_time", hourlyRate: 25 };
    return null;
  }),
}));

function createAdminContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "admin-user",
      email: "admin@trengrove.co.nz",
      name: "Admin",
      loginMethod: "manus",
      role: "admin",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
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

describe("progression router", () => {
  beforeEach(() => {
    resetState();
  });

  describe("getLevels", () => {
    it("returns empty array when no levels exist", async () => {
      const caller = appRouter.createCaller(createPublicContext());
      const result = await caller.progression.getLevels();
      expect(result).toEqual([]);
    });
  });

  describe("seedDefaultLevels", () => {
    it("seeds 5 default levels", async () => {
      const caller = appRouter.createCaller(createAdminContext());
      const result = await caller.progression.seedDefaultLevels();
      expect(result.seeded).toBe(true);
      expect(result.count).toBe(5);

      const allLevels = await caller.progression.getLevels();
      expect(allLevels.length).toBe(5);
      expect(allLevels[0].name).toBe("Starter");
      expect(allLevels[4].name).toBe("Elite");
    });

    it("does not re-seed if levels already exist", async () => {
      const caller = appRouter.createCaller(createAdminContext());
      await caller.progression.seedDefaultLevels();
      const result = await caller.progression.seedDefaultLevels();
      expect(result.seeded).toBe(false);
    });
  });

  describe("createLevel", () => {
    it("creates a new level with correct data", async () => {
      const caller = appRouter.createCaller(createAdminContext());
      const result = await caller.progression.createLevel({
        levelNumber: 1,
        name: "Beginner",
        description: "New driver",
        color: "#3b82f6",
        icon: "shield",
        minTenureMonths: 0,
        minTruckCheckPct: 0,
        minAttendancePct: 0,
        minTrainingCount: 0,
        maxWarnings: 99,
        minCommendations: 0,
      });
      expect(result.id).toBeDefined();

      const allLevels = await caller.progression.getLevels();
      expect(allLevels.length).toBe(1);
      expect(allLevels[0].name).toBe("Beginner");
    });
  });

  describe("updateLevel", () => {
    it("updates an existing level", async () => {
      const caller = appRouter.createCaller(createAdminContext());
      const { id } = await caller.progression.createLevel({
        levelNumber: 1,
        name: "Beginner",
        color: "#3b82f6",
        icon: "shield",
      });

      await caller.progression.updateLevel({ id, name: "Novice" });
      const allLevels = await caller.progression.getLevels();
      expect(allLevels[0].name).toBe("Novice");
    });
  });

  describe("deleteLevel", () => {
    it("deletes a level", async () => {
      const caller = appRouter.createCaller(createAdminContext());
      const { id } = await caller.progression.createLevel({
        levelNumber: 1,
        name: "Temp",
        color: "#000",
        icon: "shield",
      });

      await caller.progression.deleteLevel({ id });
      const allLevels = await caller.progression.getLevels();
      expect(allLevels.length).toBe(0);
    });
  });

  describe("getDriverProgression", () => {
    it("returns null progression when driver has no record", async () => {
      const caller = appRouter.createCaller(createPublicContext());
      const result = await caller.progression.getDriverProgression({ driverId: 1 });
      expect(result.progression).toBeNull();
      expect(result.currentLevel).toBeNull();
    });
  });

  describe("recalculate", () => {
    it("calculates metrics and assigns a level", async () => {
      const caller = appRouter.createCaller(createAdminContext());

      // Seed levels first
      await caller.progression.seedDefaultLevels();

      // Recalculate driver 1
      const result = await caller.progression.recalculate({ driverId: 1 });
      expect(result.success).toBe(true);
      expect(result.metrics).toBeDefined();
      expect(result.metrics!.tenureMonths).toBe(6);
      expect(result.metrics!.overallScore).toBe(72);
      expect(result.currentLevel).toBeDefined();
    });
  });

  describe("setDriverLevel", () => {
    it("manually sets a driver level", async () => {
      const caller = appRouter.createCaller(createAdminContext());
      await caller.progression.seedDefaultLevels();
      const allLevels = await caller.progression.getLevels();

      const result = await caller.progression.setDriverLevel({
        driverId: 1,
        levelId: allLevels[2].id, // "Skilled"
        reason: "Performance review",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("getAllDriverProgressions", () => {
    it("returns all drivers with their progression data", async () => {
      const caller = appRouter.createCaller(createAdminContext());
      const result = await caller.progression.getAllDriverProgressions();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(1);
      expect(result[0].driver.name).toBe("Test Driver");
    });
  });

  describe("getHistory", () => {
    it("returns empty history for driver with no changes", async () => {
      const caller = appRouter.createCaller(createAdminContext());
      const result = await caller.progression.getHistory({ driverId: 1 });
      expect(result).toEqual([]);
    });
  });
});
