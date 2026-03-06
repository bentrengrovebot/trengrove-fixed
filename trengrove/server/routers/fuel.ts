import { z } from "zod";
import { router, protectedProcedure } from "../_core/trpc";
import * as db from "../db";

export const fuelRouter = router({
  list: protectedProcedure.query(async () => {
    return db.getAllFuelRecords();
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return db.getFuelRecordById(input.id);
    }),

  create: protectedProcedure
    .input(
      z.object({
        truckId: z.number().nullable().optional(),
        vehicleRego: z.string().min(1),
        fillDate: z.string().min(1),
        litres: z.number().positive(),
        costPerLitre: z.number().nullable().optional(),
        totalCost: z.number(),
        odometerReading: z.number().nullable().optional(),
        station: z.string().optional(),
        fuelType: z.enum(["diesel", "petrol", "adblue", "other"]).default("diesel"),
        receiptUrl: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return db.createFuelRecord(input);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        data: z.object({
          vehicleRego: z.string().optional(),
          fillDate: z.string().optional(),
          litres: z.number().optional(),
          costPerLitre: z.number().nullable().optional(),
          totalCost: z.number().optional(),
          odometerReading: z.number().nullable().optional(),
          station: z.string().nullable().optional(),
          fuelType: z.enum(["diesel", "petrol", "adblue", "other"]).optional(),
          receiptUrl: z.string().nullable().optional(),
          notes: z.string().nullable().optional(),
        }),
      })
    )
    .mutation(async ({ input }) => {
      await db.updateFuelRecord(input.id, input.data);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await db.deleteFuelRecord(input.id);
      return { success: true };
    }),
});
