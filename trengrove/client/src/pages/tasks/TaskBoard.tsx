/**
 * TaskBoard — Kanban-style task board with drag-and-drop columns.
 * Columns: To Do, In Progress, Done
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  Plus, AlertTriangle, ArrowUp, Minus, ArrowDown,
  Calendar, Truck, Zap, MoreHorizontal, Pencil, Trash2, FolderPlus, RefreshCw, Repeat,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const COLUMNS = [
  { id: "todo" as const, label: "To Do", color: "bg-slate-50", accent: "border-slate-200" },
  { id: "in_progress" as const, label: "In Progress", color: "bg-blue-50", accent: "border-blue-200" },
  { id: "done" as const, label: "Done", color: "bg-green-50", accent: "border-green-200" },
];

const PRIORITY_CONFIG = {
  urgent: { label: "Urgent", icon: AlertTriangle, color: "text-red-600 bg-red-50 border-red-200" },
  high: { label: "High", icon: ArrowUp, color: "text-orange-600 bg-orange-50 border-orange-200" },
  normal: { label: "Normal", icon: Minus, color: "text-blue-600 bg-blue-50 border-blue-200" },
  low: { label: "Low", icon: ArrowDown, color: "text-slate-500 bg-slate-50 border-slate-200" },
};

const SOURCE_BADGE: Record<string, { label: string; color: string } | null> = {
  manual: null,
  fleet_alert: { label: "Fleet Alert", color: "bg-amber-100 text-amber-700" },
  system: { label: "System", color: "bg-purple-100 text-purple-700" },
};

export default function TaskBoard() {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editTask, setEditTask] = useState<any>(null);
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [filterProject, setFilterProject] = useState<string>("all");
  const [filterPriority, setFilterPriority] = useState<string>("all");

  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState("normal");
  const [newProjectId, setNewProjectId] = useState<string>("none");
  const [newDueDate, setNewDueDate] = useState("");
  const [newAssignee, setNewAssignee] = useState("");
  const [newStatus, setNewStatus] = useState("todo");
  const [newRecurrence, setNewRecurrence] = useState("none");
  const [projectName, setProjectName] = useState("");
  const [projectColor, setProjectColor] = useState("#3b82f6");

  const utils = trpc.useUtils();
  const { data: tasks = [], isLoading } = trpc.task.list.useQuery({});
  const { data: projects = [] } = trpc.task.projects.list.useQuery();
  const { data: stats } = trpc.task.stats.useQuery();

  const createTask = trpc.task.create.useMutation({
    onSuccess: () => { utils.task.list.invalidate(); utils.task.stats.invalidate(); toast.success("Task created"); resetForm(); setAddDialogOpen(false); },
    onError: (err) => toast.error(err.message),
  });
  const updateTask = trpc.task.update.useMutation({
    onSuccess: () => { utils.task.list.invalidate(); utils.task.stats.invalidate(); toast.success("Task updated"); setEditDialogOpen(false); setEditTask(null); },
    onError: (err) => toast.error(err.message),
  });
  const deleteTask = trpc.task.delete.useMutation({
    onSuccess: () => { utils.task.list.invalidate(); utils.task.stats.invalidate(); toast.success("Task deleted"); },
    onError: (err) => toast.error(err.message),
  });
  const createProject = trpc.task.projects.create.useMutation({
    onSuccess: () => { utils.task.projects.list.invalidate(); toast.success("Project created"); setProjectDialogOpen(false); setProjectName(""); setProjectColor("#3b82f6"); },
    onError: (err) => toast.error(err.message),
  });
  const generateFleetAlerts = trpc.task.generateFleetAlertTasks.useMutation({
    onSuccess: (data) => {
      utils.task.list.invalidate(); utils.task.stats.invalidate();
      data.tasksCreated > 0 ? toast.success(`Created ${data.tasksCreated} tasks from fleet alerts`) : toast.info("No new fleet alerts to generate tasks from");
    },
    onError: (err) => toast.error(err.message),
  });
  const processRecurring = trpc.task.processRecurring.useMutation({
    onSuccess: (data) => {
      utils.task.list.invalidate(); utils.task.stats.invalidate();
      data.tasksCreated > 0 ? toast.success(`Created ${data.tasksCreated} recurring tasks`) : toast.info("No recurring tasks to process");
    },
    onError: (err) => toast.error(err.message),
  });

  function resetForm() { setNewTitle(""); setNewDescription(""); setNewPriority("normal"); setNewProjectId("none"); setNewDueDate(""); setNewAssignee(""); setNewStatus("todo"); setNewRecurrence("none"); }

  function handleCreateTask() {
    if (!newTitle.trim()) return;
    createTask.mutate({ title: newTitle.trim(), description: newDescription.trim() || undefined, taskPriority: newPriority as any, projectId: newProjectId !== "none" ? Number(newProjectId) : undefined, dueDate: newDueDate || undefined, assignee: newAssignee.trim() || undefined, taskStatus: newStatus as any, recurrence: newRecurrence !== "none" ? newRecurrence : undefined });
  }

  function handleUpdateTask() {
    if (!editTask?.title?.trim()) return;
    updateTask.mutate({ id: editTask.id, title: editTask.title.trim(), description: editTask.description || undefined, taskPriority: editTask.taskPriority, projectId: editTask.projectId || undefined, dueDate: editTask.dueDate || undefined, assignee: editTask.assignee || undefined, taskStatus: editTask.taskStatus, recurrence: editTask.recurrence || undefined });
  }

  function handleMoveTask(taskId: number, newStatus: "todo" | "in_progress" | "done") {
    updateTask.mutate({ id: taskId, taskStatus: newStatus, completedAt: newStatus === "done" ? Date.now() : undefined });
  }

  const filteredTasks = useMemo(() => tasks.filter((t: any) => {
    if (filterProject !== "all" && String(t.projectId || "none") !== filterProject) return false;
    if (filterPriority !== "all" && t.taskPriority !== filterPriority) return false;
    return true;
  }), [tasks, filterProject, filterPriority]);

  const tasksByStatus = useMemo(() => {
    const g: Record<string, any[]> = { todo: [], in_progress: [], done: [] };
    for (const t of filteredTasks) { const s = t.taskStatus || "todo"; if (!g[s]) g[s] = []; g[s].push(t); }
    return g;
  }, [filteredTasks]);

  const projectMap = useMemo(() => { const m: Record<number, any> = {}; for (const p of projects) m[p.id] = p; return m; }, [projects]);

  if (isLoading) return <div className="p-6"><div className="animate-pulse space-y-4"><div className="h-8 bg-slate-200 rounded w-48" /><div className="grid grid-cols-3 gap-4">{[1,2,3].map(i => <div key={i} className="h-96 bg-slate-100 rounded-lg" />)}</div></div></div>;

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Task Board</h1>
          <p className="text-sm text-slate-500 mt-0.5">{stats ? `${stats.todo} to do, ${stats.inProgress} in progress, ${stats.done} done` : "Loading..."}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => processRecurring.mutate()} disabled={processRecurring.isPending}><RefreshCw className="h-4 w-4 mr-1" />Process Recurring</Button>
          <Button variant="outline" size="sm" onClick={() => generateFleetAlerts.mutate()} disabled={generateFleetAlerts.isPending}><Zap className="h-4 w-4 mr-1" />Fleet Alerts</Button>
          <Button variant="outline" size="sm" onClick={() => setProjectDialogOpen(true)}><FolderPlus className="h-4 w-4 mr-1" />New Project</Button>
          <Button size="sm" onClick={() => setAddDialogOpen(true)}><Plus className="h-4 w-4 mr-1" />Add Task</Button>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <Select value={filterProject} onValueChange={setFilterProject}>
          <SelectTrigger className="w-[160px] h-8 text-sm"><SelectValue placeholder="All Projects" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            <SelectItem value="none">No Project</SelectItem>
            {projects.map((p: any) => <SelectItem key={p.id} value={String(p.id)}><span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />{p.name}</span></SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-[140px] h-8 text-sm"><SelectValue placeholder="All Priorities" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="urgent">Urgent</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {COLUMNS.map((col) => {
          const colTasks = tasksByStatus[col.id] || [];
          return (
            <div key={col.id} className={`rounded-xl border ${col.accent} ${col.color} p-3 min-h-[400px]`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-700 text-sm uppercase tracking-wide">{col.label}<span className="ml-2 text-xs font-normal text-slate-400">({colTasks.length})</span></h3>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => { setNewStatus(col.id); setAddDialogOpen(true); }}><Plus className="h-3.5 w-3.5" /></Button>
              </div>
              <div className="space-y-2">
                {colTasks.map((task: any) => {
                  const pc = PRIORITY_CONFIG[task.taskPriority as keyof typeof PRIORITY_CONFIG] || PRIORITY_CONFIG.normal;
                  const PI = pc.icon;
                  const proj = task.projectId ? projectMap[task.projectId] : null;
                  const sb = SOURCE_BADGE[task.taskSource as string];
                  return (
                    <Card key={task.id} className="shadow-sm hover:shadow-md transition-shadow cursor-pointer border-l-4" style={{ borderLeftColor: proj?.color || "#e2e8f0" }}>
                      <CardContent className="p-3 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-medium text-slate-800 leading-snug flex-1">{task.title}</h4>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="h-6 w-6 p-0 shrink-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => { setEditTask({ ...task }); setEditDialogOpen(true); }}><Pencil className="h-3.5 w-3.5 mr-2" />Edit</DropdownMenuItem>
                              {col.id !== "todo" && <DropdownMenuItem onClick={() => handleMoveTask(task.id, "todo")}>Move to To Do</DropdownMenuItem>}
                              {col.id !== "in_progress" && <DropdownMenuItem onClick={() => handleMoveTask(task.id, "in_progress")}>Move to In Progress</DropdownMenuItem>}
                              {col.id !== "done" && <DropdownMenuItem onClick={() => handleMoveTask(task.id, "done")}>Move to Done</DropdownMenuItem>}
                              <DropdownMenuItem className="text-red-600" onClick={() => { if (confirm("Delete this task?")) deleteTask.mutate({ id: task.id }); }}><Trash2 className="h-3.5 w-3.5 mr-2" />Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        {task.description && <p className="text-xs text-slate-500 line-clamp-2">{task.description}</p>}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${pc.color}`}><PI className="h-2.5 w-2.5 mr-0.5" />{pc.label}</Badge>
                          {proj && <Badge variant="outline" className="text-[10px] px-1.5 py-0" style={{ borderColor: proj.color, color: proj.color }}>{proj.name}</Badge>}
                          {sb && <Badge className={`text-[10px] px-1.5 py-0 ${sb.color}`}>{sb.label}</Badge>}
                          {task.linkedTruckId && <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-slate-500"><Truck className="h-2.5 w-2.5 mr-0.5" />Truck</Badge>}
                          {task.recurrence && task.recurrence !== "none" && <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-violet-600 bg-violet-50 border-violet-200"><Repeat className="h-2.5 w-2.5 mr-0.5" />{task.recurrence}</Badge>}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          {task.dueDate && <span className="flex items-center gap-1"><Calendar className="h-2.5 w-2.5" />{task.dueDate}</span>}
                          {task.assignee && <span>{task.assignee}</span>}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
                {colTasks.length === 0 && <div className="text-center py-8 text-sm text-slate-400">No tasks</div>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Task Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>New Task</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Title</Label><Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Task title..." /></div>
            <div><Label>Description</Label><Textarea value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="Optional description..." rows={2} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Priority</Label><Select value={newPriority} onValueChange={setNewPriority}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="urgent">Urgent</SelectItem><SelectItem value="high">High</SelectItem><SelectItem value="normal">Normal</SelectItem><SelectItem value="low">Low</SelectItem></SelectContent></Select></div>
              <div><Label>Status</Label><Select value={newStatus} onValueChange={setNewStatus}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todo">To Do</SelectItem><SelectItem value="in_progress">In Progress</SelectItem><SelectItem value="done">Done</SelectItem></SelectContent></Select></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Project</Label><Select value={newProjectId} onValueChange={setNewProjectId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">No Project</SelectItem>{projects.map((p: any) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Due Date</Label><Input type="date" value={newDueDate} onChange={(e) => setNewDueDate(e.target.value)} /></div>
            </div>
            <div><Label>Assignee</Label><Input value={newAssignee} onChange={(e) => setNewAssignee(e.target.value)} placeholder="Who's responsible?" /></div>
            <div><Label>Recurrence</Label><Select value={newRecurrence} onValueChange={setNewRecurrence}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">None (one-time)</SelectItem><SelectItem value="daily">Daily</SelectItem><SelectItem value="weekly">Weekly</SelectItem><SelectItem value="fortnightly">Fortnightly</SelectItem><SelectItem value="monthly">Monthly</SelectItem><SelectItem value="quarterly">Quarterly</SelectItem></SelectContent></Select></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { resetForm(); setAddDialogOpen(false); }}>Cancel</Button>
            <Button onClick={handleCreateTask} disabled={!newTitle.trim() || createTask.isPending}>{createTask.isPending ? "Creating..." : "Create Task"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Task Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Edit Task</DialogTitle></DialogHeader>
          {editTask && (
            <div className="space-y-3">
              <div><Label>Title</Label><Input value={editTask.title} onChange={(e) => setEditTask({ ...editTask, title: e.target.value })} /></div>
              <div><Label>Description</Label><Textarea value={editTask.description || ""} onChange={(e) => setEditTask({ ...editTask, description: e.target.value })} rows={2} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Priority</Label><Select value={editTask.taskPriority} onValueChange={(v) => setEditTask({ ...editTask, taskPriority: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="urgent">Urgent</SelectItem><SelectItem value="high">High</SelectItem><SelectItem value="normal">Normal</SelectItem><SelectItem value="low">Low</SelectItem></SelectContent></Select></div>
                <div><Label>Status</Label><Select value={editTask.taskStatus} onValueChange={(v) => setEditTask({ ...editTask, taskStatus: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todo">To Do</SelectItem><SelectItem value="in_progress">In Progress</SelectItem><SelectItem value="done">Done</SelectItem></SelectContent></Select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Project</Label><Select value={String(editTask.projectId || "none")} onValueChange={(v) => setEditTask({ ...editTask, projectId: v === "none" ? null : Number(v) })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">No Project</SelectItem>{projects.map((p: any) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent></Select></div>
                <div><Label>Due Date</Label><Input type="date" value={editTask.dueDate || ""} onChange={(e) => setEditTask({ ...editTask, dueDate: e.target.value })} /></div>
              </div>
              <div><Label>Assignee</Label><Input value={editTask.assignee || ""} onChange={(e) => setEditTask({ ...editTask, assignee: e.target.value })} /></div>
              <div><Label>Recurrence</Label><Select value={editTask.recurrence || "none"} onValueChange={(v) => setEditTask({ ...editTask, recurrence: v === "none" ? null : v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">None (one-time)</SelectItem><SelectItem value="daily">Daily</SelectItem><SelectItem value="weekly">Weekly</SelectItem><SelectItem value="fortnightly">Fortnightly</SelectItem><SelectItem value="monthly">Monthly</SelectItem><SelectItem value="quarterly">Quarterly</SelectItem></SelectContent></Select></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdateTask} disabled={updateTask.isPending}>{updateTask.isPending ? "Saving..." : "Save Changes"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Project Dialog */}
      <Dialog open={projectDialogOpen} onOpenChange={setProjectDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>New Project</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Project Name</Label><Input value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g. Fleet Renewal Q2" /></div>
            <div><Label>Color</Label><div className="flex items-center gap-2"><input type="color" value={projectColor} onChange={(e) => setProjectColor(e.target.value)} className="h-8 w-8 rounded cursor-pointer" /><span className="text-sm text-slate-500">{projectColor}</span></div></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProjectDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => createProject.mutate({ name: projectName, color: projectColor })} disabled={!projectName.trim() || createProject.isPending}>{createProject.isPending ? "Creating..." : "Create Project"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
