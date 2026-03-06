import { z } from "zod";
import { router, protectedProcedure } from "../_core/trpc";
import * as db from "../db";

export const performanceLogRouter = router({
  list: protectedProcedure.query(async () => {
    return db.getAllPerformanceLogs();
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return db.getPerformanceLogById(input.id);
    }),

  create: protectedProcedure
    .input(
      z.object({
        driverId: z.number(),
        driverName: z.string().min(1),
        entryType: z.enum([
          "commendation", "warning", "coaching", "incident_note",
          "customer_feedback", "safety_observation", "other",
        ]).default("other"),
        severity: z.enum(["positive", "neutral", "minor", "major", "critical"]).default("neutral"),
        entryDate: z.string().min(1),
        title: z.string().min(1),
        description: z.string().optional(),
        actionTaken: z.string().optional(),
        followUpDate: z.string().optional(),
        incidentId: z.number().nullable().optional(),
        recordedBy: z.string().optional(),
        performanceStatus: z.enum(["open", "acknowledged", "resolved", "closed"]).default("open"),
      })
    )
    .mutation(async ({ input }) => {
      return db.createPerformanceLog(input);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        data: z.object({
          entryType: z.enum([
            "commendation", "warning", "coaching", "incident_note",
            "customer_feedback", "safety_observation", "other",
          ]).optional(),
          severity: z.enum(["positive", "neutral", "minor", "major", "critical"]).optional(),
          title: z.string().optional(),
          description: z.string().nullable().optional(),
          actionTaken: z.string().nullable().optional(),
          followUpDate: z.string().nullable().optional(),
          performanceStatus: z.enum(["open", "acknowledged", "resolved", "closed"]).optional(),
        }),
      })
    )
    .mutation(async ({ input }) => {
      await db.updatePerformanceLog(input.id, input.data);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deletePerformanceLog(input.id);
      return { success: true };
    }),
});
