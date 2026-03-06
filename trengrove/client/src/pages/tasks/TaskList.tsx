/**
 * TaskList — Table view of all tasks with sorting, filtering, and search.
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  AlertTriangle, ArrowUp, Minus, ArrowDown, Search, Trash2,
  CheckCircle2, Circle, Clock, MoreHorizontal, Pencil,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const PRIORITY_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  urgent: { label: "Urgent", icon: AlertTriangle, color: "text-red-600 bg-red-50 border-red-200" },
  high: { label: "High", icon: ArrowUp, color: "text-orange-600 bg-orange-50 border-orange-200" },
  normal: { label: "Normal", icon: Minus, color: "text-blue-600 bg-blue-50 border-blue-200" },
  low: { label: "Low", icon: ArrowDown, color: "text-slate-500 bg-slate-50 border-slate-200" },
};

const STATUS_CONFIG: Record<string, { label: string; icon: any; color: string }> = {
  todo: { label: "To Do", icon: Circle, color: "text-slate-600 bg-slate-50" },
  in_progress: { label: "In Progress", icon: Clock, color: "text-blue-600 bg-blue-50" },
  done: { label: "Done", icon: CheckCircle2, color: "text-green-600 bg-green-50" },
};

export default function TaskList() {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterProject, setFilterProject] = useState("all");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editTask, setEditTask] = useState<any>(null);

  const utils = trpc.useUtils();
  const { data: tasks = [], isLoading } = trpc.task.list.useQuery({});
  const { data: projects = [] } = trpc.task.projects.list.useQuery();

  const updateTask = trpc.task.update.useMutation({
    onSuccess: () => { utils.task.list.invalidate(); toast.success("Task updated"); setEditDialogOpen(false); },
    onError: (err: any) => toast.error(err.message),
  });
  const deleteTask = trpc.task.delete.useMutation({
    onSuccess: () => { utils.task.list.invalidate(); toast.success("Task deleted"); },
    onError: (err: any) => toast.error(err.message),
  });

  const projectMap = useMemo(() => {
    const m: Record<number, any> = {};
    for (const p of projects) m[p.id] = p;
    return m;
  }, [projects]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t: any) => {
      if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !(t.description || "").toLowerCase().includes(search.toLowerCase())) return false;
      if (filterStatus !== "all" && t.taskStatus !== filterStatus) return false;
      if (filterPriority !== "all" && t.taskPriority !== filterPriority) return false;
      if (filterProject !== "all" && String(t.projectId || "none") !== filterProject) return false;
      return true;
    });
  }, [tasks, search, filterStatus, filterPriority, filterProject]);

  const sortedTasks = useMemo(() => {
    const statusOrder: Record<string, number> = { todo: 0, in_progress: 1, done: 2 };
    const priorityOrder: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
    return [...filteredTasks].sort((a: any, b: any) => {
      const sd = (statusOrder[a.taskStatus] || 0) - (statusOrder[b.taskStatus] || 0);
      if (sd !== 0) return sd;
      return (priorityOrder[a.taskPriority] || 2) - (priorityOrder[b.taskPriority] || 2);
    });
  }, [filteredTasks]);

  if (isLoading) return <div className="p-6"><div className="animate-pulse space-y-3"><div className="h-8 bg-slate-200 rounded w-48" /><div className="h-64 bg-slate-100 rounded" /></div></div>;

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Task List</h1>
        <p className="text-sm text-slate-500 mt-0.5">{filteredTasks.length} of {tasks.length} tasks</p>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-2 h-4 w-4 text-slate-400" />
          <Input className="pl-8 h-8 text-sm" placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[140px] h-8 text-sm"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="todo">To Do</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="done">Done</SelectItem>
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
        <Select value={filterProject} onValueChange={setFilterProject}>
          <SelectTrigger className="w-[160px] h-8 text-sm"><SelectValue placeholder="All Projects" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            <SelectItem value="none">No Project</SelectItem>
            {projects.map((p: any) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-lg overflow-hidden bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium text-slate-600">Task</th>
              <th className="text-left px-3 py-2.5 font-medium text-slate-600 hidden md:table-cell">Project</th>
              <th className="text-left px-3 py-2.5 font-medium text-slate-600">Status</th>
              <th className="text-left px-3 py-2.5 font-medium text-slate-600">Priority</th>
              <th className="text-left px-3 py-2.5 font-medium text-slate-600 hidden lg:table-cell">Assignee</th>
              <th className="text-left px-3 py-2.5 font-medium text-slate-600 hidden lg:table-cell">Due</th>
              <th className="px-3 py-2.5 w-10"></th>
            </tr>
          </thead>
          <tbody>
            {sortedTasks.map((task: any) => {
              const pc = PRIORITY_CONFIG[task.taskPriority] || PRIORITY_CONFIG.normal;
              const sc = STATUS_CONFIG[task.taskStatus] || STATUS_CONFIG.todo;
              const PI = pc.icon;
              const SI = sc.icon;
              const proj = task.projectId ? projectMap[task.projectId] : null;
              return (
                <tr key={task.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {proj && <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: proj.color }} />}
                      <span className={`font-medium ${task.taskStatus === "done" ? "line-through text-slate-400" : "text-slate-800"}`}>{task.title}</span>
                    </div>
                    {task.description && <p className="text-xs text-slate-400 mt-0.5 line-clamp-1 ml-4">{task.description}</p>}
                  </td>
                  <td className="px-3 py-3 hidden md:table-cell">
                    {proj ? <Badge variant="outline" className="text-xs" style={{ borderColor: proj.color, color: proj.color }}>{proj.name}</Badge> : <span className="text-slate-300">&mdash;</span>}
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant="outline" className={`text-xs ${sc.color}`}><SI className="h-3 w-3 mr-1" />{sc.label}</Badge>
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant="outline" className={`text-xs ${pc.color}`}><PI className="h-3 w-3 mr-1" />{pc.label}</Badge>
                  </td>
                  <td className="px-3 py-3 hidden lg:table-cell text-slate-600">{task.assignee || <span className="text-slate-300">&mdash;</span>}</td>
                  <td className="px-3 py-3 hidden lg:table-cell text-slate-600">{task.dueDate || <span className="text-slate-300">&mdash;</span>}</td>
                  <td className="px-3 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => { setEditTask({ ...task }); setEditDialogOpen(true); }}><Pencil className="h-3.5 w-3.5 mr-2" />Edit</DropdownMenuItem>
                        {task.taskStatus !== "done" && <DropdownMenuItem onClick={() => updateTask.mutate({ id: task.id, taskStatus: "done", completedAt: Date.now() })}><CheckCircle2 className="h-3.5 w-3.5 mr-2" />Mark Done</DropdownMenuItem>}
                        {task.taskStatus === "done" && <DropdownMenuItem onClick={() => updateTask.mutate({ id: task.id, taskStatus: "todo" })}><Circle className="h-3.5 w-3.5 mr-2" />Reopen</DropdownMenuItem>}
                        <DropdownMenuItem className="text-red-600" onClick={() => { if (confirm("Delete this task?")) deleteTask.mutate({ id: task.id }); }}><Trash2 className="h-3.5 w-3.5 mr-2" />Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })}
            {sortedTasks.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400">No tasks match your filters</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Dialog */}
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
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => { if (!editTask?.title?.trim()) return; updateTask.mutate({ id: editTask.id, title: editTask.title.trim(), description: editTask.description || undefined, taskPriority: editTask.taskPriority, projectId: editTask.projectId || undefined, dueDate: editTask.dueDate || undefined, assignee: editTask.assignee || undefined, taskStatus: editTask.taskStatus }); }} disabled={updateTask.isPending}>{updateTask.isPending ? "Saving..." : "Save Changes"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

