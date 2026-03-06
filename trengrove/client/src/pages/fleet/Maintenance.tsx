import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Wrench, Plus, Search, Calendar, DollarSign, Truck, Filter,
} from "lucide-react";
import { toast } from "sonner";

const TYPE_LABELS: Record<string, string> = {
  scheduled_service: "Scheduled Service",
  repair: "Repair",
  inspection: "Inspection",
  cof_wof: "COF / WOF",
  tyre_replacement: "Tyre Replacement",
  brake_service: "Brake Service",
  electrical: "Electrical",
  body_work: "Body Work",
  other: "Other",
};

const STATUS_COLORS: Record<string, string> = {
  completed: "bg-emerald-100 text-emerald-800",
  scheduled: "bg-blue-100 text-blue-800",
  in_progress: "bg-amber-100 text-amber-800",
  cancelled: "bg-slate-100 text-slate-600",
};

export default function Maintenance() {
  
  const utils = trpc.useUtils();
  const { data: records = [], isLoading } = trpc.maintenance.list.useQuery();
  const createMutation = trpc.maintenance.create.useMutation({
    onSuccess: () => { utils.maintenance.list.invalidate(); setOpen(false); resetForm(); toast.success("Record created"); },
  });
  const deleteMutation = trpc.maintenance.delete.useMutation({
    onSuccess: () => { utils.maintenance.list.invalidate(); toast.success("Record deleted"); },
  });

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const [form, setForm] = useState({
    vehicleName: "", maintenanceType: "scheduled_service" as string,
    description: "", provider: "", invoiceNumber: "",
    serviceDate: new Date().toISOString().slice(0, 10),
    nextServiceDue: "", odometerReading: "", cost: "",
    maintenanceStatus: "completed" as string, notes: "",
  });

  function resetForm() {
    setForm({
      vehicleName: "", maintenanceType: "scheduled_service",
      description: "", provider: "", invoiceNumber: "",
      serviceDate: new Date().toISOString().slice(0, 10),
      nextServiceDue: "", odometerReading: "", cost: "",
      maintenanceStatus: "completed", notes: "",
    });
  }

  function handleSubmit() {
    if (!form.vehicleName || !form.serviceDate) return;
    createMutation.mutate({
      vehicleName: form.vehicleName,
      maintenanceType: form.maintenanceType as any,
      description: form.description || undefined,
      provider: form.provider || undefined,
      invoiceNumber: form.invoiceNumber || undefined,
      serviceDate: form.serviceDate,
      nextServiceDue: form.nextServiceDue || undefined,
      odometerReading: form.odometerReading ? Number(form.odometerReading) : undefined,
      cost: form.cost ? Number(form.cost) : undefined,
      maintenanceStatus: form.maintenanceStatus as any,
      notes: form.notes || undefined,
    });
  }

  const filtered = useMemo(() => {
    return records.filter((r: any) => {
      const matchesSearch = !search ||
        r.vehicleName?.toLowerCase().includes(search.toLowerCase()) ||
        r.provider?.toLowerCase().includes(search.toLowerCase()) ||
        r.description?.toLowerCase().includes(search.toLowerCase());
      const matchesType = filterType === "all" || r.maintenanceType === filterType;
      const matchesStatus = filterStatus === "all" || r.maintenanceStatus === filterStatus;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [records, search, filterType, filterStatus]);

  const totalCost = useMemo(() => filtered.reduce((sum: number, r: any) => sum + (r.cost || 0), 0), [filtered]);
  const scheduledCount = records.filter((r: any) => r.maintenanceStatus === "scheduled").length;
  const completedCount = records.filter((r: any) => r.maintenanceStatus === "completed").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wrench className="w-6 h-6 text-blue-600" /> Maintenance
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Track vehicle servicing, repairs, and inspections</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> Add Record</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New Maintenance Record</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Vehicle *</Label>
                  <Input value={form.vehicleName} onChange={e => setForm(f => ({ ...f, vehicleName: e.target.value }))} placeholder="e.g. FWW266" />
                </div>
                <div>
                  <Label>Type</Label>
                  <Select value={form.maintenanceType} onValueChange={v => setForm(f => ({ ...f, maintenanceType: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(TYPE_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Description</Label>
                <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Work performed..." rows={2} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Service Date *</Label>
                  <Input type="date" value={form.serviceDate} onChange={e => setForm(f => ({ ...f, serviceDate: e.target.value }))} />
                </div>
                <div>
                  <Label>Next Service Due</Label>
                  <Input type="date" value={form.nextServiceDue} onChange={e => setForm(f => ({ ...f, nextServiceDue: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Provider</Label>
                  <Input value={form.provider} onChange={e => setForm(f => ({ ...f, provider: e.target.value }))} placeholder="Workshop name" />
                </div>
                <div>
                  <Label>Invoice #</Label>
                  <Input value={form.invoiceNumber} onChange={e => setForm(f => ({ ...f, invoiceNumber: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Cost (NZD)</Label>
                  <Input type="number" value={form.cost} onChange={e => setForm(f => ({ ...f, cost: e.target.value }))} placeholder="0.00" />
                </div>
                <div>
                  <Label>Odometer</Label>
                  <Input type="number" value={form.odometerReading} onChange={e => setForm(f => ({ ...f, odometerReading: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Status</Label>
                  <Select value={form.maintenanceStatus} onValueChange={v => setForm(f => ({ ...f, maintenanceStatus: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending || !form.vehicleName}>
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
              <div className="p-2 bg-blue-50 rounded-lg"><Wrench className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Total Records</p>
                <p className="text-xl font-bold">{records.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-50 rounded-lg"><Calendar className="w-5 h-5 text-amber-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Scheduled</p>
                <p className="text-xl font-bold">{scheduledCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-50 rounded-lg"><Truck className="w-5 h-5 text-emerald-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Completed</p>
                <p className="text-xl font-bold">{completedCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-50 rounded-lg"><DollarSign className="w-5 h-5 text-purple-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Total Cost</p>
                <p className="text-xl font-bold">${totalCost.toLocaleString("en-NZ", { minimumFractionDigits: 0 })}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search vehicle, provider..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[180px]"><Filter className="w-4 h-4 mr-2" /><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.entries(TYPE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading maintenance records...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Wrench className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No maintenance records found</p>
              <p className="text-xs mt-1">Add your first record to start tracking</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left p-3 font-medium">Vehicle</th>
                    <th className="text-left p-3 font-medium">Type</th>
                    <th className="text-left p-3 font-medium">Date</th>
                    <th className="text-left p-3 font-medium">Provider</th>
                    <th className="text-right p-3 font-medium">Cost</th>
                    <th className="text-left p-3 font-medium">Status</th>
                    <th className="text-right p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r: any) => (
                    <tr key={r.id} className="border-b hover:bg-muted/20 transition-colors">
                      <td className="p-3 font-medium">{r.vehicleName}</td>
                      <td className="p-3">{TYPE_LABELS[r.maintenanceType] || r.maintenanceType}</td>
                      <td className="p-3 text-muted-foreground">{r.serviceDate}</td>
                      <td className="p-3 text-muted-foreground">{r.provider || "—"}</td>
                      <td className="p-3 text-right font-mono">{r.cost ? `$${r.cost.toFixed(2)}` : "—"}</td>
                      <td className="p-3">
                        <Badge variant="outline" className={STATUS_COLORS[r.maintenanceStatus] || ""}>
                          {r.maintenanceStatus?.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          variant="ghost" size="sm"
                          className="text-red-500 hover:text-red-700"
                          onClick={() => { if (confirm("Delete this record?")) deleteMutation.mutate({ id: r.id }); }}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
