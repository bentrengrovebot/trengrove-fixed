import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getRosterByDate,
  createRoster,
  updateRoster,
  getRosterAssignments,
  saveRosterAssignments,
  getTruckDayStatuses,
  setTruckDayStatus,
  getRecentRosters,
  getAllDrivers,
  getAllTrucks,
  getApprovedTimeOffForDate,
  getPendingTimeOffForDate,
} from "../db";

const assignmentSchema = z.object({
  driverId: z.number(),
  driverName: z.string(),
  offsiderId: z.number().nullable().optional(),
  offsiderName: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  truckId: z.number().nullable().optional(),
  truckRego: z.string().nullable().optional(),
  usedTruckRego: z.string().nullable().optional(),
  threeSeaterTruckRego: z.string().nullable().optional(),
  sortOrder: z.number().default(0),
  notes: z.string().nullable().optional(),
});

export const rosterRouter = router({
  /** Get roster data for a specific date (roster + assignments + truck statuses + driver availability) */
  getByDate: protectedProcedure
    .input(z.object({ date: z.string() }))
    .query(async ({ input }) => {
      const { date } = input;

      // Get roster for this date
      const roster = await getRosterByDate(date);

      // Get assignments if roster exists
      const assignments = roster ? await getRosterAssignments(roster.id) : [];

      // Get truck day statuses
      const truckStatuses = await getTruckDayStatuses(date);

      // Get all active drivers
      const allDrivers = await getAllDrivers(true);

      // Get all trucks
      const allTrucks = await getAllTrucks();

      // Get approved time-off for this date
      const approvedTimeOff = await getApprovedTimeOffForDate(date);
      const pendingTimeOff = await getPendingTimeOffForDate(date);

      // Build driver availability map
      const unavailableDriverIds = new Set(approvedTimeOff.map((t) => t.driverId));
      const pendingDriverIds = new Set(pendingTimeOff.map((t) => t.driverId));

      const driversWithAvailability = allDrivers.map((d) => ({
        ...d,
        isUnavailable: unavailableDriverIds.has(d.id),
        hasPendingTimeOff: pendingDriverIds.has(d.id),
        timeOffType: approvedTimeOff.find((t) => t.driverId === d.id)?.leaveType ?? null,
      }));

      // Build truck off-road map
      const offRoadTruckIds = new Set(
        truckStatuses.filter((s) => s.isOffRoad === 1).map((s) => s.truckId)
      );

      const trucksWithStatus = allTrucks.map((t) => ({
        ...t,
        isOffRoad: offRoadTruckIds.has(t.id),
        offRoadReason: truckStatuses.find((s) => s.truckId === t.id)?.reason ?? null,
      }));

      return {
        roster,
        assignments,
        drivers: driversWithAvailability,
        trucks: trucksWithStatus,
      };
    }),

  /** Save or update a roster for a date */
  save: protectedProcedure
    .input(
      z.object({
        date: z.string(),
        notes: z.string().nullable().optional(),
        status: z.enum(["draft", "published"]).optional(),
        assignments: z.array(assignmentSchema),
      })
    )
    .mutation(async ({ input }) => {
      const { date, notes, status, assignments } = input;

      // Get or create roster
      let roster = await getRosterByDate(date);
      let rosterId: number;

      if (roster) {
        rosterId = roster.id;
        await updateRoster(rosterId, {
          notes: notes ?? roster.notes,
          rosterStatus: status ?? roster.rosterStatus,
        });
      } else {
        rosterId = await createRoster({
          rosterDate: date,
          notes: notes ?? null,
          rosterStatus: status ?? "draft",
        });
      }

      // Save assignments
      const assignmentsWithRosterId = assignments.map((a, idx) => ({
        ...a,
        rosterId,
        sortOrder: a.sortOrder ?? idx,
        offsiderId: a.offsiderId ?? null,
        offsiderName: a.offsiderName ?? null,
        department: a.department ?? null,
        truckId: a.truckId ?? null,
        truckRego: a.truckRego ?? null,
        usedTruckRego: a.usedTruckRego ?? null,
        threeSeaterTruckRego: a.threeSeaterTruckRego ?? null,
        notes: a.notes ?? null,
      }));

      await saveRosterAssignments(rosterId, assignmentsWithRosterId);

      return { rosterId, saved: true };
    }),

  /** Copy a previous day's roster to a new date */
  copyFromDate: protectedProcedure
    .input(z.object({ sourceDate: z.string(), targetDate: z.string() }))
    .mutation(async ({ input }) => {
      const { sourceDate, targetDate } = input;

      const sourceRoster = await getRosterByDate(sourceDate);
      if (!sourceRoster) {
        throw new Error(`No roster found for ${sourceDate}`);
      }

      const sourceAssignments = await getRosterAssignments(sourceRoster.id);

      // Create target roster
      let targetRoster = await getRosterByDate(targetDate);
      let targetRosterId: number;

      if (targetRoster) {
        targetRosterId = targetRoster.id;
      } else {
        targetRosterId = await createRoster({
          rosterDate: targetDate,
          notes: `Copied from ${sourceDate}`,
          rosterStatus: "draft",
        });
      }

      // Copy assignments
      const copiedAssignments = sourceAssignments.map((a) => ({
        rosterId: targetRosterId,
        driverId: a.driverId,
        driverName: a.driverName,
        offsiderId: a.offsiderId,
        offsiderName: a.offsiderName,
        department: a.department,
        truckId: a.truckId,
        truckRego: a.truckRego,
        usedTruckRego: a.usedTruckRego,
        threeSeaterTruckRego: a.threeSeaterTruckRego,
        sortOrder: a.sortOrder,
        notes: a.notes,
      }));

      await saveRosterAssignments(targetRosterId, copiedAssignments);

      return { rosterId: targetRosterId, assignmentsCopied: copiedAssignments.length };
    }),

  /** Toggle truck off-road status for a date */
  setTruckStatus: protectedProcedure
    .input(
      z.object({
        date: z.string(),
        truckId: z.number(),
        truckRego: z.string(),
        isOffRoad: z.boolean(),
        reason: z.string().nullable().optional(),
      })
    )
    .mutation(async ({ input }) => {
      await setTruckDayStatus({
        statusDate: input.date,
        truckId: input.truckId,
        truckRego: input.truckRego,
        isOffRoad: input.isOffRoad ? 1 : 0,
        reason: input.reason ?? null,
      });
      return { success: true };
    }),

  /** Get recent rosters for history */
  recent: protectedProcedure
    .input(z.object({ limit: z.number().default(14) }).optional())
    .query(async ({ input }) => {
      return getRecentRosters(input?.limit ?? 14);
    }),

  /** Get unique departments from past rosters for autocomplete */
  departments: protectedProcedure.query(async () => {
    const recentRosters = await getRecentRosters(30);
    const allAssignments: { department: string | null }[] = [];
    for (const r of recentRosters) {
      const assignments = await getRosterAssignments(r.id);
      allAssignments.push(...assignments);
    }
    const departments = Array.from(
      new Set(
        allAssignments
          .map((a) => a.department)
          .filter((d): d is string => !!d && d.trim() !== "")
      )
    ).sort();
    return departments;
  }),
});
