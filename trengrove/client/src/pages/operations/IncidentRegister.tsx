/**
 * Incident Register — Safety incidents, near misses, vehicle damage tracking
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import {
  Plus,
  Search,
  ShieldAlert,
  AlertTriangle,
  Eye,
  Pencil,
  Trash2,
  Filter,
} from "lucide-react";

const INCIDENT_TYPES = [
  { value: "vehicle_damage", label: "Vehicle Damage" },
  { value: "near_miss", label: "Near Miss" },
  { value: "injury", label: "Injury" },
  { value: "property_damage", label: "Property Damage" },
  { value: "load_damage", label: "Load Damage" },
  { value: "traffic_incident", label: "Traffic Incident" },
  { value: "mechanical_failure", label: "Mechanical Failure" },
  { value: "other", label: "Other" },
];

const SEVERITY_LEVELS = [
  { value: "low", label: "Low", color: "bg-blue-100 text-blue-700" },
  { value: "medium", label: "Medium", color: "bg-yellow-100 text-yellow-700" },
  { value: "high", label: "High", color: "bg-orange-100 text-orange-700" },
  { value: "critical", label: "Critical", color: "bg-red-100 text-red-700" },
];

const STATUS_OPTIONS = [
  { value: "open", label: "Open", color: "bg-red-100 text-red-700" },
  { value: "investigating", label: "Investigating", color: "bg-yellow-100 text-yellow-700" },
  { value: "resolved", label: "Resolved", color: "bg-green-100 text-green-700" },
  { value: "closed", label: "Closed", color: "bg-slate-100 text-slate-600" },
];

type IncidentFormData = {
  title: string;
  description: string;
  incidentType: string;
  severity: string;
  incidentStatus: string;
  incidentDate: string;
  incidentTime: string;
  location: string;
  driverName: string;
  vehicleRego: string;
  correctiveAction: string;
  rootCause: string;
  reportedBy: string;
  resolvedDate: string;
  resolutionNotes: string;
};

const emptyForm: IncidentFormData = {
  title: "",
  description: "",
  incidentType: "other",
  severity: "medium",
  incidentStatus: "open",
  incidentDate: new Date().toISOString().split("T")[0],
  incidentTime: "",
  location: "",
  driverName: "",
  vehicleRego: "",
  correctiveAction: "",
  rootCause: "",
  reportedBy: "",
  resolvedDate: "",
  resolutionNotes: "",
};

export default function IncidentRegister() {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewingIncident, setViewingIncident] = useState<any>(null);
  const [form, setForm] = useState<IncidentFormData>(emptyForm);

  const { data: incidents = [], isLoading } = trpc.incident.list.useQuery();
  const utils = trpc.useUtils();

  const createMutation = trpc.incident.create.useMutation({
    onSuccess: () => {
      utils.incident.list.invalidate();
      setDialogOpen(false);
      setForm(emptyForm);
      toast.success("Incident reported successfully");
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.incident.update.useMutation({
    onSuccess: () => {
      utils.incident.list.invalidate();
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      toast.success("Incident updated");
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = trpc.incident.delete.useMutation({
    onSuccess: () => {
      utils.incident.list.invalidate();
      toast.success("Incident deleted");
    },
    onError: (err) => toast.error(err.message),
  });

  const filtered = useMemo(() => {
    return incidents.filter((inc) => {
      const matchSearch =
        !search ||
        inc.title.toLowerCase().includes(search.toLowerCase()) ||
        (inc.driverName ?? "").toLowerCase().includes(search.toLowerCase()) ||
        (inc.vehicleRego ?? "").toLowerCase().includes(search.toLowerCase()) ||
        (inc.location ?? "").toLowerCase().includes(search.toLowerCase());
      const matchType = filterType === "all" || inc.incidentType === filterType;
      const matchStatus = filterStatus === "all" || inc.incidentStatus === filterStatus;
      return matchSearch && matchType && matchStatus;
    });
  }, [incidents, search, filterType, filterStatus]);

  const stats = useMemo(() => {
    const open = incidents.filter((i) => i.incidentStatus === "open").length;
    const investigating = incidents.filter((i) => i.incidentStatus === "investigating").length;
    const critical = incidents.filter((i) => i.severity === "critical" && i.incidentStatus !== "closed").length;
    return { total: incidents.length, open, investigating, critical };
  }, [incidents]);

  function handleSubmit() {
    if (!form.title.trim() || !form.incidentDate) {
      toast.error("Title and date are required");
      return;
    }
    const payload: any = {
      title: form.title,
      incidentDate: form.incidentDate,
    };
    if (form.description) payload.description = form.description;
    if (form.incidentType) payload.incidentType = form.incidentType;
    if (form.severity) payload.severity = form.severity;
    if (form.incidentStatus) payload.incidentStatus = form.incidentStatus;
    if (form.incidentTime) payload.incidentTime = form.incidentTime;
    if (form.location) payload.location = form.location;
    if (form.driverName) payload.driverName = form.driverName;
    if (form.vehicleRego) payload.vehicleRego = form.vehicleRego;
    if (form.correctiveAction) payload.correctiveAction = form.correctiveAction;
    if (form.rootCause) payload.rootCause = form.rootCause;
    if (form.reportedBy) payload.reportedBy = form.reportedBy;
    if (form.resolvedDate) payload.resolvedDate = form.resolvedDate;
    if (form.resolutionNotes) payload.resolutionNotes = form.resolutionNotes;

    if (editingId) {
      updateMutation.mutate({ id: editingId, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function openEdit(inc: any) {
    setEditingId(inc.id);
    setForm({
      title: inc.title || "",
      description: inc.description || "",
      incidentType: inc.incidentType || "other",
      severity: inc.severity || "medium",
      incidentStatus: inc.incidentStatus || "open",
      incidentDate: inc.incidentDate || "",
      incidentTime: inc.incidentTime || "",
      location: inc.location || "",
      driverName: inc.driverName || "",
      vehicleRego: inc.vehicleRego || "",
      correctiveAction: inc.correctiveAction || "",
      rootCause: inc.rootCause || "",
      reportedBy: inc.reportedBy || "",
      resolvedDate: inc.resolvedDate || "",
      resolutionNotes: inc.resolutionNotes || "",
    });
    setDialogOpen(true);
  }

  function openView(inc: any) {
    setViewingIncident(inc);
    setViewDialogOpen(true);
  }

  const getSeverityBadge = (severity: string) => {
    const s = SEVERITY_LEVELS.find((l) => l.value === severity);
    return <Badge variant="secondary" className={s?.color ?? ""}>{s?.label ?? severity}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const s = STATUS_OPTIONS.find((o) => o.value === status);
    return <Badge variant="secondary" className={s?.color ?? ""}>{s?.label ?? status}</Badge>;
  };

  const getTypeLabel = (type: string) => {
    return INCIDENT_TYPES.find((t) => t.value === type)?.label ?? type;
  };

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-red-500" />
            Incident Register
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track safety incidents, near misses, and vehicle damage
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) { setEditingId(null); setForm(emptyForm); }
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" /> Report Incident
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Incident" : "Report New Incident"}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="col-span-2">
                <Label>Title *</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Brief description of incident" />
              </div>
              <div>
                <Label>Date *</Label>
                <Input type="date" value={form.incidentDate} onChange={(e) => setForm({ ...form, incidentDate: e.target.value })} />
              </div>
              <div>
                <Label>Time</Label>
                <Input type="time" value={form.incidentTime} onChange={(e) => setForm({ ...form, incidentTime: e.target.value })} />
              </div>
              <div>
                <Label>Type</Label>
                <Select value={form.incidentType} onValueChange={(v) => setForm({ ...form, incidentType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {INCIDENT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Severity</Label>
                <Select value={form.severity} onValueChange={(v) => setForm({ ...form, severity: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SEVERITY_LEVELS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.incidentStatus} onValueChange={(v) => setForm({ ...form, incidentStatus: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Location</Label>
                <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Where it happened" />
              </div>
              <div>
                <Label>Driver Name</Label>
                <Input value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} placeholder="Driver involved" />
              </div>
              <div>
                <Label>Vehicle Rego</Label>
                <Input value={form.vehicleRego} onChange={(e) => setForm({ ...form, vehicleRego: e.target.value })} placeholder="e.g. ABC123" />
              </div>
              <div>
                <Label>Reported By</Label>
                <Input value={form.reportedBy} onChange={(e) => setForm({ ...form, reportedBy: e.target.value })} placeholder="Who reported this" />
              </div>
              <div className="col-span-2">
                <Label>Description</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Detailed description of what happened" rows={3} />
              </div>
              <div className="col-span-2">
                <Label>Corrective Action</Label>
                <Textarea value={form.correctiveAction} onChange={(e) => setForm({ ...form, correctiveAction: e.target.value })} placeholder="Actions taken or planned" rows={2} />
              </div>
              <div className="col-span-2">
                <Label>Root Cause</Label>
                <Textarea value={form.rootCause} onChange={(e) => setForm({ ...form, rootCause: e.target.value })} placeholder="Root cause analysis" rows={2} />
              </div>
              {(form.incidentStatus === "resolved" || form.incidentStatus === "closed") && (
                <>
                  <div>
                    <Label>Resolved Date</Label>
                    <Input type="date" value={form.resolvedDate} onChange={(e) => setForm({ ...form, resolvedDate: e.target.value })} />
                  </div>
                  <div className="col-span-2">
                    <Label>Resolution Notes</Label>
                    <Textarea value={form.resolutionNotes} onChange={(e) => setForm({ ...form, resolutionNotes: e.target.value })} rows={2} />
                  </div>
                </>
              )}
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => { setDialogOpen(false); setEditingId(null); setForm(emptyForm); }}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
                {editingId ? "Update" : "Report Incident"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Total</p>
            <p className="text-2xl font-bold mt-1">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-red-500 uppercase tracking-wide">Open</p>
            <p className="text-2xl font-bold mt-1 text-red-600">{stats.open}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-yellow-600 uppercase tracking-wide">Investigating</p>
            <p className="text-2xl font-bold mt-1 text-yellow-600">{stats.investigating}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-red-600 uppercase tracking-wide">Critical</p>
            <p className="text-2xl font-bold mt-1 text-red-700">{stats.critical}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search incidents..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[180px]"><Filter className="w-3.5 h-3.5 mr-2" /><SelectValue placeholder="All Types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {INCIDENT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center text-muted-foreground">Loading incidents...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <AlertTriangle className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground">No incidents found</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Click "Report Incident" to log a new one</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((inc) => (
                  <TableRow key={inc.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openView(inc)}>
                    <TableCell className="text-sm whitespace-nowrap">{inc.incidentDate}</TableCell>
                    <TableCell className="font-medium text-sm max-w-[200px] truncate">{inc.title}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{getTypeLabel(inc.incidentType)}</TableCell>
                    <TableCell>{getSeverityBadge(inc.severity)}</TableCell>
                    <TableCell>{getStatusBadge(inc.incidentStatus)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{inc.driverName || "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{inc.vehicleRego || "—"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openView(inc)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(inc)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => {
                          if (confirm("Delete this incident?")) deleteMutation.mutate({ id: inc.id });
                        }}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Incident Details</DialogTitle>
          </DialogHeader>
          {viewingIncident && (
            <div className="space-y-4 mt-2">
              <div className="flex gap-2 flex-wrap">
                {getSeverityBadge(viewingIncident.severity)}
                {getStatusBadge(viewingIncident.incidentStatus)}
                <Badge variant="outline">{getTypeLabel(viewingIncident.incidentType)}</Badge>
              </div>
              <h3 className="text-lg font-semibold">{viewingIncident.title}</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Date:</span> {viewingIncident.incidentDate} {viewingIncident.incidentTime || ""}</div>
                <div><span className="text-muted-foreground">Location:</span> {viewingIncident.location || "—"}</div>
                <div><span className="text-muted-foreground">Driver:</span> {viewingIncident.driverName || "—"}</div>
                <div><span className="text-muted-foreground">Vehicle:</span> {viewingIncident.vehicleRego || "—"}</div>
                <div><span className="text-muted-foreground">Reported By:</span> {viewingIncident.reportedBy || "—"}</div>
              </div>
              {viewingIncident.description && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Description</p>
                  <p className="text-sm bg-muted/50 rounded-lg p-3">{viewingIncident.description}</p>
                </div>
              )}
              {viewingIncident.correctiveAction && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Corrective Action</p>
                  <p className="text-sm bg-muted/50 rounded-lg p-3">{viewingIncident.correctiveAction}</p>
                </div>
              )}
              {viewingIncident.rootCause && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Root Cause</p>
                  <p className="text-sm bg-muted/50 rounded-lg p-3">{viewingIncident.rootCause}</p>
                </div>
              )}
              {viewingIncident.resolutionNotes && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Resolution Notes</p>
                  <p className="text-sm bg-muted/50 rounded-lg p-3">{viewingIncident.resolutionNotes}</p>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => { setViewDialogOpen(false); openEdit(viewingIncident); }}>
                  <Pencil className="w-4 h-4 mr-2" /> Edit
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
