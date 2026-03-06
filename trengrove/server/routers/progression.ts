/**
 * Progression router — Driver progression/gamification system.
 * Levels, metrics calculation, and level assignment.
 */
import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "../_core/trpc";
import {
  getAllProgressionLevels,
  getProgressionLevelById,
  createProgressionLevel,
  updateProgressionLevel,
  deleteProgressionLevel,
  getDriverProgression,
  getAllDriverProgressions,
  upsertDriverProgression,
  addProgressionHistory,
  getDriverProgressionHistory,
  calculateDriverMetrics,
  getAllDrivers,
  getDriverById,
} from "../db";

/** Shared helper: determine the highest level a driver qualifies for based on metrics */
function determineQualifiedLevel(
  metrics: { tenureMonths: number; truckCheckPct: number; attendancePct: number; trainingCount: number; warningCount: number; commendationCount: number },
  activeLevels: { id: number; levelNumber: number; name: string; minTenureMonths: number; minTruckCheckPct: number; minAttendancePct: number; minTrainingCount: number; maxWarnings: number; minCommendations: number }[]
) {
  let qualifiedLevel = activeLevels[0] ?? null;
  for (const level of activeLevels) {
    if (
      metrics.tenureMonths >= level.minTenureMonths &&
      metrics.truckCheckPct >= level.minTruckCheckPct &&
      metrics.attendancePct >= level.minAttendancePct &&
      metrics.trainingCount >= level.minTrainingCount &&
      metrics.warningCount <= level.maxWarnings &&
      metrics.commendationCount >= level.minCommendations
    ) {
      qualifiedLevel = level;
    }
  }
  return qualifiedLevel;
}

export const progressionRouter = router({
  // ── Levels CRUD ──────────────────────────────────────────────────────

  /** Get all progression levels */
  getLevels: publicProcedure.query(async () => {
    return getAllProgressionLevels();
  }),

  /** Get a single level */
  getLevel: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return getProgressionLevelById(input.id);
    }),

  /** Create a new level */
  createLevel: protectedProcedure
    .input(z.object({
      levelNumber: z.number().min(1),
      name: z.string().min(1),
      description: z.string().optional(),
      color: z.string().default("#6b7280"),
      icon: z.string().default("shield"),
      minTenureMonths: z.number().min(0).default(0),
      minTruckCheckPct: z.number().min(0).max(100).default(0),
      minAttendancePct: z.number().min(0).max(100).default(0),
      minTrainingCount: z.number().min(0).default(0),
      maxWarnings: z.number().min(0).default(99),
      minCommendations: z.number().min(0).default(0),
      suggestedRate: z.number().nullable().optional(),
    }))
    .mutation(async ({ input }) => {
      const id = await createProgressionLevel(input);
      return { id };
    }),

  /** Update a level */
  updateLevel: protectedProcedure
    .input(z.object({
      id: z.number(),
      levelNumber: z.number().min(1).optional(),
      name: z.string().min(1).optional(),
      description: z.string().optional(),
      color: z.string().optional(),
      icon: z.string().optional(),
      minTenureMonths: z.number().min(0).optional(),
      minTruckCheckPct: z.number().min(0).max(100).optional(),
      minAttendancePct: z.number().min(0).max(100).optional(),
      minTrainingCount: z.number().min(0).optional(),
      maxWarnings: z.number().min(0).optional(),
      minCommendations: z.number().min(0).optional(),
      suggestedRate: z.number().nullable().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateProgressionLevel(id, data);
      return { success: true };
    }),

  /** Delete a level */
  deleteLevel: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteProgressionLevel(input.id);
      return { success: true };
    }),

  /** Seed default levels (one-time setup) */
  seedDefaultLevels: protectedProcedure.mutation(async () => {
    const existing = await getAllProgressionLevels();
    if (existing.length > 0) {
      return { seeded: false, message: "Levels already exist" };
    }

    const defaults = [
      {
        levelNumber: 1,
        name: "Starter",
        description: "New to the team. Learning the ropes, building habits.",
        color: "#94a3b8",
        icon: "shield",
        minTenureMonths: 0,
        minTruckCheckPct: 0,
        minAttendancePct: 0,
        minTrainingCount: 0,
        maxWarnings: 99,
        minCommendations: 0,
        suggestedRate: 23.15,
      },
      {
        levelNumber: 2,
        name: "Reliable",
        description: "Consistent performer. Shows up on time, completes checks.",
        color: "#3b82f6",
        icon: "thumbs-up",
        minTenureMonths: 3,
        minTruckCheckPct: 70,
        minAttendancePct: 90,
        minTrainingCount: 3,
        maxWarnings: 2,
        minCommendations: 0,
        suggestedRate: 25.00,
      },
      {
        levelNumber: 3,
        name: "Skilled",
        description: "Competent driver. Good compliance, positive feedback.",
        color: "#10b981",
        icon: "star",
        minTenureMonths: 6,
        minTruckCheckPct: 85,
        minAttendancePct: 95,
        minTrainingCount: 6,
        maxWarnings: 1,
        minCommendations: 2,
        suggestedRate: 28.00,
      },
      {
        levelNumber: 4,
        name: "Senior",
        description: "Experienced and trusted. Mentors others, handles complex runs.",
        color: "#f59e0b",
        icon: "award",
        minTenureMonths: 12,
        minTruckCheckPct: 95,
        minAttendancePct: 97,
        minTrainingCount: 10,
        maxWarnings: 0,
        minCommendations: 5,
        suggestedRate: 31.00,
      },
      {
        levelNumber: 5,
        name: "Elite",
        description: "Top performer. Exemplary record, leadership material.",
        color: "#8b5cf6",
        icon: "crown",
        minTenureMonths: 24,
        minTruckCheckPct: 98,
        minAttendancePct: 98,
        minTrainingCount: 15,
        maxWarnings: 0,
        minCommendations: 10,
        suggestedRate: 35.00,
      },
    ];

    for (const level of defaults) {
      await createProgressionLevel(level);
    }

    return { seeded: true, count: defaults.length };
  }),

  // ── Driver Progression ───────────────────────────────────────────────

  /** Get a driver's progression record */
  getDriverProgression: publicProcedure
    .input(z.object({ driverId: z.number() }))
    .query(async ({ input }) => {
      const prog = await getDriverProgression(input.driverId);
      const levels = await getAllProgressionLevels();
      const driver = await getDriverById(input.driverId);

      if (!prog) {
        return {
          progression: null,
          currentLevel: null,
          nextLevel: levels.length > 0 ? levels[0] : null,
          levels,
          driver: driver ? { id: driver.id, name: driver.name } : null,
        };
      }

      const currentLevel = prog.currentLevelId
        ? levels.find(l => l.id === prog.currentLevelId) ?? null
        : null;
      const nextLevel = prog.nextLevelId
        ? levels.find(l => l.id === prog.nextLevelId) ?? null
        : null;

      return { progression: prog, currentLevel, nextLevel, levels, driver: driver ? { id: driver.id, name: driver.name } : null };
    }),

  /** Get all drivers with their progression data (admin overview) */
  getAllDriverProgressions: protectedProcedure.query(async () => {
    const allDrivers = await getAllDrivers(true);
    const allProgressions = await getAllDriverProgressions();
    const levels = await getAllProgressionLevels();

    return allDrivers.map(driver => {
      const prog = allProgressions.find(p => p.driverId === driver.id);
      const currentLevel = prog?.currentLevelId
        ? levels.find(l => l.id === prog.currentLevelId) ?? null
        : null;
      const nextLevel = prog?.nextLevelId
        ? levels.find(l => l.id === prog.nextLevelId) ?? null
        : null;

      return {
        driver: {
          id: driver.id,
          name: driver.name,
          startDate: driver.startDate,
          employmentType: driver.employmentType,
          hourlyRate: driver.hourlyRate,
        },
        progression: prog ?? null,
        currentLevel,
        nextLevel,
      };
    });
  }),

  /** Calculate and update metrics for a single driver */
  recalculate: protectedProcedure
    .input(z.object({ driverId: z.number() }))
    .mutation(async ({ input }) => {
      const metrics = await calculateDriverMetrics(input.driverId);
      if (!metrics) return { success: false, message: "Driver not found" };

      const levels = await getAllProgressionLevels();
      const activeLevels = levels.filter(l => l.isActive);

      const qualifiedLevel = determineQualifiedLevel(metrics, activeLevels);

      // Determine next level
      const nextLevel = qualifiedLevel
        ? activeLevels.find(l => l.levelNumber === qualifiedLevel!.levelNumber + 1) ?? null
        : activeLevels[0] ?? null;

      // Check if level changed
      const currentProg = await getDriverProgression(input.driverId);
      const oldLevelId = currentProg?.currentLevelId ?? null;
      const newLevelId = qualifiedLevel?.id ?? null;

      // Upsert progression
      await upsertDriverProgression({
        driverId: input.driverId,
        currentLevelId: newLevelId,
        tenureMonths: metrics.tenureMonths,
        truckCheckPct: metrics.truckCheckPct,
        attendancePct: metrics.attendancePct,
        trainingCount: metrics.trainingCount,
        warningCount: metrics.warningCount,
        commendationCount: metrics.commendationCount,
        overallScore: metrics.overallScore,
        nextLevelId: nextLevel?.id ?? null,
      });

      // Log level change if it happened
      if (oldLevelId !== newLevelId) {
        const driver = await getDriverById(input.driverId);
        await addProgressionHistory({
          driverId: input.driverId,
          driverName: driver?.name ?? "Unknown",
          fromLevelId: oldLevelId,
          toLevelId: newLevelId!,
          reason: "Auto-calculated based on metrics",
          changedBy: "System",
          metricsSnapshot: metrics,
        });
      }

      return {
        success: true,
        metrics,
        currentLevel: qualifiedLevel,
        nextLevel,
        levelChanged: oldLevelId !== newLevelId,
      };
    }),

  /** Recalculate all drivers */
  recalculateAll: protectedProcedure.mutation(async () => {
    const allDrivers = await getAllDrivers(true);
    // Fetch levels ONCE before the loop — not per driver
    const levels = await getAllProgressionLevels();
    const activeLevels = levels.filter(l => l.isActive);
    const results = [];
    for (const driver of allDrivers) {
      const metrics = await calculateDriverMetrics(driver.id);
      if (!metrics) continue;

      const qualifiedLevel = determineQualifiedLevel(metrics, activeLevels);

      const nextLevel = qualifiedLevel
        ? activeLevels.find(l => l.levelNumber === qualifiedLevel!.levelNumber + 1) ?? null
        : activeLevels[0] ?? null;

      const currentProg = await getDriverProgression(driver.id);
      const oldLevelId = currentProg?.currentLevelId ?? null;
      const newLevelId = qualifiedLevel?.id ?? null;

      await upsertDriverProgression({
        driverId: driver.id,
        currentLevelId: newLevelId,
        tenureMonths: metrics.tenureMonths,
        truckCheckPct: metrics.truckCheckPct,
        attendancePct: metrics.attendancePct,
        trainingCount: metrics.trainingCount,
        warningCount: metrics.warningCount,
        commendationCount: metrics.commendationCount,
        overallScore: metrics.overallScore,
        nextLevelId: nextLevel?.id ?? null,
      });

      if (oldLevelId !== newLevelId) {
        await addProgressionHistory({
          driverId: driver.id,
          driverName: driver.name,
          fromLevelId: oldLevelId,
          toLevelId: newLevelId!,
          reason: "Bulk recalculation",
          changedBy: "System",
          metricsSnapshot: metrics,
        });
      }

      results.push({
        driverId: driver.id,
        driverName: driver.name,
        level: qualifiedLevel?.name ?? "Unassigned",
        score: metrics.overallScore,
      });
    }

    return { updated: results.length, results };
  }),

  /** Get progression history for a driver */
  getHistory: protectedProcedure
    .input(z.object({ driverId: z.number() }))
    .query(async ({ input }) => {
      return getDriverProgressionHistory(input.driverId);
    }),

  /** Manually set a driver's level (admin override) */
  setDriverLevel: protectedProcedure
    .input(z.object({
      driverId: z.number(),
      levelId: z.number(),
      reason: z.string().optional(),
      adminNotes: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const driver = await getDriverById(input.driverId);
      if (!driver) return { success: false, message: "Driver not found" };

      const currentProg = await getDriverProgression(input.driverId);
      const oldLevelId = currentProg?.currentLevelId ?? null;

      const levels = await getAllProgressionLevels();
      const targetLevel = levels.find(l => l.id === input.levelId);
      if (!targetLevel) return { success: false, message: "Level not found" };

      const nextLevel = levels.find(l => l.levelNumber === targetLevel.levelNumber + 1) ?? null;

      await upsertDriverProgression({
        driverId: input.driverId,
        currentLevelId: input.levelId,
        tenureMonths: currentProg?.tenureMonths ?? 0,
        truckCheckPct: currentProg?.truckCheckPct ?? 0,
        attendancePct: currentProg?.attendancePct ?? 0,
        trainingCount: currentProg?.trainingCount ?? 0,
        warningCount: currentProg?.warningCount ?? 0,
        commendationCount: currentProg?.commendationCount ?? 0,
        overallScore: currentProg?.overallScore ?? 0,
        nextLevelId: nextLevel?.id ?? null,
        adminNotes: input.adminNotes,
      });

      if (oldLevelId !== input.levelId) {
        await addProgressionHistory({
          driverId: input.driverId,
          driverName: driver.name,
          fromLevelId: oldLevelId,
          toLevelId: input.levelId,
          reason: input.reason ?? "Manual admin override",
          changedBy: "Admin",
          metricsSnapshot: currentProg ? {
            tenureMonths: currentProg.tenureMonths,
            truckCheckPct: currentProg.truckCheckPct,
            attendancePct: currentProg.attendancePct,
            trainingCount: currentProg.trainingCount,
            warningCount: currentProg.warningCount,
            commendationCount: currentProg.commendationCount,
            overallScore: currentProg.overallScore,
          } : undefined,
        });
      }

      return { success: true };
    }),
});
