/**
 * Driver App tRPC Router
 * Handles driver PIN auth, clock in/out, shifts, time-off requests, and geofencing.
 * Uses publicProcedure for driver-facing endpoints (PIN auth, not OAuth).
 * Uses adminProcedure for management endpoints.
 */
import { z } from "zod";
import { publicProcedure, adminProcedure, router } from "../_core/trpc";
import {
  getAllDrivers,
  getDriverById,
  getDriverByPin,
  getDriverByConnecteamId,
  createDriver,
  updateDriver,
  getActiveShift,
  clockIn,
  clockOut,
  getShiftHistory,
  getAllShifts,
  createTimeOffRequest,
  getDriverTimeOffRequests,
  getPendingTimeOffRequests,
  getAllTimeOffRequests,
  reviewTimeOffRequest,
  getAllGeofenceZones,
  getGeofenceZoneById,
  createGeofenceZone,
  updateGeofenceZone,
  deleteGeofenceZone,
  checkPointInGeofence,
  getDistanceToNearestZone,
  getShiftsForPayroll,
  getApprovedTimeOffForPeriod,
  getUpcomingCelebrations,
} from "../db";
import { notifyOwner } from "../_core/notification";
import type { Celebration } from "../db";
import {
  getAllConnecteamUsers,
  isConnecteamConfigured,
  validateConnecteamApiKey,
  mapConnecteamUserToDriver,
} from "../connecteam";

export const driverRouter = router({
  // ---- Driver PIN Auth ----
  loginWithPin: publicProcedure
    .input(z.object({ pin: z.string().length(4) }))
    .mutation(async ({ input }) => {
      const driver = await getDriverByPin(input.pin);
      if (!driver) {
        return { success: false as const, error: "Invalid PIN" };
      }
      return {
        success: true as const,
        driver: {
          id: driver.id,
          name: driver.name,
          defaultVehicle: driver.defaultVehicle,
          employmentType: driver.employmentType,
        },
      };
    }),

  // ---- Forgot PIN ----
  forgotPin: publicProcedure
    .input(z.object({ driverName: z.string().min(1) }))
    .mutation(async ({ input }) => {
      // Find the driver by name (case-insensitive partial match)
      const allDrivers = await getAllDrivers(true);
      const match = allDrivers.find(
        (d) => d.name.toLowerCase().includes(input.driverName.toLowerCase())
      );
      // Always return success to avoid leaking driver names
      await notifyOwner({
        title: "PIN Reset Request",
        content: match
          ? `Driver "${match.name}" has requested a PIN reset via the driver app. Go to Driver Management to update their PIN.`
          : `Someone entered "${input.driverName}" for a PIN reset, but no matching driver was found.`,
      });
      return { success: true, message: "Your manager has been notified. They will reset your PIN shortly." };
    }),

  // ---- Driver Profile ----
  getProfile: publicProcedure
    .input(z.object({ driverId: z.number() }))
    .query(async ({ input }) => {
      const driver = await getDriverById(input.driverId);
      if (!driver) return null;
      return {
        id: driver.id,
        name: driver.name,
        phone: driver.phone,
        email: driver.email,
        defaultVehicle: driver.defaultVehicle,
        employmentType: driver.employmentType,
        // hourlyRate intentionally excluded from public endpoint — sensitive pay data
      };
    }),

  // ---- Geofence: Get active zones (for driver app to check) ----
  getGeofenceZones: publicProcedure.query(async () => {
    return getAllGeofenceZones(true);
  }),

  // ---- Clock In/Out (with geofence enforcement) ----
  getActiveShift: publicProcedure
    .input(z.object({ driverId: z.number() }))
    .query(async ({ input }) => {
      const shift = await getActiveShift(input.driverId);
      return shift || null;
    }),

  clockIn: publicProcedure
    .input(z.object({
      driverId: z.number(),
      vehicle: z.string().optional(),
      lat: z.number().optional(),
      lng: z.number().optional(),
      gpsAccuracy: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      // Check if already clocked in
      const existing = await getActiveShift(input.driverId);
      if (existing) {
        return { success: false as const, error: "Already clocked in" };
      }

      // Check geofence if GPS provided
      const zones = await getAllGeofenceZones(true);
      let gps: { lat: number; lng: number; zoneId?: number } | undefined;

      if (zones.length > 0) {
        // Geofencing is enabled — GPS is required
        if (input.lat == null || input.lng == null) {
          return {
            success: false as const,
            error: "Location access is required to clock in. Please enable GPS on your device.",
          };
        }
        const matchedZone = await checkPointInGeofence(input.lat, input.lng, input.gpsAccuracy);
        if (!matchedZone) {
          // Get distance to nearest zone for helpful error message
          const nearest = await getDistanceToNearestZone(input.lat, input.lng);
          const distMsg = nearest
            ? ` You are approximately ${nearest.distance}m from "${nearest.zone.name}" (zone radius: ${nearest.zone.radiusMetres}m).`
            : '';
          return {
            success: false as const,
            error: `You must be at an approved location to clock in.${distMsg} Move closer to a designated zone and try again.`,
          };
        }
        gps = { lat: input.lat, lng: input.lng, zoneId: matchedZone.zone.id };
      } else if (input.lat != null && input.lng != null) {
        // No geofence zones configured — just log the GPS
        gps = { lat: input.lat, lng: input.lng };
      }

      const result = await clockIn(input.driverId, input.vehicle, gps);

      // Fire-and-forget notification to owner
      const driver = await getDriverById(input.driverId);
      notifyOwner({
        title: `${driver?.name || 'Driver'} clocked in`,
        content: `${driver?.name || 'Driver'} clocked in at ${new Date(result.clockIn).toLocaleString('en-NZ', { timeZone: 'Pacific/Auckland' })}${input.vehicle ? ` — Vehicle: ${input.vehicle}` : ''}`,
      }).catch(() => {}); // don't block on notification failure

      return { success: true as const, shiftId: result.id, clockIn: result.clockIn };
    }),

  clockOut: publicProcedure
    .input(z.object({
      shiftId: z.number(),
      breakMinutes: z.number().min(0).default(0),
      notes: z.string().optional(),
      lat: z.number().optional(),
      lng: z.number().optional(),
      gpsAccuracy: z.number().optional(),
    }))
    .mutation(async ({ input }) => {
      // Check geofence if GPS provided
      const zones = await getAllGeofenceZones(true);
      let gps: { lat: number; lng: number; zoneId?: number } | undefined;

      if (zones.length > 0) {
        // Geofencing is enabled — GPS is required
        if (input.lat == null || input.lng == null) {
          return {
            success: false as const,
            error: "Location access is required to clock out. Please enable GPS on your device.",
          };
        }
        const matchedZone = await checkPointInGeofence(input.lat, input.lng, input.gpsAccuracy);
        if (!matchedZone) {
          const nearest = await getDistanceToNearestZone(input.lat, input.lng);
          const distMsg = nearest
            ? ` You are approximately ${nearest.distance}m from "${nearest.zone.name}" (zone radius: ${nearest.zone.radiusMetres}m).`
            : '';
          return {
            success: false as const,
            error: `You must be at an approved location to clock out.${distMsg} Move closer to a designated zone and try again.`,
          };
        }
        gps = { lat: input.lat, lng: input.lng, zoneId: matchedZone.zone.id };
      } else if (input.lat != null && input.lng != null) {
        gps = { lat: input.lat, lng: input.lng };
      }

      const result = await clockOut(input.shiftId, input.breakMinutes, input.notes, gps);

      // Fire-and-forget notification to owner
      notifyOwner({
        title: `Driver clocked out`,
        content: `Shift completed — ${result.totalHours?.toFixed(1) || '?'}h worked${input.breakMinutes ? ` (${input.breakMinutes}min break)` : ''}`,
      }).catch(() => {});

      return { success: true as const, ...result };
    }),

  // ---- Shift History ----
  getShiftHistory: publicProcedure
    .input(z.object({
      driverId: z.number(),
      limit: z.number().min(1).max(200).default(50),
    }))
    .query(async ({ input }) => {
      return getShiftHistory(input.driverId, input.limit);
    }),

  // ---- Time-Off Requests ----
  submitTimeOff: publicProcedure
    .input(z.object({
      driverId: z.number(),
      leaveType: z.enum(["annual", "sick", "personal", "unpaid", "other"]),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      reason: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const id = await createTimeOffRequest({
        driverId: input.driverId,
        leaveType: input.leaveType,
        startDate: input.startDate,
        endDate: input.endDate,
        reason: input.reason,
      });

      // Notify owner of new time-off request
      const driver = await getDriverById(input.driverId);
      notifyOwner({
        title: `Time-off request from ${driver?.name || 'Driver'}`,
        content: `${driver?.name || 'Driver'} requested ${input.leaveType} leave from ${input.startDate} to ${input.endDate}${input.reason ? ` — Reason: ${input.reason}` : ''}. Review in Driver Management.`,
      }).catch(() => {});

      return { success: true, requestId: id };
    }),

  getMyTimeOffRequests: publicProcedure
    .input(z.object({ driverId: z.number() }))
    .query(async ({ input }) => {
      return getDriverTimeOffRequests(input.driverId);
    }),

  // ---- Admin: Driver Management ----
  admin: router({
    listDrivers: adminProcedure.query(async () => {
      return getAllDrivers(false);
    }),

    createDriver: adminProcedure
      .input(z.object({
        name: z.string().min(1),
        pin: z.string().length(4),
        phone: z.string().optional(),
        email: z.string().email().optional(),
        hiTrakName: z.string().optional(),
        defaultVehicle: z.string().optional(),
        employmentType: z.enum(["full-time", "part-time", "casual"]).default("full-time"),
        hourlyRate: z.number().min(0).optional(),
        ipayrollId: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        // Check PIN uniqueness
        const existing = await getDriverByPin(input.pin);
        if (existing) {
          return { success: false as const, error: "PIN already in use" };
        }
        const id = await createDriver({
          name: input.name,
          pin: input.pin,
          phone: input.phone,
          email: input.email,
          hiTrakName: input.hiTrakName || input.name,
          defaultVehicle: input.defaultVehicle,
          employmentType: input.employmentType,
          hourlyRate: input.hourlyRate,
          ipayrollId: input.ipayrollId,
        });
        return { success: true as const, driverId: id };
      }),

    updateDriver: adminProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        pin: z.string().length(4).optional(),
        phone: z.string().optional(),
        email: z.string().email().optional(),
        hiTrakName: z.string().optional(),
        defaultVehicle: z.string().optional(),
        employmentType: z.enum(["full-time", "part-time", "casual"]).optional(),
        hourlyRate: z.number().min(0).optional(),
        ipayrollId: z.string().optional(),
        isActive: z.number().min(0).max(1).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updateDriver(id, data);
        return { success: true };
      }),

    // Shift management
    getAllShifts: adminProcedure
      .input(z.object({
        startMs: z.number(),
        endMs: z.number(),
      }))
      .query(async ({ input }) => {
        return getAllShifts(input.startMs, input.endMs);
      }),

    // Time-off management
    getPendingRequests: adminProcedure.query(async () => {
      return getPendingTimeOffRequests();
    }),

    getAllRequests: adminProcedure.query(async () => {
      return getAllTimeOffRequests();
    }),

    reviewRequest: adminProcedure
      .input(z.object({
        requestId: z.number(),
        status: z.enum(["approved", "declined"]),
        adminNotes: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        await reviewTimeOffRequest(
          input.requestId,
          input.status,
          ctx.user.id,
          input.adminNotes
        );

        // Notify owner of the decision (useful for audit trail)
        notifyOwner({
          title: `Time-off request ${input.status}`,
          content: `Request #${input.requestId} has been ${input.status}${input.adminNotes ? ` — Notes: ${input.adminNotes}` : ''}.`,
        }).catch(() => {});

        return { success: true };
      }),

    // ---- Admin: Geofence Management ----
    getGeofenceZones: adminProcedure.query(async () => {
      return getAllGeofenceZones(false);
    }),

    createGeofenceZone: adminProcedure
      .input(z.object({
        name: z.string().min(1),
        lat: z.number(),
        lng: z.number(),
        radiusMetres: z.number().min(10).max(2000).default(200),
      }))
      .mutation(async ({ input }) => {
        const id = await createGeofenceZone({
          name: input.name,
          lat: input.lat,
          lng: input.lng,
          radiusMetres: input.radiusMetres,
        });
        return { success: true, zoneId: id };
      }),

    updateGeofenceZone: adminProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        lat: z.number().optional(),
        lng: z.number().optional(),
        radiusMetres: z.number().min(10).max(2000).optional(),
        isActive: z.number().min(0).max(1).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updateGeofenceZone(id, data);
        return { success: true };
      }),

    deleteGeofenceZone: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteGeofenceZone(input.id);
        return { success: true };
      }),

    // ---- Admin: Payroll Export ----
    getPayrollData: adminProcedure
      .input(z.object({
        startMs: z.number(),
        endMs: z.number(),
        startDate: z.string(), // YYYY-MM-DD for time-off overlap
        endDate: z.string(),
      }))
      .query(async ({ input }) => {
        const [shiftData, timeOffData, allDrivers] = await Promise.all([
          getShiftsForPayroll(input.startMs, input.endMs),
          getApprovedTimeOffForPeriod(input.startDate, input.endDate),
          getAllDrivers(true), // only active
        ]);
        return { shifts: shiftData, timeOff: timeOffData, drivers: allDrivers };
      }),

    // ---- Admin: Availability Calendar ----
    getAvailability: adminProcedure
      .input(z.object({
        startDate: z.string(),
        endDate: z.string(),
        startMs: z.number(),
        endMs: z.number(),
      }))
      .query(async ({ input }) => {
        const [allDrivers, shiftData, timeOffData] = await Promise.all([
          getAllDrivers(true),
          getAllShifts(input.startMs, input.endMs),
          getApprovedTimeOffForPeriod(input.startDate, input.endDate),
        ]);
        return { drivers: allDrivers, shifts: shiftData, timeOff: timeOffData };
      }),

    // ---- Admin: Connecteam Integration ----
    connecteamStatus: adminProcedure.query(async () => {
      return {
        configured: isConnecteamConfigured(),
      };
    }),

    connecteamValidate: adminProcedure.mutation(async () => {
      if (!isConnecteamConfigured()) {
        return { valid: false, message: "Connecteam API key not configured" };
      }
      return validateConnecteamApiKey();
    }),

    connecteamPreview: adminProcedure.query(async () => {
      if (!isConnecteamConfigured()) {
        return { users: [], error: "Connecteam API key not configured" };
      }
      try {
        const ctUsers = await getAllConnecteamUsers();
        const existingDrivers = await getAllDrivers(false);
        const mapped = ctUsers.map((u) => {
          const driverData = mapConnecteamUserToDriver(u);
          const existingByCtId = existingDrivers.find(
            (d) => d.connecteamUserId === u.userId
          );
          const existingByName = !existingByCtId
            ? existingDrivers.find(
                (d) => d.name.toLowerCase() === driverData.name.toLowerCase()
              )
            : undefined;
          return {
            ...driverData,
            existingDriverId: existingByCtId?.id || existingByName?.id || null,
            matchType: existingByCtId
              ? ("connecteam_id" as const)
              : existingByName
              ? ("name" as const)
              : ("new" as const),
          };
        });
        return { users: mapped, error: null };
      } catch (err: any) {
        return { users: [], error: err.message };
      }
    }),

    connecteamSync: adminProcedure
      .input(z.object({
        /** Connecteam user IDs to import/update. Only selected users will be synced. */
        selectedUserIds: z.array(z.number()).min(1, "Select at least one user to sync"),
      }))
      .mutation(async ({ input }) => {
      if (!isConnecteamConfigured()) {
        return { success: false, error: "Connecteam API key not configured", created: 0, updated: 0, skipped: 0 };
      }
      try {
        const ctUsers = await getAllConnecteamUsers();
        const existingDrivers = await getAllDrivers(false);
        const selectedSet = new Set(input.selectedUserIds);

        let created = 0;
        let updated = 0;
        let skipped = 0;

        for (const ctUser of ctUsers) {
          // Only sync users that were explicitly selected
          if (!selectedSet.has(ctUser.userId)) {
            skipped++;
            continue;
          }

          // Skip archived users
          if (ctUser.isArchived) {
            skipped++;
            continue;
          }

          const driverData = mapConnecteamUserToDriver(ctUser);

          // Try to find existing driver by Connecteam ID first, then by name
          const existingByCtId = existingDrivers.find(
            (d) => d.connecteamUserId === ctUser.userId
          );
          const existingByName = !existingByCtId
            ? existingDrivers.find(
                (d) => d.name.toLowerCase() === driverData.name.toLowerCase()
              )
            : undefined;

          if (existingByCtId) {
            // Update existing driver matched by Connecteam ID
            await updateDriver(existingByCtId.id, {
              name: driverData.name,
              phone: driverData.phone || existingByCtId.phone,
              email: driverData.email || existingByCtId.email,
            });
            updated++;
          } else if (existingByName) {
            // Link existing driver by name match and update
            await updateDriver(existingByName.id, {
              connecteamUserId: ctUser.userId,
              phone: driverData.phone || existingByName.phone,
              email: driverData.email || existingByName.email,
            });
            updated++;
          } else {
            // Create new driver — generate a unique random 4-digit PIN
            let finalPin = String(Math.floor(1000 + Math.random() * 9000));
            // Loop until we find a PIN not already in use
            let attempts = 0;
            while (await getDriverByPin(finalPin) && attempts < 50) {
              finalPin = String(Math.floor(1000 + Math.random() * 9000));
              attempts++;
            }
            if (attempts >= 50) {
              skipped++;
              continue;
            }
            await createDriver({
              name: driverData.name,
              pin: finalPin,
              phone: driverData.phone,
              email: driverData.email,
              connecteamUserId: ctUser.userId,
              hiTrakName: driverData.name,
            });
            created++;
          }
        }

        return { success: true, error: null, created, updated, skipped };
      } catch (err: any) {
        return { success: false, error: err.message, created: 0, updated: 0, skipped: 0 };
      }
    }),
  }),

  // ---- Celebrations ----
  getCelebrations: publicProcedure
    .input(z.object({ days: z.number().min(1).max(90).default(14) }))
    .query(async ({ input }): Promise<Celebration[]> => {
      return getUpcomingCelebrations(input.days);
    }),

  // ---- Notifications on clock in/out ----
  // These are called from the clockIn/clockOut mutations above via side-effects
});
