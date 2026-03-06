import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { driverRouter } from "./routers/driver";
import { taskRouter } from "./routers/task";
import { sopRouter } from "./routers/sop";
import { incidentRouter } from "./routers/incident";
import { assetRouter } from "./routers/asset";
import { fleetRouter } from "./routers/fleet";
import { maintenanceRouter } from "./routers/maintenance";
import { fuelRouter } from "./routers/fuel";
import { truckCheckRouter } from "./routers/truckCheck";
import { performanceLogRouter } from "./routers/performanceLog";
import { rosterRouter } from "./routers/roster";
import { rolesRouter } from "./routers/roles";
import { progressionRouter } from "./routers/progression";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => {
      // Return mock user — Manus OAuth removed for standalone deployment
      return opts.ctx.user ?? {
        id: 1,
        openId: "local",
        name: "Admin",
        email: "admin@trengrove.co.nz",
        loginMethod: null,
        lastSignedIn: new Date(),
        createdAt: new Date(),
      };
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Driver app features
  driver: driverRouter,

  // Task & Project Manager
  task: taskRouter,

  // SOP / Knowledge Base
  sop: sopRouter,

  // Incident Register
  incident: incidentRouter,

  // Asset Register
  asset: assetRouter,

  // Fleet / WebFleet GPS
  fleet: fleetRouter,

  // Maintenance
  maintenance: maintenanceRouter,

  // Fuel Tracking
  fuel: fuelRouter,

  // Truck Checks
  truckCheck: truckCheckRouter,

  // Performance Log
  performanceLog: performanceLogRouter,

  // Daily Roster
  roster: rosterRouter,

  // Roles & Responsibilities
  roles: rolesRouter,

  // Driver Progression / Gamification
  progression: progressionRouter,
});

export type AppRouter = typeof appRouter;
