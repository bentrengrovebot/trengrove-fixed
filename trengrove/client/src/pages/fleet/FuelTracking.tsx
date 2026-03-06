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
  Fuel, Plus, Search, Droplets, DollarSign, TrendingUp, Gauge,
} from "lucide-react";
import { toast } from "sonner";

const FUEL_TYPE_LABELS: Record<string, string> = {
  diesel: "Diesel",
  petrol: "Petrol",
  adblue: "AdBlue",
  other: "Other",
};

export default function FuelTracking() {
  
  const utils = trpc.useUtils();
  const { data: records = [], isLoading } = trpc.fuel.list.useQuery();
  const createMutation = trpc.fuel.create.useMutation({
    onSuccess: () => { utils.fuel.list.invalidate(); setOpen(false); resetForm(); toast.success("Fuel record added"); },
  });
  const deleteMutation = trpc.fuel.delete.useMutation({
    onSuccess: () => { utils.fuel.list.invalidate(); toast.success("Record deleted"); },
  });

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");

  const [form, setForm] = useState({
    vehicleRego: "", fillDate: new Date().toISOString().slice(0, 10),
    litres: "", costPerLitre: "", totalCost: "",
    odometerReading: "", station: "",
    fuelType: "diesel" as string, notes: "",
  });

  function resetForm() {
    setForm({
      vehicleRego: "", fillDate: new Date().toISOString().slice(0, 10),
      litres: "", costPerLitre: "", totalCost: "",
      odometerReading: "", station: "",
      fuelType: "diesel", notes: "",
    });
  }

  // Auto-calculate total cost
  function updateLitresOrCPL(field: "litres" | "costPerLitre", value: string) {
    setForm(f => {
      const updated = { ...f, [field]: value };
      const l = parseFloat(field === "litres" ? value : f.litres);
      const c = parseFloat(field === "costPerLitre" ? value : f.costPerLitre);
      if (!isNaN(l) && !isNaN(c)) {
        updated.totalCost = (l * c).toFixed(2);
      }
      return updated;
    });
  }

  function handleSubmit() {
    if (!form.vehicleRego || !form.fillDate || !form.litres || !form.totalCost) return;
    createMutation.mutate({
      vehicleRego: form.vehicleRego,
      fillDate: form.fillDate,
      litres: Number(form.litres),
      costPerLitre: form.costPerLitre ? Number(form.costPerLitre) : undefined,
      totalCost: Number(form.totalCost),
      odometerReading: form.odometerReading ? Number(form.odometerReading) : undefined,
      station: form.station || undefined,
      fuelType: form.fuelType as any,
      notes: form.notes || undefined,
    });
  }

  const filtered = useMemo(() => {
    return records.filter((r: any) => {
      const matchesSearch = !search ||
        r.vehicleRego?.toLowerCase().includes(search.toLowerCase()) ||
        r.station?.toLowerCase().includes(search.toLowerCase());
      const matchesType = filterType === "all" || r.fuelType === filterType;
      return matchesSearch && matchesType;
    });
  }, [records, search, filterType]);

  const totalLitres = useMemo(() => filtered.reduce((sum: number, r: any) => sum + (r.litres || 0), 0), [filtered]);
  const totalSpend = useMemo(() => filtered.reduce((sum: number, r: any) => sum + (r.totalCost || 0), 0), [filtered]);
  const avgCPL = totalLitres > 0 ? totalSpend / totalLitres : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Fuel className="w-6 h-6 text-amber-600" /> Fuel Tracking
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Track fuel purchases, consumption, and costs per vehicle</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> Add Fill-Up</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>New Fuel Record</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Vehicle Rego *</Label>
                  <Input value={form.vehicleRego} onChange={e => setForm(f => ({ ...f, vehicleRego: e.target.value }))} placeholder="e.g. FWW266" />
                </div>
                <div>
                  <Label>Fuel Type</Label>
                  <Select value={form.fuelType} onValueChange={v => setForm(f => ({ ...f, fuelType: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(FUEL_TYPE_LABELS).map(([k, v]) => (
                        <SelectItem key={k} value={k}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Fill Date *</Label>
                <Input type="date" value={form.fillDate} onChange={e => setForm(f => ({ ...f, fillDate: e.target.value }))} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Litres *</Label>
                  <Input type="number" step="0.1" value={form.litres} onChange={e => updateLitresOrCPL("litres", e.target.value)} placeholder="0.0" />
                </div>
                <div>
                  <Label>$/Litre</Label>
                  <Input type="number" step="0.001" value={form.costPerLitre} onChange={e => updateLitresOrCPL("costPerLitre", e.target.value)} placeholder="0.000" />
                </div>
                <div>
                  <Label>Total Cost *</Label>
                  <Input type="number" step="0.01" value={form.totalCost} onChange={e => setForm(f => ({ ...f, totalCost: e.target.value }))} placeholder="0.00" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Odometer</Label>
                  <Input type="number" value={form.odometerReading} onChange={e => setForm(f => ({ ...f, odometerReading: e.target.value }))} />
                </div>
                <div>
                  <Label>Station</Label>
                  <Input value={form.station} onChange={e => setForm(f => ({ ...f, station: e.target.value }))} placeholder="Z, BP, etc." />
                </div>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending || !form.vehicleRego || !form.litres || !form.totalCost}>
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
              <div className="p-2 bg-amber-50 rounded-lg"><Fuel className="w-5 h-5 text-amber-600" /></div>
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
              <div className="p-2 bg-blue-50 rounded-lg"><Droplets className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Total Litres</p>
                <p className="text-xl font-bold">{totalLitres.toLocaleString("en-NZ", { maximumFractionDigits: 0 })}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-50 rounded-lg"><DollarSign className="w-5 h-5 text-emerald-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Total Spend</p>
                <p className="text-xl font-bold">${totalSpend.toLocaleString("en-NZ", { minimumFractionDigits: 0 })}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-50 rounded-lg"><TrendingUp className="w-5 h-5 text-purple-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Avg $/Litre</p>
                <p className="text-xl font-bold">${avgCPL.toFixed(3)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search vehicle, station..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[160px]"><Gauge className="w-4 h-4 mr-2" /><SelectValue placeholder="Fuel Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.entries(FUEL_TYPE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading fuel records...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Fuel className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No fuel records found</p>
              <p className="text-xs mt-1">Add your first fill-up to start tracking</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left p-3 font-medium">Vehicle</th>
                    <th className="text-left p-3 font-medium">Date</th>
                    <th className="text-left p-3 font-medium">Type</th>
                    <th className="text-right p-3 font-medium">Litres</th>
                    <th className="text-right p-3 font-medium">$/L</th>
                    <th className="text-right p-3 font-medium">Total</th>
                    <th className="text-left p-3 font-medium">Station</th>
                    <th className="text-right p-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r: any) => (
                    <tr key={r.id} className="border-b hover:bg-muted/20 transition-colors">
                      <td className="p-3 font-medium">{r.vehicleRego}</td>
                      <td className="p-3 text-muted-foreground">{r.fillDate}</td>
                      <td className="p-3">
                        <Badge variant="outline" className="bg-amber-50 text-amber-800">
                          {FUEL_TYPE_LABELS[r.fuelType] || r.fuelType}
                        </Badge>
                      </td>
                      <td className="p-3 text-right font-mono">{r.litres?.toFixed(1)}</td>
                      <td className="p-3 text-right font-mono text-muted-foreground">{r.costPerLitre ? `$${r.costPerLitre.toFixed(3)}` : "—"}</td>
                      <td className="p-3 text-right font-mono font-medium">${r.totalCost?.toFixed(2)}</td>
                      <td className="p-3 text-muted-foreground">{r.station || "—"}</td>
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
