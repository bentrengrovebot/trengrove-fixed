import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Pencil,
  Trash2,
  UserPlus,
  UserMinus,
  ListTodo,
  ChevronDown,
  ChevronRight,
  Shield,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Briefcase,
} from "lucide-react";
import { toast } from "sonner";

type Frequency = "daily" | "weekly" | "fortnightly" | "monthly" | "as_needed";
type Priority = "critical" | "high" | "medium" | "low";

const FREQ_LABELS: Record<Frequency, string> = {
  daily: "Daily",
  weekly: "Weekly",
  fortnightly: "Fortnightly",
  monthly: "Monthly",
  as_needed: "As Needed",
};

const PRIORITY_COLORS: Record<Priority, string> = {
  critical: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  medium: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  low: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function RolesResponsibilities() {
  const [expandedRoles, setExpandedRoles] = useState<Set<number>>(new Set());
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [showAddTask, setShowAddTask] = useState<number | null>(null);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [showAssign, setShowAssign] = useState<number | null>(null);

  // Form state
  const [roleTitle, setRoleTitle] = useState("");
  const [roleDesc, setRoleDesc] = useState("");
  const [roleDept, setRoleDept] = useState("");
  const [accountabilities, setAccountabilities] = useState("");

  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskFreq, setTaskFreq] = useState<Frequency>("weekly");
  const [taskDay, setTaskDay] = useState<string>("");
  const [taskPriority, setTaskPriority] = useState<Priority>("medium");

  const [assignDriverId, setAssignDriverId] = useState<string>("");

  // Queries
  const rolesQuery = trpc.roles.list.useQuery();
  const driversQuery = trpc.roles.availableStaff.useQuery();
  const utils = trpc.useUtils();

  // Mutations
  const createRole = trpc.roles.create.useMutation({
    onSuccess: () => {
      utils.roles.list.invalidate();
      setShowCreateRole(false);
      resetRoleForm();
      toast.success("Role created");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateRole = trpc.roles.update.useMutation({
    onSuccess: () => {
      utils.roles.list.invalidate();
      setEditingRole(null);
      resetRoleForm();
      toast.success("Role updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteRole = trpc.roles.delete.useMutation({
    onSuccess: () => {
      utils.roles.list.invalidate();
      toast.success("Role deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const addTask = trpc.roles.addTask.useMutation({
    onSuccess: () => {
      utils.roles.list.invalidate();
      setShowAddTask(null);
      resetTaskForm();
      toast.success("Task added");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateTask = trpc.roles.updateTask.useMutation({
    onSuccess: () => {
      utils.roles.list.invalidate();
      setEditingTask(null);
      resetTaskForm();
      toast.success("Task updated");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteTask = trpc.roles.deleteTask.useMutation({
    onSuccess: () => {
      utils.roles.list.invalidate();
      toast.success("Task removed");
    },
    onError: (e) => toast.error(e.message),
  });

  const assignStaff = trpc.roles.assign.useMutation({
    onSuccess: () => {
      utils.roles.list.invalidate();
      setShowAssign(null);
      setAssignDriverId("");
      toast.success("Staff assigned to role");
    },
    onError: (e) => toast.error(e.message),
  });

  const unassignStaff = trpc.roles.unassign.useMutation({
    onSuccess: () => {
      utils.roles.list.invalidate();
      toast.success("Staff removed from role");
    },
    onError: (e) => toast.error(e.message),
  });

  function resetRoleForm() {
    setRoleTitle("");
    setRoleDesc("");
    setRoleDept("");
    setAccountabilities("");
  }

  function resetTaskForm() {
    setTaskTitle("");
    setTaskDesc("");
    setTaskFreq("weekly");
    setTaskDay("");
    setTaskPriority("medium");
  }

  function toggleExpand(id: number) {
    setExpandedRoles((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openEditRole(role: any) {
    setEditingRole(role);
    setRoleTitle(role.title);
    setRoleDesc(role.description || "");
    setRoleDept(role.department || "");
    setAccountabilities(
      Array.isArray(role.accountabilities)
        ? role.accountabilities.join("\n")
        : ""
    );
  }

  function openEditTask(task: any) {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDesc(task.description || "");
    setTaskFreq(task.frequency);
    setTaskDay(task.dayOfWeek?.toString() ?? "");
    setTaskPriority(task.priority);
  }

  // Summary stats
  const stats = useMemo(() => {
    const roles = rolesQuery.data ?? [];
    const totalRoles = roles.length;
    const totalTasks = roles.reduce((sum, r) => sum + (r.tasks?.length ?? 0), 0);
    const totalAssignments = roles.reduce(
      (sum, r) => sum + (r.assignments?.length ?? 0),
      0
    );
    const unassignedRoles = roles.filter(
      (r) => !r.assignments || r.assignments.length === 0
    ).length;
    return { totalRoles, totalTasks, totalAssignments, unassignedRoles };
  }, [rolesQuery.data]);

  const drivers = driversQuery.data ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Roles & Responsibilities
          </h1>
          <p className="text-muted-foreground mt-1">
            Define roles, assign tasks, and manage accountability across the
            team
          </p>
        </div>
        <Button onClick={() => setShowCreateRole(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Role
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30">
                <Briefcase className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalRoles}</p>
                <p className="text-xs text-muted-foreground">Roles Defined</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                <ListTodo className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalTasks}</p>
                <p className="text-xs text-muted-foreground">Total Tasks</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <Shield className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalAssignments}</p>
                <p className="text-xs text-muted-foreground">
                  Staff Assigned
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg ${stats.unassignedRoles > 0 ? "bg-amber-100 dark:bg-amber-900/30" : "bg-green-100 dark:bg-green-900/30"}`}
              >
                {stats.unassignedRoles > 0 ? (
                  <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                )}
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.unassignedRoles}</p>
                <p className="text-xs text-muted-foreground">
                  Unassigned Roles
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Roles List */}
      {rolesQuery.isPending ? (
        <div className="text-center py-12 text-muted-foreground">
          Loading roles...
        </div>
      ) : (rolesQuery.data ?? []).length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <Briefcase className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Roles Defined Yet</h3>
            <p className="text-muted-foreground mb-4 max-w-md mx-auto">
              Create roles like "Transport Manager", "Fleet Coordinator", or
              "Driver - Class 5" and define their recurring tasks and
              accountabilities.
            </p>
            <Button onClick={() => setShowCreateRole(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create First Role
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {(rolesQuery.data ?? []).map((role) => {
            const isExpanded = expandedRoles.has(role.id);
            const tasks = role.tasks ?? [];
            const assignments = role.assignments ?? [];
            const criticalTasks = tasks.filter(
              (t: any) => t.priority === "critical"
            ).length;

            return (
              <Card key={role.id} className="overflow-hidden">
                {/* Role Header */}
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => toggleExpand(role.id)}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-lg">{role.title}</h3>
                      {role.department && (
                        <Badge variant="outline">{role.department}</Badge>
                      )}
                      {assignments.length === 0 && (
                        <Badge
                          variant="outline"
                          className="border-amber-300 text-amber-600 dark:text-amber-400"
                        >
                          Unassigned
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                      <span>{tasks.length} tasks</span>
                      <span>
                        {assignments.length} staff assigned
                      </span>
                      {criticalTasks > 0 && (
                        <span className="text-red-500">
                          {criticalTasks} critical
                        </span>
                      )}
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditRole(role)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (
                          confirm(
                            `Delete role "${role.title}"? This will also remove all tasks and assignments.`
                          )
                        )
                          deleteRole.mutate({ id: role.id });
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="border-t">
                    {/* Accountabilities */}
                    {Array.isArray(role.accountabilities) &&
                      role.accountabilities.length > 0 && (
                        <div className="px-4 py-3 bg-muted/30">
                          <h4 className="text-sm font-medium text-muted-foreground mb-2">
                            Accountabilities
                          </h4>
                          <ul className="space-y-1">
                            {role.accountabilities.map(
                              (a: string, i: number) => (
                                <li
                                  key={i}
                                  className="text-sm flex items-start gap-2"
                                >
                                  <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                                  {a}
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                    {/* Assigned Staff */}
                    <div className="px-4 py-3 border-t">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-muted-foreground">
                          Assigned Staff
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowAssign(role.id)}
                        >
                          <UserPlus className="h-4 w-4 mr-1" />
                          Assign
                        </Button>
                      </div>
                      {assignments.length === 0 ? (
                        <p className="text-sm text-muted-foreground italic">
                          No staff assigned to this role
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {assignments.map((a: any) => (
                            <Badge
                              key={a.id}
                              variant="secondary"
                              className="flex items-center gap-1 pr-1"
                            >
                              {a.staffName}
                              {a.isPrimary === 1 && (
                                <span className="text-xs text-blue-500 ml-1">
                                  Primary
                                </span>
                              )}
                              <button
                                className="ml-1 hover:bg-destructive/20 rounded p-0.5"
                                onClick={() =>
                                  unassignStaff.mutate({ id: a.id })
                                }
                              >
                                <UserMinus className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Tasks */}
                    <div className="px-4 py-3 border-t">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-medium text-muted-foreground">
                          Recurring Tasks
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowAddTask(role.id)}
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Add Task
                        </Button>
                      </div>
                      {tasks.length === 0 ? (
                        <p className="text-sm text-muted-foreground italic">
                          No tasks defined for this role
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {tasks.map((task: any) => (
                            <div
                              key={task.id}
                              className="flex items-center gap-3 p-2 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors"
                            >
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-medium text-sm">
                                    {task.title}
                                  </span>
                                  <span
                                    className={`text-xs px-1.5 py-0.5 rounded ${PRIORITY_COLORS[task.priority as Priority]}`}
                                  >
                                    {task.priority}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3" />
                                  {FREQ_LABELS[task.frequency as Frequency]}
                                  {task.dayOfWeek !== null &&
                                    task.dayOfWeek !== undefined &&
                                    ` (${DAY_NAMES[task.dayOfWeek]})`}
                                  {task.description && (
                                    <span className="truncate max-w-[200px]">
                                      — {task.description}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => openEditTask(task)}
                                >
                                  <Pencil className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7"
                                  onClick={() => {
                                    if (
                                      confirm(
                                        `Delete task "${task.title}"?`
                                      )
                                    )
                                      deleteTask.mutate({ id: task.id });
                                  }}
                                >
                                  <Trash2 className="h-3 w-3 text-red-500" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Role Dialog */}
      <Dialog
        open={showCreateRole}
        onOpenChange={(open) => {
          if (!open) {
            setShowCreateRole(false);
            resetRoleForm();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Role</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Role Title</Label>
              <Input
                placeholder="e.g. Transport Manager, Fleet Coordinator"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
              />
            </div>
            <div>
              <Label>Department (optional)</Label>
              <Input
                placeholder="e.g. Operations, Admin, Fleet"
                value={roleDept}
                onChange={(e) => setRoleDept(e.target.value)}
              />
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Textarea
                placeholder="Brief description of this role..."
                value={roleDesc}
                onChange={(e) => setRoleDesc(e.target.value)}
                rows={2}
              />
            </div>
            <div>
              <Label>Accountabilities (one per line)</Label>
              <Textarea
                placeholder="Ensure all trucks are COF compliant&#10;Manage daily rostering&#10;Approve time-off requests"
                value={accountabilities}
                onChange={(e) => setAccountabilities(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateRole(false);
                resetRoleForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() =>
                createRole.mutate({
                  title: roleTitle,
                  description: roleDesc || undefined,
                  department: roleDept || undefined,
                  accountabilities: accountabilities
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              disabled={!roleTitle.trim() || createRole.isPending}
            >
              {createRole.isPending ? "Creating..." : "Create Role"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Role Dialog */}
      <Dialog
        open={!!editingRole}
        onOpenChange={(open) => {
          if (!open) {
            setEditingRole(null);
            resetRoleForm();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Role</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Role Title</Label>
              <Input
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
              />
            </div>
            <div>
              <Label>Department</Label>
              <Input
                value={roleDept}
                onChange={(e) => setRoleDept(e.target.value)}
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={roleDesc}
                onChange={(e) => setRoleDesc(e.target.value)}
                rows={2}
              />
            </div>
            <div>
              <Label>Accountabilities (one per line)</Label>
              <Textarea
                value={accountabilities}
                onChange={(e) => setAccountabilities(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditingRole(null);
                resetRoleForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() =>
                updateRole.mutate({
                  id: editingRole.id,
                  title: roleTitle,
                  description: roleDesc || undefined,
                  department: roleDept || undefined,
                  accountabilities: accountabilities
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              disabled={!roleTitle.trim() || updateRole.isPending}
            >
              {updateRole.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Task Dialog */}
      <Dialog
        open={showAddTask !== null}
        onOpenChange={(open) => {
          if (!open) {
            setShowAddTask(null);
            resetTaskForm();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Recurring Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Task Title</Label>
              <Input
                placeholder="e.g. Submit payroll, Review truck checks"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
              />
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Textarea
                placeholder="Additional details..."
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Frequency</Label>
                <Select
                  value={taskFreq}
                  onValueChange={(v) => setTaskFreq(v as Frequency)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="fortnightly">Fortnightly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="as_needed">As Needed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select
                  value={taskPriority}
                  onValueChange={(v) => setTaskPriority(v as Priority)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {(taskFreq === "weekly" || taskFreq === "fortnightly") && (
              <div>
                <Label>Day of Week</Label>
                <Select value={taskDay} onValueChange={setTaskDay}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select day..." />
                  </SelectTrigger>
                  <SelectContent>
                    {DAY_NAMES.map((name, i) => (
                      <SelectItem key={i} value={i.toString()}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowAddTask(null);
                resetTaskForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() =>
                addTask.mutate({
                  roleId: showAddTask!,
                  title: taskTitle,
                  description: taskDesc || undefined,
                  frequency: taskFreq,
                  dayOfWeek: taskDay ? parseInt(taskDay) : undefined,
                  priority: taskPriority,
                })
              }
              disabled={!taskTitle.trim() || addTask.isPending}
            >
              {addTask.isPending ? "Adding..." : "Add Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Task Dialog */}
      <Dialog
        open={!!editingTask}
        onOpenChange={(open) => {
          if (!open) {
            setEditingTask(null);
            resetTaskForm();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Task Title</Label>
              <Input
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                rows={2}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Frequency</Label>
                <Select
                  value={taskFreq}
                  onValueChange={(v) => setTaskFreq(v as Frequency)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="fortnightly">Fortnightly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="as_needed">As Needed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select
                  value={taskPriority}
                  onValueChange={(v) => setTaskPriority(v as Priority)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {(taskFreq === "weekly" || taskFreq === "fortnightly") && (
              <div>
                <Label>Day of Week</Label>
                <Select value={taskDay} onValueChange={setTaskDay}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select day..." />
                  </SelectTrigger>
                  <SelectContent>
                    {DAY_NAMES.map((name, i) => (
                      <SelectItem key={i} value={i.toString()}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditingTask(null);
                resetTaskForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() =>
                updateTask.mutate({
                  id: editingTask.id,
                  title: taskTitle,
                  description: taskDesc || undefined,
                  frequency: taskFreq,
                  dayOfWeek: taskDay ? parseInt(taskDay) : null,
                  priority: taskPriority,
                })
              }
              disabled={!taskTitle.trim() || updateTask.isPending}
            >
              {updateTask.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Staff Dialog */}
      <Dialog
        open={showAssign !== null}
        onOpenChange={(open) => {
          if (!open) {
            setShowAssign(null);
            setAssignDriverId("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Staff to Role</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Select Staff Member</Label>
              <Select
                value={assignDriverId}
                onValueChange={setAssignDriverId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose staff..." />
                </SelectTrigger>
                <SelectContent>
                  {drivers.map((d) => (
                    <SelectItem key={d.id} value={d.id.toString()}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowAssign(null);
                setAssignDriverId("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                const driver = drivers.find(
                  (d) => d.id === parseInt(assignDriverId)
                );
                if (!driver) return;
                assignStaff.mutate({
                  roleId: showAssign!,
                  driverId: driver.id,
                  staffName: driver.name,
                  isPrimary: true,
                });
              }}
              disabled={!assignDriverId || assignStaff.isPending}
            >
              {assignStaff.isPending ? "Assigning..." : "Assign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
