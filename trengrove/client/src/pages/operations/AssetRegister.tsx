/**
 * Asset Register — Trailers, forklifts, tools, safety equipment tracking
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  Package,
  Eye,
  Pencil,
  Trash2,
  Filter,
  AlertCircle,
} from "lucide-react";

const ASSET_TYPES = [
  { value: "trailer", label: "Trailer" },
  { value: "forklift", label: "Forklift" },
  { value: "pallet_jack", label: "Pallet Jack" },
  { value: "trolley", label: "Trolley" },
  { value: "straps_chains", label: "Straps & Chains" },
  { value: "gps_unit", label: "GPS Unit" },
  { value: "camera", label: "Camera" },
  { value: "tool", label: "Tool" },
  { value: "safety_equipment", label: "Safety Equipment" },
  { value: "other", label: "Other" },
];

const CONDITION_OPTIONS = [
  { value: "good", label: "Good", color: "bg-green-100 text-green-700" },
  { value: "fair", label: "Fair", color: "bg-yellow-100 text-yellow-700" },
  { value: "poor", label: "Poor", color: "bg-orange-100 text-orange-700" },
  { value: "out_of_service", label: "Out of Service", color: "bg-red-100 text-red-700" },
];

const STATUS_OPTIONS = [
  { value: "active", label: "Active", color: "bg-green-100 text-green-700" },
  { value: "maintenance", label: "Maintenance", color: "bg-yellow-100 text-yellow-700" },
  { value: "decommissioned", label: "Decommissioned", color: "bg-slate-100 text-slate-600" },
];

type AssetFormData = {
  name: string;
  assetType: string;
  serialNumber: string;
  condition: string;
  assignedTo: string;
  purchaseDate: string;
  purchaseCost: string;
  warrantyExpiry: string;
  nextServiceDue: string;
  cofExpiry: string;
  regoExpiry: string;
  notes: string;
  assetStatus: string;
};

const emptyForm: AssetFormData = {
  name: "",
  assetType: "other",
  serialNumber: "",
  condition: "good",
  assignedTo: "",
  purchaseDate: "",
  purchaseCost: "",
  warrantyExpiry: "",
  nextServiceDue: "",
  cofExpiry: "",
  regoExpiry: "",
  notes: "",
  assetStatus: "active",
};

export default function AssetRegister() {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewingAsset, setViewingAsset] = useState<any>(null);
  const [form, setForm] = useState<AssetFormData>(emptyForm);

  const { data: assets = [], isLoading } = trpc.asset.list.useQuery();
  const utils = trpc.useUtils();

  const createMutation = trpc.asset.create.useMutation({
    onSuccess: () => {
      utils.asset.list.invalidate();
      setDialogOpen(false);
      setForm(emptyForm);
      toast.success("Asset added successfully");
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.asset.update.useMutation({
    onSuccess: () => {
      utils.asset.list.invalidate();
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      toast.success("Asset updated");
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = trpc.asset.delete.useMutation({
    onSuccess: () => {
      utils.asset.list.invalidate();
      toast.success("Asset deleted");
    },
    onError: (err) => toast.error(err.message),
  });

  const filtered = useMemo(() => {
    return assets.filter((a) => {
      const matchSearch =
        !search ||
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        (a.serialNumber ?? "").toLowerCase().includes(search.toLowerCase()) ||
        (a.assignedTo ?? "").toLowerCase().includes(search.toLowerCase());
      const matchType = filterType === "all" || a.assetType === filterType;
      const matchStatus = filterStatus === "all" || a.assetStatus === filterStatus;
      return matchSearch && matchType && matchStatus;
    });
  }, [assets, search, filterType, filterStatus]);

  const stats = useMemo(() => {
    const active = assets.filter((a) => a.assetStatus === "active").length;
    const maintenance = assets.filter((a) => a.assetStatus === "maintenance").length;
    const today = new Date().toISOString().split("T")[0];
    const expiringSoon = assets.filter((a) => {
      const dates = [a.nextServiceDue, a.cofExpiry, a.regoExpiry, a.warrantyExpiry].filter(Boolean);
      return dates.some((d) => d && d <= today);
    }).length;
    return { total: assets.length, active, maintenance, expiringSoon };
  }, [assets]);

  function handleSubmit() {
    if (!form.name.trim()) {
      toast.error("Asset name is required");
      return;
    }
    const payload: any = {
      name: form.name,
    };
    if (form.assetType) payload.assetType = form.assetType;
    if (form.serialNumber) payload.serialNumber = form.serialNumber;
    if (form.condition) payload.condition = form.condition;
    if (form.assignedTo) payload.assignedTo = form.assignedTo;
    if (form.purchaseDate) payload.purchaseDate = form.purchaseDate;
    if (form.purchaseCost) payload.purchaseCost = parseFloat(form.purchaseCost);
    if (form.warrantyExpiry) payload.warrantyExpiry = form.warrantyExpiry;
    if (form.nextServiceDue) payload.nextServiceDue = form.nextServiceDue;
    if (form.cofExpiry) payload.cofExpiry = form.cofExpiry;
    if (form.regoExpiry) payload.regoExpiry = form.regoExpiry;
    if (form.notes) payload.notes = form.notes;
    if (form.assetStatus) payload.assetStatus = form.assetStatus;

    if (editingId) {
      updateMutation.mutate({ id: editingId, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  function openEdit(asset: any) {
    setEditingId(asset.id);
    setForm({
      name: asset.name || "",
      assetType: asset.assetType || "other",
      serialNumber: asset.serialNumber || "",
      condition: asset.condition || "good",
      assignedTo: asset.assignedTo || "",
      purchaseDate: asset.purchaseDate || "",
      purchaseCost: asset.purchaseCost?.toString() || "",
      warrantyExpiry: asset.warrantyExpiry || "",
      nextServiceDue: asset.nextServiceDue || "",
      cofExpiry: asset.cofExpiry || "",
      regoExpiry: asset.regoExpiry || "",
      notes: asset.notes || "",
      assetStatus: asset.assetStatus || "active",
    });
    setDialogOpen(true);
  }

  function openView(asset: any) {
    setViewingAsset(asset);
    setViewDialogOpen(true);
  }

  const getConditionBadge = (condition: string) => {
    const c = CONDITION_OPTIONS.find((o) => o.value === condition);
    return <Badge variant="secondary" className={c?.color ?? ""}>{c?.label ?? condition}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const s = STATUS_OPTIONS.find((o) => o.value === status);
    return <Badge variant="secondary" className={s?.color ?? ""}>{s?.label ?? status}</Badge>;
  };

  const getTypeLabel = (type: string) => {
    return ASSET_TYPES.find((t) => t.value === type)?.label ?? type;
  };

  const isExpired = (date: string | null) => {
    if (!date) return false;
    return date <= new Date().toISOString().split("T")[0];
  };

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Package className="w-6 h-6 text-blue-500" />
            Asset Register
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track trailers, equipment, tools, and safety gear
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) { setEditingId(null); setForm(emptyForm); }
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" /> Add Asset
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Asset" : "Add New Asset"}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="col-span-2">
                <Label>Name *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Asset name or identifier" />
              </div>
              <div>
                <Label>Type</Label>
                <Select value={form.assetType} onValueChange={(v) => setForm({ ...form, assetType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ASSET_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Serial / Rego Number</Label>
                <Input value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} placeholder="Serial or registration" />
              </div>
              <div>
                <Label>Condition</Label>
                <Select value={form.condition} onValueChange={(v) => setForm({ ...form, condition: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CONDITION_OPTIONS.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.assetStatus} onValueChange={(v) => setForm({ ...form, assetStatus: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Assigned To</Label>
                <Input value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} placeholder="Vehicle or location" />
              </div>
              <div>
                <Label>Purchase Date</Label>
                <Input type="date" value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} />
              </div>
              <div>
                <Label>Purchase Cost ($)</Label>
                <Input type="number" value={form.purchaseCost} onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })} placeholder="0.00" />
              </div>
              <div>
                <Label>Warranty Expiry</Label>
                <Input type="date" value={form.warrantyExpiry} onChange={(e) => setForm({ ...form, warrantyExpiry: e.target.value })} />
              </div>
              <div>
                <Label>Next Service Due</Label>
                <Input type="date" value={form.nextServiceDue} onChange={(e) => setForm({ ...form, nextServiceDue: e.target.value })} />
              </div>
              <div>
                <Label>COF Expiry</Label>
                <Input type="date" value={form.cofExpiry} onChange={(e) => setForm({ ...form, cofExpiry: e.target.value })} />
              </div>
              <div>
                <Label>Rego Expiry</Label>
                <Input type="date" value={form.regoExpiry} onChange={(e) => setForm({ ...form, regoExpiry: e.target.value })} />
              </div>
              <div className="col-span-2">
                <Label>Notes</Label>
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes" rows={3} />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => { setDialogOpen(false); setEditingId(null); setForm(emptyForm); }}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
                {editingId ? "Update" : "Add Asset"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Assets</p>
            <p className="text-2xl font-bold mt-1">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-green-600 uppercase tracking-wide">Active</p>
            <p className="text-2xl font-bold mt-1 text-green-600">{stats.active}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-yellow-600 uppercase tracking-wide">In Maintenance</p>
            <p className="text-2xl font-bold mt-1 text-yellow-600">{stats.maintenance}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-red-600 uppercase tracking-wide">Expired/Overdue</p>
            <p className="text-2xl font-bold mt-1 text-red-600">{stats.expiringSoon}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search assets..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[180px]"><Filter className="w-3.5 h-3.5 mr-2" /><SelectValue placeholder="All Types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {ASSET_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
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
            <div className="p-12 text-center text-muted-foreground">Loading assets...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <Package className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground">No assets found</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Click "Add Asset" to register equipment</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Serial/Rego</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Next Service</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((asset) => (
                  <TableRow key={asset.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openView(asset)}>
                    <TableCell className="font-medium text-sm">{asset.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{getTypeLabel(asset.assetType)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{asset.serialNumber || "—"}</TableCell>
                    <TableCell>{getConditionBadge(asset.condition)}</TableCell>
                    <TableCell>{getStatusBadge(asset.assetStatus)}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{asset.assignedTo || "—"}</TableCell>
                    <TableCell className="text-sm">
                      {asset.nextServiceDue ? (
                        <span className={isExpired(asset.nextServiceDue) ? "text-red-600 font-medium" : ""}>
                          {isExpired(asset.nextServiceDue) && <AlertCircle className="w-3.5 h-3.5 inline mr-1" />}
                          {asset.nextServiceDue}
                        </span>
                      ) : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openView(asset)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(asset)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => {
                          if (confirm("Delete this asset?")) deleteMutation.mutate({ id: asset.id });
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
            <DialogTitle>Asset Details</DialogTitle>
          </DialogHeader>
          {viewingAsset && (
            <div className="space-y-4 mt-2">
              <div className="flex gap-2 flex-wrap">
                {getConditionBadge(viewingAsset.condition)}
                {getStatusBadge(viewingAsset.assetStatus)}
                <Badge variant="outline">{getTypeLabel(viewingAsset.assetType)}</Badge>
              </div>
              <h3 className="text-lg font-semibold">{viewingAsset.name}</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Serial/Rego:</span> {viewingAsset.serialNumber || "—"}</div>
                <div><span className="text-muted-foreground">Assigned To:</span> {viewingAsset.assignedTo || "—"}</div>
                <div><span className="text-muted-foreground">Purchase Date:</span> {viewingAsset.purchaseDate || "—"}</div>
                <div><span className="text-muted-foreground">Purchase Cost:</span> {viewingAsset.purchaseCost ? `$${viewingAsset.purchaseCost.toLocaleString()}` : "—"}</div>
              </div>
              <div className="border-t pt-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Compliance Dates</p>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Warranty Expiry:</span>{" "}
                    <span className={isExpired(viewingAsset.warrantyExpiry) ? "text-red-600 font-medium" : ""}>
                      {viewingAsset.warrantyExpiry || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Next Service:</span>{" "}
                    <span className={isExpired(viewingAsset.nextServiceDue) ? "text-red-600 font-medium" : ""}>
                      {viewingAsset.nextServiceDue || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">COF Expiry:</span>{" "}
                    <span className={isExpired(viewingAsset.cofExpiry) ? "text-red-600 font-medium" : ""}>
                      {viewingAsset.cofExpiry || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Rego Expiry:</span>{" "}
                    <span className={isExpired(viewingAsset.regoExpiry) ? "text-red-600 font-medium" : ""}>
                      {viewingAsset.regoExpiry || "—"}
                    </span>
                  </div>
                </div>
              </div>
              {viewingAsset.notes && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Notes</p>
                  <p className="text-sm bg-muted/50 rounded-lg p-3">{viewingAsset.notes}</p>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => { setViewDialogOpen(false); openEdit(viewingAsset); }}>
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
