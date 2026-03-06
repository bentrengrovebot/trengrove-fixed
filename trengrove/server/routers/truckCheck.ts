// Truck check inspection router
import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "../_core/trpc";
import {
  getAllTruckChecks,
  getTruckCheckById,
  createTruckCheck,
  deleteTruckCheck,
  getAllTrucks,
} from "../db";

export const truckCheckRouter = router({
  // Public: drivers can fetch active trucks for the inspection dropdown
  activeTrucks: publicProcedure.query(async () => {
    const allTrucks = await getAllTrucks();
    return allTrucks
      .filter((t) => t.truckStatus === "active")
      .map((t) => ({
        id: t.id,
        registration: t.registration,
        name: t.name,
        make: t.make,
        model: t.model,
      }));
  }),

  list: protectedProcedure.query(async () => {
    return getAllTruckChecks();
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return getTruckCheckById(input.id);
    }),

  // publicProcedure so drivers can submit checks via PIN auth (no OAuth)
  create: publicProcedure
    .input(
      z.object({
        driverId: z.number(),
        driverName: z.string().min(1),
        truckId: z.number().nullable().optional(),
        vehicleRego: z.string().min(1),
        checkDate: z.string().min(1),
        checkType: z.enum(["pre_trip", "post_trip", "weekly"]).default("pre_trip"),
        odometerReading: z.number().nullable().optional(),
        checkResult: z.enum(["pass", "fail", "pass_with_defects"]).default("pass"),
        checkItems: z.any().optional(),
        defectsSummary: z.string().optional(),
        signatureUrl: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      return createTruckCheck(input);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteTruckCheck(input.id);
      return { success: true };
    }),
});
