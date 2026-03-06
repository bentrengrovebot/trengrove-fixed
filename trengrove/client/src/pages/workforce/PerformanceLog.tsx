import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  BarChart3, Plus, Search, Star, AlertTriangle, MessageSquare, Shield,
} from "lucide-react";
import { toast } from "sonner";

const ENTRY_TYPE_LABELS: Record<string, string> = {
  commendation: "Commendation",
  warning: "Warning",
  coaching: "Coaching",
  incident_note: "Incident Note",
  customer_feedback: "Customer Feedback",
  safety_observation: "Safety Observation",
  other: "Other",
};

const SEVERITY_CONFIG: Record<string, { label: string; color: string }> = {
  positive: { label: "Positive", color: "bg-emerald-100 text-emerald-800" },
  neutral: { label: "Neutral", color: "bg-slate-100 text-slate-700" },
  minor: { label: "Minor", color: "bg-amber-100 text-amber-800" },
  major: { label: "Major", color: "bg-orange-100 text-orange-800" },
  critical: { label: "Critical", color: "bg-red-100 text-red-800" },
};

const STATUS_COLORS: Record<string, string> = {
  open: "bg-blue-100 text-blue-800",
  acknowledged: "bg-amber-100 text-amber-800",
  resolved: "bg-emerald-100 text-emerald-800",
  closed: "bg-slate-100 text-slate-600",
};

export default function PerformanceLog() {
  
  const utils = trpc.useUtils();
  const { data: logs = [], isLoading } = trpc.performanceLog.list.useQuery();
  const createMutation = trpc.performanceLog.create.useMutation({
    onSuccess: () => { utils.performanceLog.list.invalidate(); setOpen(false); resetForm(); toast.success("Entry recorded"); },
  });
  const deleteMutation = trpc.performanceLog.delete.useMutation({
    onSuccess: () => { utils.performanceLog.list.invalidate(); toast.success("Entry deleted"); },
  });

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterSeverity, setFilterSeverity] = useState("all");

  const [form, setForm] = useState({
    driverId: 1, driverName: "",
    entryType: "other" as string,
    severity: "neutral" as string,
    entryDate: new Date().toISOString().slice(0, 10),
    title: "", description: "", actionTaken: "",
    followUpDate: "", recordedBy: "",
    performanceStatus: "open" as string,
  });

  function resetForm() {
    setForm({
      driverId: 1, driverName: "",
      entryType: "other", severity: "neutral",
      entryDate: new Date().toISOString().slice(0, 10),
      title: "", description: "", actionTaken: "",
      followUpDate: "", recordedBy: "",
      performanceStatus: "open",
    });
  }

  function handleSubmit() {
    if (!form.driverName || !form.title || !form.entryDate) return;
    createMutation.mutate({
      driverId: form.driverId,
      driverName: form.driverName,
      entryType: form.entryType as any,
      severity: form.severity as any,
      entryDate: form.entryDate,
      title: form.title,
      description: form.description || undefined,
      actionTaken: form.actionTaken || undefined,
      followUpDate: form.followUpDate || undefined,
      recordedBy: form.recordedBy || undefined,
      performanceStatus: form.performanceStatus as any,
    });
  }

  const filtered = useMemo(() => {
    return logs.filter((l: any) => {
      const matchesSearch = !search ||
        l.driverName?.toLowerCase().includes(search.toLowerCase()) ||
        l.title?.toLowerCase().includes(search.toLowerCase());
      const matchesType = filterType === "all" || l.entryType === filterType;
      const matchesSeverity = filterSeverity === "all" || l.severity === filterSeverity;
      return matchesSearch && matchesType && matchesSeverity;
    });
  }, [logs, search, filterType, filterSeverity]);

  const positiveCount = logs.filter((l: any) => l.severity === "positive").length;
  const warningCount = logs.filter((l: any) => ["minor", "major", "critical"].includes(l.severity)).length;
  const openCount = logs.filter((l: any) => l.performanceStatus === "open").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-violet-600" /> Performance Log
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Track driver performance, commendations, and coaching</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> Add Entry</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New Performance Entry</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Driver Name *</Label>
                  <Input value={form.driverName} onChange={e => setForm(f => ({ ...f, driverName: e.target.value }))} placeholder="Driver name" />
                </div>
                <div>
                  <Label>Entry Type</Label>
                  <Select value={form.entryType} onValueChange={v => setForm(f => ({ ...f, entryType: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(ENTRY_TYPE_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Severity</Label>
                  <Select value={form.severity} onValueChange={v => setForm(f => ({ ...f, severity: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(SEVERITY_CONFIG).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Date *</Label>
                  <Input type="date" value={form.entryDate} onChange={e => setForm(f => ({ ...f, entryDate: e.target.value }))} />
                </div>
              </div>
              <div>
                <Label>Title *</Label>
                <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Brief description" />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
              </div>
              <div>
                <Label>Action Taken</Label>
                <Textarea value={form.actionTaken} onChange={e => setForm(f => ({ ...f, actionTaken: e.target.value }))} rows={2} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Follow-Up Date</Label>
                  <Input type="date" value={form.followUpDate} onChange={e => setForm(f => ({ ...f, followUpDate: e.target.value }))} />
                </div>
                <div>
                  <Label>Recorded By</Label>
                  <Input value={form.recordedBy} onChange={e => setForm(f => ({ ...f, recordedBy: e.target.value }))} placeholder="Your name" />
                </div>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.performanceStatus} onValueChange={v => setForm(f => ({ ...f, performanceStatus: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="acknowledged">Acknowledged</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending || !form.driverName || !form.title}>
                {createMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-violet-50 rounded-lg"><BarChart3 className="w-5 h-5 text-violet-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Total Entries</p>
                <p className="text-xl font-bold">{logs.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-50 rounded-lg"><Star className="w-5 h-5 text-emerald-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Positive</p>
                <p className="text-xl font-bold text-emerald-600">{positiveCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-50 rounded-lg"><AlertTriangle className="w-5 h-5 text-amber-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Warnings</p>
                <p className="text-xl font-bold text-amber-600">{warningCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg"><Shield className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Open</p>
                <p className="text-xl font-bold text-blue-600">{openCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search driver, title..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[180px]"><MessageSquare className="w-4 h-4 mr-2" /><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.entries(ENTRY_TYPE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterSeverity} onValueChange={setFilterSeverity}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Severity" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severity</SelectItem>
            {Object.entries(SEVERITY_CONFIG).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading performance logs...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <BarChart3 className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No performance entries found</p>
              <p className="text-xs mt-1">Add your first entry to start tracking</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left p-3 font-medium">Date</th>
                    <th className="text-left p-3 font-medium">Driver</th>
                    <th className="text-left p-3 font-medium">Title</th>
                    <th className="text-left p-3 font-medium">Type</th>
                    <th className="text-left p-3 font-medium">Severity</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-right p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((l: any) => {
                    const sevCfg = SEVERITY_CONFIG[l.severity] || {};
                    return (
                      <tr key={l.id} className="border-b hover:bg-muted/20 transition-colors">
                        <td className="p-3 text-muted-foreground">{l.entryDate}</td>
                        <td className="p-3 font-medium">{l.driverName}</td>
                        <td className="p-3 max-w-[200px] truncate">{l.title}</td>
                        <td className="p-3">
                          <Badge variant="outline">{ENTRY_TYPE_LABELS[l.entryType] || l.entryType}</Badge>
                        </td>
                        <td className="p-3">
                          <Badge variant="outline" className={sevCfg.color || ""}>{sevCfg.label || l.severity}</Badge>
                        </td>
                        <td className="p-3">
                          <Badge variant="outline" className={STATUS_COLORS[l.performanceStatus] || ""}>
                            {l.performanceStatus}
                          </Badge>
                        </td>
                        <td className="p-3 text-right">
                          <Button
                            variant="ghost" size="sm"
                            className="text-red-500 hover:text-red-700"
                            onClick={() => { if (confirm("Delete this entry?")) deleteMutation.mutate({ id: l.id }); }}
                          >
                            Delete
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
