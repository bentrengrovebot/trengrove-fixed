import { z } from "zod";
import { router, protectedProcedure } from "../_core/trpc";
import * as db from "../db";

export const maintenanceRouter = router({
  list: protectedProcedure.query(async () => {
    return db.getAllMaintenanceRecords();
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return db.getMaintenanceRecordById(input.id);
    }),

  create: protectedProcedure
    .input(
      z.object({
        truckId: z.number().nullable().optional(),
        assetId: z.number().nullable().optional(),
        vehicleName: z.string().min(1),
        maintenanceType: z.enum([
          "scheduled_service", "repair", "inspection", "cof_wof",
          "tyre_replacement", "brake_service", "electrical", "body_work", "other",
        ]).default("scheduled_service"),
        description: z.string().optional(),
        provider: z.string().optional(),
        invoiceNumber: z.string().optional(),
        invoiceUrl: z.string().optional(),
        serviceDate: z.string().min(1),
        nextServiceDue: z.string().optional(),
        odometerReading: z.number().nullable().optional(),
        cost: z.number().nullable().optional(),
        maintenanceStatus: z.enum(["completed", "scheduled", "in_progress", "cancelled"]).default("completed"),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return db.createMaintenanceRecord(input);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        data: z.object({
          vehicleName: z.string().optional(),
          maintenanceType: z.enum([
            "scheduled_service", "repair", "inspection", "cof_wof",
            "tyre_replacement", "brake_service", "electrical", "body_work", "other",
          ]).optional(),
          description: z.string().optional(),
          provider: z.string().optional(),
          invoiceNumber: z.string().optional(),
          invoiceUrl: z.string().optional(),
          serviceDate: z.string().optional(),
          nextServiceDue: z.string().nullable().optional(),
          odometerReading: z.number().nullable().optional(),
          cost: z.number().nullable().optional(),
          maintenanceStatus: z.enum(["completed", "scheduled", "in_progress", "cancelled"]).optional(),
          notes: z.string().nullable().optional(),
        }),
      })
    )
    .mutation(async ({ input }) => {
      await db.updateMaintenanceRecord(input.id, input.data);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteMaintenanceRecord(input.id);
      return { success: true };
    }),
});
