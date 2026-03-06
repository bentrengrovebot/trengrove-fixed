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
  ClipboardCheck, Plus, Search, CheckCircle2, AlertTriangle, XCircle,
} from "lucide-react";
import { toast } from "sonner";

const CHECK_ITEMS_TEMPLATE = [
  "Tyres & Wheels", "Brakes", "Lights & Indicators", "Mirrors",
  "Windscreen & Wipers", "Horn", "Seatbelts", "Fluid Levels",
  "Exhaust System", "Coupling / Trailer", "Fire Extinguisher",
  "First Aid Kit", "Load Security", "Body / Chassis Damage",
];

const RESULT_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  pass: { label: "Pass", color: "bg-emerald-100 text-emerald-800", icon: CheckCircle2 },
  fail: { label: "Fail", color: "bg-red-100 text-red-800", icon: XCircle },
  pass_with_defects: { label: "Pass (Defects)", color: "bg-amber-100 text-amber-800", icon: AlertTriangle },
};

const TYPE_LABELS: Record<string, string> = {
  pre_trip: "Pre-Trip",
  post_trip: "Post-Trip",
  weekly: "Weekly",
};

export default function TruckChecks() {
  
  const utils = trpc.useUtils();
  const { data: checks = [], isLoading } = trpc.truckCheck.list.useQuery();
  const createMutation = trpc.truckCheck.create.useMutation({
    onSuccess: () => { utils.truckCheck.list.invalidate(); setOpen(false); resetForm(); toast.success("Check recorded"); },
  });
  const deleteMutation = trpc.truckCheck.delete.useMutation({
    onSuccess: () => { utils.truckCheck.list.invalidate(); toast.success("Check deleted"); },
  });

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterResult, setFilterResult] = useState("all");
  const [viewCheck, setViewCheck] = useState<any>(null);

  const [form, setForm] = useState({
    driverId: 0, driverName: "", vehicleRego: "",
    checkDate: new Date().toISOString().slice(0, 10),
    checkType: "pre_trip" as string,
    odometerReading: "",
    checkResult: "pass" as string,
    defectsSummary: "", notes: "",
    checkItems: CHECK_ITEMS_TEMPLATE.map(item => ({ item, status: "ok" as string, notes: "" })),
  });

  function resetForm() {
    setForm({
      driverId: 0, driverName: "", vehicleRego: "",
      checkDate: new Date().toISOString().slice(0, 10),
      checkType: "pre_trip", odometerReading: "",
      checkResult: "pass", defectsSummary: "", notes: "",
      checkItems: CHECK_ITEMS_TEMPLATE.map(item => ({ item, status: "ok", notes: "" })),
    });
  }

  function updateCheckItem(idx: number, field: string, value: string) {
    setForm(f => {
      const items = [...f.checkItems];
      items[idx] = { ...items[idx], [field]: value };
      // Auto-determine result
      const hasDefects = items.some(i => i.status === "defect");
      const hasFail = items.some(i => i.status === "defect" && ["Brakes", "Tyres & Wheels", "Lights & Indicators", "Seatbelts"].includes(i.item));
      return {
        ...f,
        checkItems: items,
        checkResult: hasFail ? "fail" : hasDefects ? "pass_with_defects" : "pass",
      };
    });
  }

  function handleSubmit() {
    if (!form.driverName || !form.vehicleRego || !form.checkDate) return;
    const defects = form.checkItems.filter(i => i.status === "defect").map(i => i.item + (i.notes ? `: ${i.notes}` : "")).join("; ");
    createMutation.mutate({
      driverId: form.driverId || 1,
      driverName: form.driverName,
      vehicleRego: form.vehicleRego,
      checkDate: form.checkDate,
      checkType: form.checkType as any,
      odometerReading: form.odometerReading ? Number(form.odometerReading) : undefined,
      checkResult: form.checkResult as any,
      checkItems: form.checkItems,
      defectsSummary: defects || undefined,
      notes: form.notes || undefined,
    });
  }

  const filtered = useMemo(() => {
    return checks.filter((c: any) => {
      const matchesSearch = !search ||
        c.driverName?.toLowerCase().includes(search.toLowerCase()) ||
        c.vehicleRego?.toLowerCase().includes(search.toLowerCase());
      const matchesResult = filterResult === "all" || c.checkResult === filterResult;
      return matchesSearch && matchesResult;
    });
  }, [checks, search, filterResult]);

  const passCount = checks.filter((c: any) => c.checkResult === "pass").length;
  const failCount = checks.filter((c: any) => c.checkResult === "fail").length;
  const defectCount = checks.filter((c: any) => c.checkResult === "pass_with_defects").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6 text-indigo-600" /> Truck Checks
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Pre-trip inspections and vehicle safety checks</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> New Check</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New Truck Check</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Driver Name *</Label>
                  <Input value={form.driverName} onChange={e => setForm(f => ({ ...f, driverName: e.target.value }))} placeholder="Driver name" />
                </div>
                <div>
                  <Label>Vehicle Rego *</Label>
                  <Input value={form.vehicleRego} onChange={e => setForm(f => ({ ...f, vehicleRego: e.target.value }))} placeholder="e.g. FWW266" />
                </div>
                <div>
                  <Label>Check Type</Label>
                  <Select value={form.checkType} onValueChange={v => setForm(f => ({ ...f, checkType: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pre_trip">Pre-Trip</SelectItem>
                      <SelectItem value="post_trip">Post-Trip</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Date *</Label>
                  <Input type="date" value={form.checkDate} onChange={e => setForm(f => ({ ...f, checkDate: e.target.value }))} />
                </div>
                <div>
                  <Label>Odometer</Label>
                  <Input type="number" value={form.odometerReading} onChange={e => setForm(f => ({ ...f, odometerReading: e.target.value }))} />
                </div>
              </div>

              {/* Check items */}
              <div>
                <Label className="mb-2 block">Inspection Items</Label>
                <div className="border rounded-lg divide-y">
                  {form.checkItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-2 px-3">
                      <span className="flex-1 text-sm">{item.item}</span>
                      <div className="flex gap-1">
                        {["ok", "defect", "na"].map(s => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => updateCheckItem(idx, "status", s)}
                            className={`px-2 py-0.5 text-xs rounded-full border transition-colors ${
                              item.status === s
                                ? s === "ok" ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                                : s === "defect" ? "bg-red-100 text-red-800 border-red-300"
                                : "bg-slate-100 text-slate-600 border-slate-300"
                                : "bg-white text-muted-foreground border-muted hover:bg-muted/30"
                            }`}
                          >
                            {s === "ok" ? "OK" : s === "defect" ? "Defect" : "N/A"}
                          </button>
                        ))}
                      </div>
                      {item.status === "defect" && (
                        <Input
                          className="w-40 h-7 text-xs"
                          placeholder="Defect notes..."
                          value={item.notes}
                          onChange={e => updateCheckItem(idx, "notes", e.target.value)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Label>Result:</Label>
                {(() => {
                  const cfg = RESULT_CONFIG[form.checkResult];
                  const Icon = cfg?.icon;
                  return (
                    <Badge variant="outline" className={cfg?.color || ""}>
                      {Icon && <Icon className="w-3 h-3 mr-1" />}
                      {cfg?.label || form.checkResult}
                    </Badge>
                  );
                })()}
              </div>

              <div>
                <Label>Notes</Label>
                <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending || !form.driverName || !form.vehicleRego}>
                {createMutation.isPending ? "Saving..." : "Save Check"}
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
              <div className="p-2 bg-indigo-50 rounded-lg"><ClipboardCheck className="w-5 h-5 text-indigo-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Total Checks</p>
                <p className="text-xl font-bold">{checks.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-50 rounded-lg"><CheckCircle2 className="w-5 h-5 text-emerald-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Pass</p>
                <p className="text-xl font-bold text-emerald-600">{passCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-50 rounded-lg"><AlertTriangle className="w-5 h-5 text-amber-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Defects</p>
                <p className="text-xl font-bold text-amber-600">{defectCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-50 rounded-lg"><XCircle className="w-5 h-5 text-red-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Fail</p>
                <p className="text-xl font-bold text-red-600">{failCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search driver, vehicle..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={filterResult} onValueChange={setFilterResult}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Result" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Results</SelectItem>
            <SelectItem value="pass">Pass</SelectItem>
            <SelectItem value="pass_with_defects">Pass (Defects)</SelectItem>
            <SelectItem value="fail">Fail</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading truck checks...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <ClipboardCheck className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No truck checks found</p>
              <p className="text-xs mt-1">Record your first inspection to start tracking</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left p-3 font-medium">Date</th>
                    <th className="text-left p-3 font-medium">Driver</th>
                    <th className="text-left p-3 font-medium">Vehicle</th>
                    <th className="text-left p-3 font-medium">Type</th>
                    <th className="text-left p-3 font-medium">Result</th>
                    <th className="text-left p-3 font-medium">Defects</th>
                    <th className="text-right p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c: any) => {
                    const cfg = RESULT_CONFIG[c.checkResult] || {};
                    const Icon = cfg.icon;
                    return (
                      <tr key={c.id} className="border-b hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => setViewCheck(c)}>
                        <td className="p-3 text-muted-foreground">{c.checkDate}</td>
                        <td className="p-3 font-medium">{c.driverName}</td>
                        <td className="p-3">{c.vehicleRego}</td>
                        <td className="p-3">
                          <Badge variant="outline">{TYPE_LABELS[c.checkType] || c.checkType}</Badge>
                        </td>
                        <td className="p-3">
                          <Badge variant="outline" className={cfg.color || ""}>
                            {Icon && <Icon className="w-3 h-3 mr-1" />}
                            {cfg.label || c.checkResult}
                          </Badge>
                        </td>
                        <td className="p-3 text-muted-foreground text-xs max-w-[200px] truncate">{c.defectsSummary || "—"}</td>
                        <td className="p-3 text-right" onClick={e => e.stopPropagation()}>
                          <Button
                            variant="ghost" size="sm"
                            className="text-red-500 hover:text-red-700"
                            onClick={() => { if (confirm("Delete this check?")) deleteMutation.mutate({ id: c.id }); }}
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

      {/* View Check Dialog */}
      <Dialog open={!!viewCheck} onOpenChange={() => setViewCheck(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Check Details — {viewCheck?.vehicleRego}</DialogTitle>
          </DialogHeader>
          {viewCheck && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-muted-foreground">Driver:</span> {viewCheck.driverName}</div>
                <div><span className="text-muted-foreground">Date:</span> {viewCheck.checkDate}</div>
                <div><span className="text-muted-foreground">Type:</span> {TYPE_LABELS[viewCheck.checkType]}</div>
                <div><span className="text-muted-foreground">Odometer:</span> {viewCheck.odometerReading || "—"}</div>
              </div>
              {Array.isArray(viewCheck.checkItems) && (
                <div className="border rounded-lg divide-y">
                  {viewCheck.checkItems.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-2 px-3">
                      <span>{item.item}</span>
                      <Badge variant="outline" className={
                        item.status === "ok" ? "bg-emerald-50 text-emerald-700" :
                        item.status === "defect" ? "bg-red-50 text-red-700" :
                        "bg-slate-50 text-slate-500"
                      }>
                        {item.status === "ok" ? "OK" : item.status === "defect" ? "Defect" : "N/A"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
              {viewCheck.defectsSummary && (
                <div>
                  <Label className="text-muted-foreground">Defects:</Label>
                  <p className="mt-1">{viewCheck.defectsSummary}</p>
                </div>
              )}
              {viewCheck.notes && (
                <div>
                  <Label className="text-muted-foreground">Notes:</Label>
                  <p className="mt-1">{viewCheck.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
