/**
 * Asset Register Router
 * CRUD for trailers, forklifts, tools, safety equipment, etc.
 */
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const assetRouter = router({
  list: protectedProcedure.query(async () => {
    return db.getAllAssets();
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ input }) => {
      return db.getAssetById(input.id);
    }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(128),
        assetType: z.enum([
          "trailer", "forklift", "pallet_jack", "trolley", "straps_chains",
          "gps_unit", "camera", "tool", "safety_equipment", "other",
        ]).optional(),
        serialNumber: z.string().optional(),
        condition: z.enum(["good", "fair", "poor", "out_of_service"]).optional(),
        assignedTo: z.string().optional(),
        purchaseDate: z.string().optional(),
        purchaseCost: z.number().optional(),
        warrantyExpiry: z.string().optional(),
        nextServiceDue: z.string().optional(),
        cofExpiry: z.string().optional(),
        regoExpiry: z.string().optional(),
        photoUrl: z.string().optional(),
        notes: z.string().optional(),
        assetStatus: z.enum(["active", "maintenance", "decommissioned"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const id = await db.createAsset(input);
      return { success: true, assetId: id };
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number().int(),
        name: z.string().min(1).max(128).optional(),
        assetType: z.enum([
          "trailer", "forklift", "pallet_jack", "trolley", "straps_chains",
          "gps_unit", "camera", "tool", "safety_equipment", "other",
        ]).optional(),
        serialNumber: z.string().nullable().optional(),
        condition: z.enum(["good", "fair", "poor", "out_of_service"]).optional(),
        assignedTo: z.string().nullable().optional(),
        purchaseDate: z.string().nullable().optional(),
        purchaseCost: z.number().nullable().optional(),
        warrantyExpiry: z.string().nullable().optional(),
        nextServiceDue: z.string().nullable().optional(),
        cofExpiry: z.string().nullable().optional(),
        regoExpiry: z.string().nullable().optional(),
        photoUrl: z.string().nullable().optional(),
        notes: z.string().nullable().optional(),
        assetStatus: z.enum(["active", "maintenance", "decommissioned"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateAsset(id, data);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ input }) => {
      await db.deleteAsset(input.id);
      return { success: true };
    }),
});
