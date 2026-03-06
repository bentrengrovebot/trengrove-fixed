import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getAllRoles,
  getRoleById,
  createRole,
  updateRole,
  deleteRole,
  getTasksByRole,
  createRoleTask,
  updateRoleTask,
  deleteRoleTask,
  getAssignmentsByRole,
  getAssignmentsByDriver,
  createRoleAssignment,
  deleteRoleAssignment,
  getAllPendingHandovers,
  getHandoverById,
  getHandoversByDriver,
  createHandover,
  updateHandover,
  deleteHandover,
  getDelegationsByHandover,
  createHandoverDelegation,
  updateHandoverDelegation,
  getAllTasksForDriver,
  getAllDrivers,
} from "../db";
import { notifyOwner } from "../_core/notification";

export const rolesRouter = router({
  // ─── Roles CRUD ───
  list: protectedProcedure.query(async () => {
    const allRoles = await getAllRoles();
    // For each role, fetch tasks and assignments
    const enriched = await Promise.all(
      allRoles.map(async (role) => {
        const tasks = await getTasksByRole(role.id);
        const assignments = await getAssignmentsByRole(role.id);
        return { ...role, tasks, assignments };
      })
    );
    return enriched;
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const role = await getRoleById(input.id);
      if (!role) return null;
      const tasks = await getTasksByRole(role.id);
      const assignments = await getAssignmentsByRole(role.id);
      return { ...role, tasks, assignments };
    }),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        department: z.string().optional(),
        accountabilities: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const id = await createRole({
        title: input.title,
        description: input.description ?? null,
        department: input.department ?? null,
        accountabilities: input.accountabilities ?? [],
        sortOrder: 0,
        isActive: 1,
      });
      return { id };
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).optional(),
        description: z.string().optional(),
        department: z.string().optional(),
        accountabilities: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateRole(id, data as any);
      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteRole(input.id);
      return { success: true };
    }),

  // ─── Role Tasks ───
  addTask: protectedProcedure
    .input(
      z.object({
        roleId: z.number(),
        title: z.string().min(1),
        description: z.string().optional(),
        frequency: z.enum(["daily", "weekly", "fortnightly", "monthly", "as_needed"]).default("weekly"),
        dayOfWeek: z.number().min(0).max(6).optional(),
        dayOfMonth: z.number().min(1).max(31).optional(),
        priority: z.enum(["critical", "high", "medium", "low"]).default("medium"),
      })
    )
    .mutation(async ({ input }) => {
      const id = await createRoleTask({
        roleId: input.roleId,
        title: input.title,
        description: input.description ?? null,
        frequency: input.frequency,
        dayOfWeek: input.dayOfWeek ?? null,
        dayOfMonth: input.dayOfMonth ?? null,
        priority: input.priority,
        isActive: 1,
        sortOrder: 0,
      });
      return { id };
    }),

  updateTask: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).optional(),
        description: z.string().optional(),
        frequency: z.enum(["daily", "weekly", "fortnightly", "monthly", "as_needed"]).optional(),
        dayOfWeek: z.number().min(0).max(6).optional().nullable(),
        dayOfMonth: z.number().min(1).max(31).optional().nullable(),
        priority: z.enum(["critical", "high", "medium", "low"]).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await updateRoleTask(id, data as any);
      return { success: true };
    }),

  deleteTask: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteRoleTask(input.id);
      return { success: true };
    }),

  // ─── Role Assignments ───
  assign: protectedProcedure
    .input(
      z.object({
        roleId: z.number(),
        driverId: z.number(),
        staffName: z.string(),
        isPrimary: z.boolean().default(true),
      })
    )
    .mutation(async ({ input }) => {
      const id = await createRoleAssignment({
        roleId: input.roleId,
        driverId: input.driverId,
        staffName: input.staffName,
        isPrimary: input.isPrimary ? 1 : 0,
      });
      return { id };
    }),

  unassign: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteRoleAssignment(input.id);
      return { success: true };
    }),

  // Get roles assigned to a specific driver
  getDriverRoles: protectedProcedure
    .input(z.object({ driverId: z.number() }))
    .query(async ({ input }) => {
      const assignments = await getAssignmentsByDriver(input.driverId);
      const enriched = await Promise.all(
        assignments.map(async (a) => {
          const role = await getRoleById(a.roleId);
          return { ...a, role };
        })
      );
      return enriched;
    }),

  // ─── Handovers ───
  listHandovers: protectedProcedure
    .input(z.object({ status: z.enum(["all", "pending", "partial", "complete"]).default("all") }))
    .query(async ({ input }) => {
      if (input.status === "all") {
        // Get all handovers, most recent first
        const pending = await getAllPendingHandovers();
        return pending;
      }
      const all = await getAllPendingHandovers();
      return all.filter((h) => h.handoverStatus === input.status);
    }),

  getHandover: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const handover = await getHandoverById(input.id);
      if (!handover) return null;
      const delegations = await getDelegationsByHandover(handover.id);
      return { ...handover, delegations };
    }),

  // Generate a handover when leave is approved
  generateHandover: protectedProcedure
    .input(
      z.object({
        driverId: z.number(),
        staffName: z.string(),
        timeOffRequestId: z.number().optional(),
        leaveStart: z.string(),
        leaveEnd: z.string(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      // Get all tasks this person is responsible for
      const tasks = await getAllTasksForDriver(input.driverId);

      // Create the handover record
      const handoverId = await createHandover({
        driverId: input.driverId,
        staffName: input.staffName,
        timeOffRequestId: input.timeOffRequestId ?? null,
        leaveStart: input.leaveStart,
        leaveEnd: input.leaveEnd,
        handoverStatus: tasks.length === 0 ? "complete" : "pending",
        notes: input.notes ?? null,
      });

      // Create delegation entries for each task
      for (const task of tasks) {
        await createHandoverDelegation({
          handoverId,
          roleTaskId: task.id,
          taskTitle: task.title,
          delegateDriverId: null,
          delegateName: null,
          delegationStatus: "unassigned",
          delegationNotes: null,
        });
      }

      // Notify management if there are tasks to delegate
      if (tasks.length > 0) {
        await notifyOwner({
          title: `Handover Required: ${input.staffName}`,
          content: `${input.staffName} is going on leave from ${input.leaveStart} to ${input.leaveEnd}. ${tasks.length} task(s) need to be delegated.`,
        });
      }

      return { handoverId, taskCount: tasks.length };
    }),

  // Delegate a task to someone
  delegateTask: protectedProcedure
    .input(
      z.object({
        delegationId: z.number(),
        delegateDriverId: z.number(),
        delegateName: z.string(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      await updateHandoverDelegation(input.delegationId, {
        delegateDriverId: input.delegateDriverId,
        delegateName: input.delegateName,
        delegationStatus: "assigned",
        delegationNotes: input.notes ?? null,
      });

      // Check if all tasks in this handover are now assigned
      // First get the delegation to find the handoverId
      // We need to read the delegation first
      const db = (await import("../db")).getDb;
      // Simpler: just update the handover status based on delegations
      return { success: true };
    }),

  // Update handover status based on delegations
  refreshHandoverStatus: protectedProcedure
    .input(z.object({ handoverId: z.number() }))
    .mutation(async ({ input }) => {
      const delegations = await getDelegationsByHandover(input.handoverId);
      const allAssigned = delegations.every((d) => d.delegationStatus !== "unassigned");
      const someAssigned = delegations.some((d) => d.delegationStatus !== "unassigned");

      let status: "pending" | "partial" | "complete" = "pending";
      if (allAssigned) status = "complete";
      else if (someAssigned) status = "partial";

      await updateHandover(input.handoverId, { handoverStatus: status });
      return { status };
    }),

  deleteHandover: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await deleteHandover(input.id);
      return { success: true };
    }),

  // Get available staff for delegation (all active drivers)
  availableStaff: protectedProcedure.query(async () => {
    return getAllDrivers(true);
  }),
});
