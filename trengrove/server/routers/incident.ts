/**
 * Incident Register Router
 * CRUD for safety incidents, near misses, vehicle damage, etc.
 */
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const incidentRouter = router({
  list: protectedProcedure.query(async () => {
    return db.getAllIncidents();
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ input }) => {
      return db.getIncidentById(input.id);
    }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1).max(256),
        description: z.string().optional(),
        incidentType: z.enum([
          "vehicle_damage", "near_miss", "injury", "property_damage",
          "load_damage", "traffic_incident", "mechanical_failure", "other",
        ]).optional(),
        severity: z.enum(["low", "medium", "high", "critical"]).optional(),
        incidentStatus: z.enum(["open", "investigating", "resolved", "closed"]).optional(),
        incidentDate: z.string().min(1),
        incidentTime: z.string().optional(),
        location: z.string().optional(),
        driverId: z.number().int().optional(),
        driverName: z.string().optional(),
        vehicleId: z.number().int().optional(),
        vehicleRego: z.string().optional(),
        correctiveAction: z.string().optional(),
        rootCause: z.string().optional(),
        attachments: z.array(z.string()).optional(),
        reportedBy: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const id = await db.createIncident(input);
      return { success: true, incidentId: id };
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number().int(),
        title: z.string().min(1).max(256).optional(),
        description: z.string().optional(),
        incidentType: z.enum([
          "vehicle_damage", "near_miss", "injury", "property_damage",
          "load_damage", "traffic_incident", "mechanical_failure", "other",
        ]).optional(),
        severity: z.enum(["low", "medium", "high", "critical"]).optional(),
        incidentStatus: z.enum(["open", "investigating", "resolved", "closed"]).optional(),
        incidentDate: z.string().optional(),
        incidentTime: z.string().optional(),
        location: z.string().optional(),
        driverId: z.number().int().nullable().optional(),
        driverName: z.string().nullable().optional(),
        vehicleId: z.number().int().nullable().optional(),
        vehicleRego: z.string().nullable().optional(),
        correctiveAction: z.string().nullable().optional(),
        rootCause: z.string().nullable().optional(),
        attachments: z.array(z.string()).nullable().optional(),
        reportedBy: z.string().nullable().optional(),
        resolvedDate: z.string().nullable().optional(),
        resolutionNotes: z.string().nullable().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateIncident(id, data);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ input }) => {
      await db.deleteIncident(input.id);
      return { success: true };
    }),
});
