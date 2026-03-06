/**
 * Task & Project Manager Router
 * CRUD for projects and tasks, reorder, stats, fleet alert generation, and recurring tasks.
 */
import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";

export const taskRouter = router({
  /* ── Projects ── */
  projects: router({
    list: protectedProcedure.query(async () => {
      return db.getAllProjects();
    }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1).max(128),
          description: z.string().optional(),
          color: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const id = await db.createProject(input);
        return { success: true, projectId: id };
      }),

    update: protectedProcedure
      .input(
        z.object({
          id: z.number().int(),
          name: z.string().min(1).max(128).optional(),
          description: z.string().optional(),
          color: z.string().optional(),
          status: z.enum(["active", "archived"]).optional(),
          sortOrder: z.number().int().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateProject(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number().int() }))
      .mutation(async ({ input }) => {
        await db.deleteProject(input.id);
        return { success: true };
      }),
  }),

  /* ── Tasks ── */
  list: protectedProcedure
    .input(
      z
        .object({
          status: z.string().optional(),
          priority: z.string().optional(),
          projectId: z.number().int().optional(),
          assignee: z.string().optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      return db.getAllTasks(input ?? undefined);
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ input }) => {
      return db.getTaskById(input.id);
    }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1).max(256),
        description: z.string().optional(),
        projectId: z.number().int().optional(),
        assignee: z.string().optional(),
        taskStatus: z.enum(["todo", "in_progress", "done"]).optional(),
        taskPriority: z.enum(["urgent", "high", "normal", "low"]).optional(),
        dueDate: z.string().optional(),
        linkedTruckId: z.number().int().optional(),
        linkedDriverId: z.number().int().optional(),
        linkedEmailThreadId: z.number().int().optional(),
        taskSource: z.enum(["manual", "fleet_alert", "system"]).optional(),
        sourceRefId: z.string().optional(),
        recurrence: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const taskId = await db.createTask(input);
      return { success: true, taskId };
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number().int(),
        title: z.string().min(1).max(256).optional(),
        description: z.string().optional(),
        projectId: z.number().int().nullable().optional(),
        assignee: z.string().nullable().optional(),
        taskStatus: z.enum(["todo", "in_progress", "done"]).optional(),
        taskPriority: z.enum(["urgent", "high", "normal", "low"]).optional(),
        dueDate: z.string().nullable().optional(),
        linkedTruckId: z.number().int().nullable().optional(),
        linkedDriverId: z.number().int().nullable().optional(),
        linkedEmailThreadId: z.number().int().nullable().optional(),
        recurrence: z.string().nullable().optional(),
        completedAt: z.number().nullable().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      // If marking as done, set completedAt
      const updateData: Record<string, unknown> = { ...data };
      if (data.taskStatus === "done" && !data.completedAt) {
        updateData.completedAt = Date.now();
      } else if (data.taskStatus && data.taskStatus !== "done") {
        updateData.completedAt = null;
      }
      await db.updateTask(id, updateData);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ input }) => {
      await db.deleteTask(input.id);
      return { success: true };
    }),

  reorder: protectedProcedure
    .input(
      z.object({
        updates: z.array(
          z.object({ id: z.number().int(), sortOrder: z.number().int() })
        ),
      })
    )
    .mutation(async ({ input }) => {
      await db.reorderTasks(input.updates);
      return { success: true };
    }),

  stats: protectedProcedure.query(async () => {
    return db.getTaskStats();
  }),

  /* ── Assignee options (drivers + admin) ── */
  assigneeOptions: protectedProcedure.query(async () => {
    const drivers = await db.getAllDrivers(true);
    return [
      { value: "admin", label: "Admin (Ben)" },
      ...drivers.map((d) => ({ value: `driver-${d.id}`, label: d.name })),
    ];
  }),

  /* ── Fleet alert task generation ── */
  generateFleetAlertTasks: protectedProcedure.mutation(async () => {
    const trucks = await db.getAllTrucks();
    const existingTasks = await db.getAllTasks();
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const thirtyDaysStr = thirtyDaysFromNow.toISOString().slice(0, 10);
    const todayStr = now.toISOString().slice(0, 10);

    let tasksCreated = 0;
    const alerts: string[] = [];

    for (const truck of trucks) {
      // COF expiry
      if (truck.cofDueDate) {
        const cofDate = truck.cofDueDate;
        if (cofDate <= thirtyDaysStr && cofDate >= todayStr) {
          const refId = `cof-${truck.id}-${cofDate}`;
          const exists = existingTasks.some(
            (t) => t.taskSource === "fleet_alert" && t.sourceRefId === refId
          );
          if (!exists) {
            await db.createTask({
              title: `COF due for ${truck.registration || `Truck #${truck.id}`}`,
              description: `Certificate of Fitness expires on ${cofDate}. Book inspection.`,
              taskPriority: "high",
              taskSource: "fleet_alert",
              sourceRefId: refId,
              dueDate: cofDate,
              linkedTruckId: truck.id,
            });
            tasksCreated++;
            alerts.push(`COF: ${truck.registration || truck.id} due ${cofDate}`);
          }
        }
      }

      // Rego expiry
      if (truck.regoDueDate) {
        const regoDate = truck.regoDueDate;
        if (regoDate <= thirtyDaysStr && regoDate >= todayStr) {
          const refId = `rego-${truck.id}-${regoDate}`;
          const exists = existingTasks.some(
            (t) => t.taskSource === "fleet_alert" && t.sourceRefId === refId
          );
          if (!exists) {
            await db.createTask({
              title: `Registration due for ${truck.registration || `Truck #${truck.id}`}`,
              description: `Vehicle registration expires on ${regoDate}. Renew registration.`,
              taskPriority: "high",
              taskSource: "fleet_alert",
              sourceRefId: refId,
              dueDate: regoDate,
              linkedTruckId: truck.id,
            });
            tasksCreated++;
            alerts.push(`Rego: ${truck.registration || truck.id} due ${regoDate}`);
          }
        }
      }

      // RUC expiry
      if (truck.rucDueDate) {
        const rucDate = truck.rucDueDate;
        if (rucDate <= thirtyDaysStr && rucDate >= todayStr) {
          const refId = `ruc-${truck.id}-${rucDate}`;
          const exists = existingTasks.some(
            (t) => t.taskSource === "fleet_alert" && t.sourceRefId === refId
          );
          if (!exists) {
            await db.createTask({
              title: `RUC due for ${truck.registration || `Truck #${truck.id}`}`,
              description: `Road User Charges expire on ${rucDate}. Purchase new RUC.`,
              taskPriority: "normal",
              taskSource: "fleet_alert",
              sourceRefId: refId,
              dueDate: rucDate,
              linkedTruckId: truck.id,
            });
            tasksCreated++;
            alerts.push(`RUC: ${truck.registration || truck.id} due ${rucDate}`);
          }
        }
      }
    }

    return { success: true, tasksCreated, alerts };
  }),

  /* ── Recurring task processing ── */
  processRecurring: protectedProcedure.mutation(async () => {
    // Find completed tasks that have a recurrence pattern
    const allTasks = await db.getAllTasks();
    const recurringDone = allTasks.filter(
      (t) => t.taskStatus === "done" && t.recurrence && t.recurrence !== "none"
    );

    let created = 0;
    for (const task of recurringDone) {
      // Check if a follow-up task already exists
      const refId = `recurring-${task.id}-${task.completedAt || Date.now()}`;
      const alreadyCreated = allTasks.some(
        (t) => t.taskSource === "system" && t.sourceRefId === refId
      );
      if (alreadyCreated) continue;

      // Calculate next due date based on recurrence
      const completedDate = task.completedAt
        ? new Date(Number(task.completedAt))
        : new Date();
      let nextDue: Date;

      switch (task.recurrence) {
        case "daily":
          nextDue = new Date(completedDate.getTime() + 1 * 24 * 60 * 60 * 1000);
          break;
        case "weekly":
          nextDue = new Date(completedDate.getTime() + 7 * 24 * 60 * 60 * 1000);
          break;
        case "fortnightly":
          nextDue = new Date(completedDate.getTime() + 14 * 24 * 60 * 60 * 1000);
          break;
        case "monthly":
          nextDue = new Date(completedDate);
          nextDue.setMonth(nextDue.getMonth() + 1);
          break;
        case "quarterly":
          nextDue = new Date(completedDate);
          nextDue.setMonth(nextDue.getMonth() + 3);
          break;
        default:
          continue;
      }

      await db.createTask({
        title: task.title,
        description: task.description ?? undefined,
        projectId: task.projectId ?? undefined,
        assignee: task.assignee ?? undefined,
        taskPriority: task.taskPriority ?? "normal",
        dueDate: nextDue.toISOString().slice(0, 10),
        linkedTruckId: task.linkedTruckId ?? undefined,
        linkedDriverId: task.linkedDriverId ?? undefined,
        recurrence: task.recurrence ?? undefined,
        taskSource: "system",
        sourceRefId: refId,
      });
      created++;
    }

    return { success: true, tasksCreated: created };
  }),
});
