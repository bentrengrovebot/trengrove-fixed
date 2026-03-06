/**
 * DriverManagement — Admin page for managing drivers, shifts, and time-off.
 * Accessible from the dashboard sidebar under Workforce.
 * Includes Connecteam integration for syncing employee data.
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Users,
  Plus,
  Edit,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  UserPlus,
  Shield,
  Copy,
  KeyRound,
  RefreshCw,
  Link2,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

// ---- Add Driver Dialog ----
function AddDriverDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [hiTrakName, setHiTrakName] = useState("");
  const [defaultVehicle, setDefaultVehicle] = useState("");
  const [employmentType, setEmploymentType] = useState("full-time");
  const [hourlyRate, setHourlyRate] = useState("28.50");

  const utils = trpc.useUtils();

  const createMutation = trpc.driver.admin.createDriver.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        utils.driver.admin.listDrivers.invalidate();
        onOpenChange(false);
        toast.success(`Driver "${name}" created with PIN ${pin}`);
        // Reset form
        setName("");
        setPin("");
        setPhone("");
        setEmail("");
        setHiTrakName("");
        setDefaultVehicle("");
        setEmploymentType("full-time");
        setHourlyRate("28.50");
      } else {
        toast.error(result.error || "Failed to create driver");
      }
    },
    onError: (err) => toast.error(err.message),
  });

  const generatePin = () => {
    const pin = Math.floor(1000 + Math.random() * 9000).toString();
    setPin(pin);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            Add New Driver
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2 col-span-2">
              <Label>Full Name *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jake Campbell" />
            </div>
            <div className="space-y-2">
              <Label>PIN (4 digits) *</Label>
              <div className="flex gap-2">
                <Input
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="1234"
                  maxLength={4}
                  className="font-mono"
                />
                <Button type="button" variant="outline" size="sm" onClick={generatePin} title="Generate random PIN">
                  <Shield className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Employment Type</Label>
              <Select value={employmentType} onValueChange={setEmploymentType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full-time">Full-time</SelectItem>
                  <SelectItem value="part-time">Part-time</SelectItem>
                  <SelectItem value="casual">Casual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="021 123 4567" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jake@email.com" type="email" />
            </div>
            <div className="space-y-2">
              <Label>HiTrak Name</Label>
              <Input value={hiTrakName} onChange={(e) => setHiTrakName(e.target.value)} placeholder="Same as name if blank" />
            </div>
            <div className="space-y-2">
              <Label>Default Vehicle</Label>
              <Input value={defaultVehicle} onChange={(e) => setDefaultVehicle(e.target.value)} placeholder="e.g. KHR844" />
            </div>
            <div className="space-y-2">
              <Label>Hourly Rate ($)</Label>
              <Input value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} type="number" step="0.50" min="0" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={() =>
              createMutation.mutate({
                name,
                pin,
                phone: phone || undefined,
                email: email || undefined,
                hiTrakName: hiTrakName || undefined,
                defaultVehicle: defaultVehicle || undefined,
                employmentType: employmentType as "full-time" | "part-time" | "casual",
                hourlyRate: parseFloat(hourlyRate) || undefined,
              })
            }
            disabled={!name || pin.length !== 4 || createMutation.isPending}
          >
            {createMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Create Driver
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---- Reset PIN Dialog ----
function ResetPinDialog({
  open,
  onOpenChange,
  driver,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  driver: { id: number; name: string } | null;
}) {
  const [newPin, setNewPin] = useState("");
  const utils = trpc.useUtils();

  const updateMutation = trpc.driver.admin.updateDriver.useMutation({
    onSuccess: () => {
      utils.driver.admin.listDrivers.invalidate();
      onOpenChange(false);
      toast.success(`PIN for "${driver?.name}" has been reset to ${newPin}`);
      setNewPin("");
    },
    onError: (err) => toast.error(err.message),
  });

  const generatePin = () => {
    setNewPin(Math.floor(1000 + Math.random() * 9000).toString());
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) setNewPin(""); onOpenChange(v); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="w-5 h-5" />
            Reset PIN — {driver?.name}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <Label>New 4-digit PIN</Label>
          <div className="flex gap-2">
            <Input
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="1234"
              maxLength={4}
              className="font-mono text-lg tracking-widest text-center"
            />
            <Button type="button" variant="outline" size="sm" onClick={generatePin}>
              <Shield className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={() => {
              if (driver) updateMutation.mutate({ id: driver.id, pin: newPin });
            }}
            disabled={newPin.length !== 4 || updateMutation.isPending}
          >
            {updateMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Reset PIN
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---- Connecteam Sync Dialog ----
function ConnecteamSyncDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [step, setStep] = useState<"preview" | "syncing" | "done">("preview");
  const [syncResult, setSyncResult] = useState<{ created: number; updated: number; skipped: number } | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const utils = trpc.useUtils();

  const { data: preview, isLoading: previewLoading, error: previewError } =
    trpc.driver.admin.connecteamPreview.useQuery(undefined, {
      enabled: open,
    });

  const syncMutation = trpc.driver.admin.connecteamSync.useMutation({
    onSuccess: (result) => {
      if (result.success) {
        setSyncResult({ created: result.created, updated: result.updated, skipped: result.skipped });
        setStep("done");
        utils.driver.admin.listDrivers.invalidate();
        toast.success(`Sync complete: ${result.created} created, ${result.updated} updated`);
      } else {
        toast.error(result.error || "Sync failed");
        setStep("preview");
      }
    },
    onError: (err) => {
      toast.error(err.message);
      setStep("preview");
    },
  });

  const handleSync = () => {
    if (selectedIds.size === 0) {
      toast.error("Select at least one user to sync");
      return;
    }
    setStep("syncing");
    syncMutation.mutate({ selectedUserIds: Array.from(selectedIds) });
  };

  const handleClose = () => {
    setStep("preview");
    setSyncResult(null);
    setSelectedIds(new Set());
    onOpenChange(false);
  };

  const users = preview?.users || [];
  const newUsers = users.filter((u) => u.matchType === "new");
  const matchedUsers = users.filter((u) => u.matchType !== "new");

  const toggleUser = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === users.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(users.map((u) => u.connecteamUserId!).filter(Boolean)));
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="w-5 h-5" />
            Sync from Connecteam
          </DialogTitle>
        </DialogHeader>

        {step === "preview" && (
          <>
            {previewLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary mr-2" />
                <span className="text-sm text-muted-foreground">Fetching Connecteam users...</span>
              </div>
            ) : previewError || preview?.error ? (
              <div className="py-8 text-center">
                <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" />
                <p className="text-sm text-destructive font-medium">Failed to fetch Connecteam users</p>
                <p className="text-xs text-muted-foreground mt-1">{preview?.error || previewError?.message}</p>
              </div>
            ) : users.length === 0 ? (
              <div className="py-8 text-center">
                <Users className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No active users found in Connecteam</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {/* Summary */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-muted/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-foreground">{users.length}</p>
                    <p className="text-xs text-muted-foreground">Total Users</p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-green-700">{newUsers.length}</p>
                    <p className="text-xs text-green-600">New Drivers</p>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-blue-700">{matchedUsers.length}</p>
                    <p className="text-xs text-blue-600">Existing Match</p>
                  </div>
                </div>

                {/* Select hint */}
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Select the people you want to import as drivers ({selectedIds.size} selected)
                  </p>
                  <Button variant="ghost" size="sm" className="text-xs h-7" onClick={toggleAll}>
                    {selectedIds.size === users.length ? "Deselect All" : "Select All"}
                  </Button>
                </div>

                {/* User list with checkboxes */}
                <div className="border border-border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="w-10 px-3 py-2">
                          <input
                            type="checkbox"
                            checked={selectedIds.size === users.length && users.length > 0}
                            onChange={toggleAll}
                            className="rounded border-border"
                          />
                        </th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Name</th>
                        <th className="text-left px-3 py-2 font-medium text-muted-foreground">Phone</th>
                        <th className="text-center px-3 py-2 font-medium text-muted-foreground">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {users.map((u) => {
                        const uid = u.connecteamUserId ?? 0;
                        const isChecked = selectedIds.has(uid);
                        return (
                          <tr
                            key={uid}
                            className={`cursor-pointer transition-colors ${
                              isChecked ? "bg-primary/5" : "hover:bg-muted/30"
                            }`}
                            onClick={() => toggleUser(uid)}
                          >
                            <td className="px-3 py-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleUser(uid)}
                                onClick={(e) => e.stopPropagation()}
                                className="rounded border-border"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <p className="font-medium text-foreground">{u.name}</p>
                              {u.email && <p className="text-[10px] text-muted-foreground truncate max-w-[160px]">{u.email}</p>}
                            </td>
                            <td className="px-3 py-2 text-muted-foreground text-xs">{u.phone || "\u2014"}</td>
                            <td className="px-3 py-2 text-center">
                              {u.matchType === "new" ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-100 text-green-700">
                                  <UserPlus className="w-3 h-3" />
                                  New
                                </span>
                              ) : u.matchType === "connecteam_id" ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700">
                                  <Link2 className="w-3 h-3" />
                                  Linked
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-700">
                                  <UserCheck className="w-3 h-3" />
                                  Match
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <p className="text-xs text-muted-foreground">
                  <strong>New</strong> users will be created as drivers with a random PIN.{" "}
                  <strong>Linked/Match</strong> users will have their phone and email updated.
                </p>
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button variant="outline" onClick={handleClose}>Cancel</Button>
              <Button
                onClick={handleSync}
                disabled={selectedIds.size === 0 || previewLoading}
                className="gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Sync {selectedIds.size} Selected
              </Button>
            </DialogFooter>
          </>
        )}

        {step === "syncing" && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
            <p className="text-sm font-medium text-foreground">Syncing {selectedIds.size} selected users...</p>
            <p className="text-xs text-muted-foreground mt-1">Creating and updating driver profiles</p>
          </div>
        )}

        {step === "done" && syncResult && (
          <>
            <div className="flex flex-col items-center justify-center py-8">
              <CheckCircle className="w-12 h-12 text-green-500 mb-4" />
              <p className="text-lg font-semibold text-foreground mb-4">Sync Complete</p>
              <div className="grid grid-cols-3 gap-4 w-full max-w-xs">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">{syncResult.created}</p>
                  <p className="text-xs text-muted-foreground">Created</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">{syncResult.updated}</p>
                  <p className="text-xs text-muted-foreground">Updated</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-slate-400">{syncResult.skipped}</p>
                  <p className="text-xs text-muted-foreground">Skipped</p>
                </div>
              </div>
              {syncResult.created > 0 && (
                <p className="text-xs text-muted-foreground mt-4 text-center">
                  New drivers have been assigned random PINs. You can reset them from the driver list.
                </p>
              )}
            </div>
            <DialogFooter>
              <Button onClick={handleClose}>Done</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ---- Main Page ----
export default function DriverManagement() {
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [showConnecteamSync, setShowConnecteamSync] = useState(false);
  const [activeTab, setActiveTab] = useState("drivers");
  const [resetPinDriver, setResetPinDriver] = useState<{ id: number; name: string } | null>(null);

  const { data: driversList, isLoading: driversLoading } = trpc.driver.admin.listDrivers.useQuery();
  const { data: pendingRequests, isLoading: requestsLoading } = trpc.driver.admin.getPendingRequests.useQuery();
  const { data: ctStatus } = trpc.driver.admin.connecteamStatus.useQuery();

  const utils = trpc.useUtils();

  const reviewMutation = trpc.driver.admin.reviewRequest.useMutation({
    onSuccess: () => {
      utils.driver.admin.getPendingRequests.invalidate();
      utils.driver.admin.getAllRequests.invalidate();
      toast.success("Request updated");
    },
    onError: (err) => toast.error(err.message),
  });

  const pendingCount = pendingRequests?.length || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Driver Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage drivers, view shifts, and approve time-off requests
          </p>
        </div>
        <div className="flex items-center gap-2">
          {ctStatus?.configured && (
            <Button variant="outline" onClick={() => setShowConnecteamSync(true)} className="gap-2">
              <RefreshCw className="w-4 h-4" />
              Sync Connecteam
            </Button>
          )}
          <Button onClick={() => setShowAddDriver(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Driver
          </Button>
        </div>
      </div>

      {/* Driver portal link */}
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-foreground">Driver Portal</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Share this link with drivers so they can clock in from their phones
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            navigator.clipboard.writeText(`${window.location.origin}/driver`);
            toast.success("Link copied to clipboard");
          }}
          className="gap-1.5"
        >
          <Copy className="w-3.5 h-3.5" />
          Copy Link
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="drivers" className="gap-1.5">
            <Users className="w-4 h-4" />
            Drivers
          </TabsTrigger>
          <TabsTrigger value="timeoff" className="gap-1.5 relative">
            <Clock className="w-4 h-4" />
            Time Off
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Drivers Tab */}
        <TabsContent value="drivers" className="mt-4">
          {driversLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : !driversList || driversList.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl">
              <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">No drivers added yet</p>
              <div className="flex items-center justify-center gap-2 mt-3">
                {ctStatus?.configured && (
                  <Button onClick={() => setShowConnecteamSync(true)} variant="outline" size="sm">
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Import from Connecteam
                  </Button>
                )}
                <Button onClick={() => setShowAddDriver(true)} variant="outline" size="sm">
                  <Plus className="w-4 h-4 mr-1" />
                  Add Manually
                </Button>
              </div>
            </div>
          ) : (
            <div className="border border-border rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Name</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">PIN</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden sm:table-cell">Vehicle</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Type</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Rate</th>
                    <th className="text-center px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-center px-4 py-3 font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {driversList.map((d) => (
                    <tr key={d.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div>
                          <span className="font-medium text-foreground">{d.name}</span>
                          {d.connecteamUserId && (
                            <span className="ml-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-blue-50 text-blue-600" title={`Connecteam ID: ${d.connecteamUserId}`}>
                              CT
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-muted-foreground">{d.pin}</td>
                      <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{d.defaultVehicle || "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground capitalize hidden md:table-cell">{d.employmentType?.replace("-", " ")}</td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">${d.hourlyRate?.toFixed(2)}/hr</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          d.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                        }`}>
                          {d.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setResetPinDriver({ id: d.id, name: d.name })}
                          className="gap-1 text-xs text-muted-foreground hover:text-foreground"
                          title="Reset PIN"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          Reset PIN
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        {/* Time Off Tab */}
        <TabsContent value="timeoff" className="mt-4">
          {requestsLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : !pendingRequests || pendingRequests.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl">
              <CheckCircle className="w-12 h-12 text-green-300 mx-auto mb-3" />
              <p className="text-muted-foreground">No pending requests</p>
              <p className="text-xs text-muted-foreground/60 mt-1">All time-off requests have been reviewed</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingRequests.map((item) => (
                <div key={item.request.id} className="bg-card border border-border rounded-xl p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-semibold text-foreground">{item.driverName}</p>
                      <p className="text-sm text-muted-foreground capitalize">
                        {item.request.leaveType} Leave
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      <Clock className="w-3 h-3" />
                      Pending
                    </span>
                  </div>
                  <p className="text-sm text-foreground mb-1">
                    {item.request.startDate} to {item.request.endDate}
                  </p>
                  {item.request.reason && (
                    <p className="text-xs text-muted-foreground mb-3">{item.request.reason}</p>
                  )}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-green-700 border-green-200 hover:bg-green-50"
                      onClick={() =>
                        reviewMutation.mutate({
                          requestId: item.request.id,
                          status: "approved",
                        })
                      }
                      disabled={reviewMutation.isPending}
                    >
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-red-700 border-red-200 hover:bg-red-50"
                      onClick={() =>
                        reviewMutation.mutate({
                          requestId: item.request.id,
                          status: "declined",
                        })
                      }
                      disabled={reviewMutation.isPending}
                    >
                      <XCircle className="w-4 h-4 mr-1" />
                      Decline
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <AddDriverDialog open={showAddDriver} onOpenChange={setShowAddDriver} />
      <ResetPinDialog
        open={!!resetPinDriver}
        onOpenChange={(v) => { if (!v) setResetPinDriver(null); }}
        driver={resetPinDriver}
      />
      <ConnecteamSyncDialog
        open={showConnecteamSync}
        onOpenChange={setShowConnecteamSync}
      />
    </div>
  );
}
