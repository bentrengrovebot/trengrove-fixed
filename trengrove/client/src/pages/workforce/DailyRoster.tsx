import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Save,
  Plus,
  Trash2,
  Truck,
  AlertTriangle,
  Clock,
  UserX,
  Users,
  CalendarDays,
  Loader2,
  GripVertical,
} from "lucide-react";
import { format, addDays, subDays, parseISO } from "date-fns";

// Helper to format date as YYYY-MM-DD
function toDateStr(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

// Helper to get NZ tomorrow as default
function getDefaultDate(): Date {
  const now = new Date();
  // Add 13 hours for NZ timezone offset, then add 1 day for tomorrow
  const nzNow = new Date(now.getTime() + 13 * 60 * 60 * 1000);
  const tomorrow = addDays(nzNow, 1);
  return tomorrow;
}

type Assignment = {
  driverId: number;
  driverName: string;
  offsiderId: number | null;
  offsiderName: string | null;
  department: string | null;
  truckId: number | null;
  truckRego: string | null;
  usedTruckRego: string | null;
  threeSeaterTruckRego: string | null;
  sortOrder: number;
  notes: string | null;
};

type DriverWithAvailability = {
  id: number;
  name: string;
  employmentType: string;
  isActive: number;
  isUnavailable: boolean;
  hasPendingTimeOff: boolean;
  timeOffType: string | null;
};

type TruckWithStatus = {
  id: number;
  registration: string;
  name: string | null;
  make: string | null;
  model: string | null;
  truckStatus: string;
  isOffRoad: boolean;
  offRoadReason: string | null;
};

export default function DailyRoster() {
  const [selectedDate, setSelectedDate] = useState<Date>(getDefaultDate);
  const dateStr = toDateStr(selectedDate);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [rosterNotes, setRosterNotes] = useState("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [copyDialogOpen, setCopyDialogOpen] = useState(false);

  // Fetch roster data for selected date
  const { data, isLoading, refetch } = trpc.roster.getByDate.useQuery(
    { date: dateStr }
  );

  // Track previous data to sync local state
  const prevDataRef = useRef<typeof data>(undefined);
  useEffect(() => {
    if (data && data !== prevDataRef.current) {
      prevDataRef.current = data;
      if (data.assignments.length > 0) {
        setAssignments(
          data.assignments.map((a: any) => ({
            driverId: a.driverId,
            driverName: a.driverName,
            offsiderId: a.offsiderId,
            offsiderName: a.offsiderName,
            department: a.department,
            truckId: a.truckId,
            truckRego: a.truckRego,
            usedTruckRego: a.usedTruckRego,
            threeSeaterTruckRego: a.threeSeaterTruckRego,
            sortOrder: a.sortOrder,
            notes: a.notes,
          }))
        );
      } else {
        setAssignments([]);
      }
      setRosterNotes(data.roster?.notes ?? "");
      setHasUnsavedChanges(false);
    }
  }, [data]);

  // Fetch departments for autocomplete
  const { data: departments } = trpc.roster.departments.useQuery();

  // Fetch recent rosters for copy dialog
  const { data: recentRosters } = trpc.roster.recent.useQuery();

  // Mutations
  const saveMutation = trpc.roster.save.useMutation({
    onSuccess: () => {
      toast.success(`Roster for ${format(selectedDate, "EEEE d MMM")} saved successfully.`);
      setHasUnsavedChanges(false);
      refetch();
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const copyMutation = trpc.roster.copyFromDate.useMutation({
    onSuccess: (result) => {
      toast.success(`${result.assignmentsCopied} assignments copied.`);
      setCopyDialogOpen(false);
      refetch();
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const truckStatusMutation = trpc.roster.setTruckStatus.useMutation({
    onSuccess: () => refetch(),
  });

  // Derived data
  const drivers = data?.drivers ?? [];
  const trucks = data?.trucks ?? [];

  // Categorise drivers
  const mainDrivers = useMemo(
    () => drivers.filter((d) => d.employmentType !== "casual"),
    [drivers]
  );
  const casualDrivers = useMemo(
    () => drivers.filter((d) => d.employmentType === "casual"),
    [drivers]
  );

  // Assigned driver IDs (to know who's unassigned)
  const assignedDriverIds = useMemo(
    () => new Set(assignments.map((a) => a.driverId)),
    [assignments]
  );
  const assignedOffsiderIds = useMemo(
    () => new Set(assignments.map((a) => a.offsiderId).filter((id): id is number => id !== null)),
    [assignments]
  );

  // Available trucks (not off-road, not decommissioned)
  const availableTrucks = useMemo(
    () => trucks.filter((t) => !t.isOffRoad && t.truckStatus !== "decommissioned"),
    [trucks]
  );
  const offRoadTrucks = useMemo(
    () => trucks.filter((t) => t.isOffRoad),
    [trucks]
  );

  // Unassigned drivers
  const unassignedMainDrivers = useMemo(
    () => mainDrivers.filter((d) => !assignedDriverIds.has(d.id) && !assignedOffsiderIds.has(d.id)),
    [mainDrivers, assignedDriverIds, assignedOffsiderIds]
  );
  const unassignedCasuals = useMemo(
    () => casualDrivers.filter((d) => !assignedDriverIds.has(d.id) && !assignedOffsiderIds.has(d.id)),
    [casualDrivers, assignedDriverIds, assignedOffsiderIds]
  );

  // Handlers
  const goToPrevDay = () => setSelectedDate((d) => subDays(d, 1));
  const goToNextDay = () => setSelectedDate((d) => addDays(d, 1));

  const addAssignment = useCallback(
    (driver: DriverWithAvailability) => {
      setAssignments((prev) => [
        ...prev,
        {
          driverId: driver.id,
          driverName: driver.name,
          offsiderId: null,
          offsiderName: null,
          department: null,
          truckId: null,
          truckRego: null,
          usedTruckRego: null,
          threeSeaterTruckRego: null,
          sortOrder: prev.length,
          notes: null,
        },
      ]);
      setHasUnsavedChanges(true);
    },
    []
  );

  const removeAssignment = useCallback((index: number) => {
    setAssignments((prev) => prev.filter((_, i) => i !== index));
    setHasUnsavedChanges(true);
  }, []);

  const updateAssignment = useCallback(
    (index: number, field: keyof Assignment, value: any) => {
      setAssignments((prev) =>
        prev.map((a, i) => (i === index ? { ...a, [field]: value } : a))
      );
      setHasUnsavedChanges(true);
    },
    []
  );

  const handleSave = () => {
    saveMutation.mutate({
      date: dateStr,
      notes: rosterNotes || null,
      status: "draft",
      assignments: assignments.map((a, idx) => ({ ...a, sortOrder: idx })),
    });
  };

  const handlePublish = () => {
    saveMutation.mutate({
      date: dateStr,
      notes: rosterNotes || null,
      status: "published",
      assignments: assignments.map((a, idx) => ({ ...a, sortOrder: idx })),
    });
  };

  const toggleTruckOffRoad = (truck: TruckWithStatus) => {
    truckStatusMutation.mutate({
      date: dateStr,
      truckId: truck.id,
      truckRego: truck.registration,
      isOffRoad: !truck.isOffRoad,
      reason: null,
    });
  };

  const isToday = toDateStr(new Date()) === dateStr;
  const isPast = selectedDate < new Date(toDateStr(new Date()));
  const rosterStatus = data?.roster?.rosterStatus;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with date navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daily Roster</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Plan driver assignments, trucks, and runs for the day
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasUnsavedChanges && (
            <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50">
              Unsaved changes
            </Badge>
          )}
          {rosterStatus === "published" && (
            <Badge className="bg-emerald-100 text-emerald-700">Published</Badge>
          )}
          {rosterStatus === "draft" && (
            <Badge variant="outline">Draft</Badge>
          )}
        </div>
      </div>

      {/* Date navigator */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <Button variant="outline" size="icon" onClick={goToPrevDay}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="text-center">
              <div className="text-lg font-semibold">
                {format(selectedDate, "EEEE")}
              </div>
              <div className="text-sm text-muted-foreground">
                {format(selectedDate, "d MMMM yyyy")}
              </div>
              {isToday && (
                <Badge variant="outline" className="mt-1 text-xs">
                  Today
                </Badge>
              )}
            </div>
            <Button variant="outline" size="icon" onClick={goToNextDay}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Action bar */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleSave} disabled={saveMutation.isPending}>
          <Save className="w-4 h-4 mr-2" />
          {saveMutation.isPending ? "Saving..." : "Save Draft"}
        </Button>
        <Button variant="default" className="bg-emerald-600 hover:bg-emerald-700" onClick={handlePublish} disabled={saveMutation.isPending}>
          Publish
        </Button>
        <Dialog open={copyDialogOpen} onOpenChange={setCopyDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Copy className="w-4 h-4 mr-2" />
              Copy From...
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Copy Roster From Previous Day</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 mt-4">
              {recentRosters && recentRosters.length > 0 ? (
                recentRosters.map((r) => (
                  <Button
                    key={r.id}
                    variant="outline"
                    className="w-full justify-between"
                    onClick={() =>
                      copyMutation.mutate({
                        sourceDate: r.rosterDate,
                        targetDate: dateStr,
                      })
                    }
                    disabled={copyMutation.isPending}
                  >
                    <span>
                      {format(parseISO(r.rosterDate), "EEEE d MMM")}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {r.rosterStatus}
                    </Badge>
                  </Button>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No previous rosters found. Create your first roster to enable copying.
                </p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Main content: two columns on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left: Roster assignments table */}
        <div className="lg:col-span-3 space-y-4">
          {/* Roster notes */}
          <Card>
            <CardContent className="p-4">
              <label className="text-sm font-medium text-muted-foreground mb-1 block">
                Day Notes
              </label>
              <Input
                placeholder="General notes for the day..."
                value={rosterNotes}
                onChange={(e) => {
                  setRosterNotes(e.target.value);
                  setHasUnsavedChanges(true);
                }}
              />
            </CardContent>
          </Card>

          {/* Assignments table */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Run Assignments</CardTitle>
                <span className="text-sm text-muted-foreground">
                  {assignments.length} assignment{assignments.length !== 1 ? "s" : ""}
                </span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {assignments.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <CalendarDays className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">No assignments yet</p>
                  <p className="text-sm mt-1">
                    Click a driver from the sidebar to add them, or copy from a previous day.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/30">
                        <th className="text-left p-3 font-medium w-8"></th>
                        <th className="text-left p-3 font-medium">Driver</th>
                        <th className="text-left p-3 font-medium">Offsider</th>
                        <th className="text-left p-3 font-medium">Department</th>
                        <th className="text-left p-3 font-medium">Truck</th>
                        <th className="text-left p-3 font-medium">Used Truck</th>
                        <th className="text-left p-3 font-medium">3-Seater</th>
                        <th className="text-left p-3 font-medium w-10"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((assignment, idx) => {
                        const driver = drivers.find(
                          (d) => d.id === assignment.driverId
                        );
                        const isUnavailable = driver?.isUnavailable ?? false;

                        return (
                          <tr
                            key={`${assignment.driverId}-${idx}`}
                            className={`border-b hover:bg-muted/20 ${
                              isUnavailable ? "bg-red-50" : ""
                            }`}
                          >
                            <td className="p-3 text-muted-foreground">
                              <GripVertical className="w-4 h-4" />
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">
                                  {assignment.driverName}
                                </span>
                                {isUnavailable && (
                                  <Badge
                                    variant="destructive"
                                    className="text-[10px] px-1.5 py-0"
                                  >
                                    OFF
                                  </Badge>
                                )}
                              </div>
                            </td>
                            <td className="p-3">
                              <Select
                                value={
                                  assignment.offsiderId?.toString() ?? "none"
                                }
                                onValueChange={(val) => {
                                  if (val === "none") {
                                    updateAssignment(idx, "offsiderId", null);
                                    updateAssignment(idx, "offsiderName", null);
                                  } else {
                                    const d = drivers.find(
                                      (d) => d.id === Number(val)
                                    );
                                    updateAssignment(
                                      idx,
                                      "offsiderId",
                                      Number(val)
                                    );
                                    updateAssignment(
                                      idx,
                                      "offsiderName",
                                      d?.name ?? null
                                    );
                                  }
                                }}
                              >
                                <SelectTrigger className="h-8 text-xs w-[130px]">
                                  <SelectValue placeholder="None" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">None</SelectItem>
                                  {drivers
                                    .filter(
                                      (d) =>
                                        d.id !== assignment.driverId &&
                                        !assignedDriverIds.has(d.id)
                                    )
                                    .map((d) => (
                                      <SelectItem
                                        key={d.id}
                                        value={d.id.toString()}
                                      >
                                        {d.name}
                                        {d.isUnavailable ? " (OFF)" : ""}
                                      </SelectItem>
                                    ))}
                                </SelectContent>
                              </Select>
                            </td>
                            <td className="p-3">
                              <Input
                                className="h-8 text-xs w-[140px]"
                                placeholder="e.g. Harveys"
                                value={assignment.department ?? ""}
                                onChange={(e) =>
                                  updateAssignment(
                                    idx,
                                    "department",
                                    e.target.value || null
                                  )
                                }
                                list="dept-suggestions"
                              />
                            </td>
                            <td className="p-3">
                              <Select
                                value={
                                  assignment.truckId?.toString() ?? "none"
                                }
                                onValueChange={(val) => {
                                  if (val === "none") {
                                    updateAssignment(idx, "truckId", null);
                                    updateAssignment(idx, "truckRego", null);
                                  } else {
                                    const t = trucks.find(
                                      (t) => t.id === Number(val)
                                    );
                                    updateAssignment(
                                      idx,
                                      "truckId",
                                      Number(val)
                                    );
                                    updateAssignment(
                                      idx,
                                      "truckRego",
                                      t?.registration ?? null
                                    );
                                  }
                                }}
                              >
                                <SelectTrigger className="h-8 text-xs w-[120px]">
                                  <SelectValue placeholder="Truck" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="none">None</SelectItem>
                                  {availableTrucks.map((t) => (
                                    <SelectItem
                                      key={t.id}
                                      value={t.id.toString()}
                                    >
                                      {t.registration}
                                      {t.name ? ` - ${t.name}` : ""}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </td>
                            <td className="p-3">
                              <Input
                                className="h-8 text-xs w-[90px]"
                                placeholder="Rego"
                                value={assignment.usedTruckRego ?? ""}
                                onChange={(e) =>
                                  updateAssignment(
                                    idx,
                                    "usedTruckRego",
                                    e.target.value || null
                                  )
                                }
                              />
                            </td>
                            <td className="p-3">
                              <Input
                                className="h-8 text-xs w-[90px]"
                                placeholder="Rego"
                                value={
                                  assignment.threeSeaterTruckRego ?? ""
                                }
                                onChange={(e) =>
                                  updateAssignment(
                                    idx,
                                    "threeSeaterTruckRego",
                                    e.target.value || null
                                  )
                                }
                              />
                            </td>
                            <td className="p-3">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-red-600"
                                onClick={() => removeAssignment(idx)}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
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

          {/* Department suggestions datalist */}
          <datalist id="dept-suggestions">
            {(departments ?? []).map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>

          {/* Truck Status */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="w-4 h-4" />
                Truck Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {trucks
                  .filter((t) => t.truckStatus !== "decommissioned")
                  .map((truck) => (
                    <button
                      key={truck.id}
                      onClick={() => toggleTruckOffRoad(truck)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        truck.isOffRoad
                          ? "bg-red-50 border-red-200 hover:bg-red-100"
                          : truck.truckStatus === "maintenance"
                          ? "bg-amber-50 border-amber-200 hover:bg-amber-100"
                          : "bg-white border-border hover:bg-muted/50"
                      }`}
                    >
                      <div className="font-medium text-sm">
                        {truck.registration}
                      </div>
                      {truck.name && (
                        <div className="text-xs text-muted-foreground truncate">
                          {truck.name}
                        </div>
                      )}
                      <div className="mt-1">
                        {truck.isOffRoad ? (
                          <Badge
                            variant="destructive"
                            className="text-[10px] px-1.5 py-0"
                          >
                            OFF ROAD
                          </Badge>
                        ) : truck.truckStatus === "maintenance" ? (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0 text-amber-600 border-amber-300"
                          >
                            MAINTENANCE
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0 text-emerald-600 border-emerald-300"
                          >
                            AVAILABLE
                          </Badge>
                        )}
                      </div>
                    </button>
                  ))}
              </div>
              {trucks.filter((t) => t.truckStatus !== "decommissioned")
                .length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No trucks in the Asset Register yet. Add trucks to see them
                  here.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right sidebar: Driver pool */}
        <div className="space-y-4">
          {/* Unassigned main drivers */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="w-4 h-4" />
                Drivers
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {mainDrivers.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">
                  No drivers found. Sync from Connecteam first.
                </p>
              ) : (
                mainDrivers.map((driver) => {
                  const isAssigned =
                    assignedDriverIds.has(driver.id) ||
                    assignedOffsiderIds.has(driver.id);

                  return (
                    <button
                      key={driver.id}
                      onClick={() => !isAssigned && addAssignment(driver)}
                      disabled={isAssigned}
                      className={`w-full text-left p-2 rounded-md text-sm transition-colors flex items-center justify-between ${
                        isAssigned
                          ? "opacity-40 cursor-not-allowed bg-muted/30"
                          : driver.isUnavailable
                          ? "bg-red-50 border border-red-200 hover:bg-red-100 cursor-pointer"
                          : driver.hasPendingTimeOff
                          ? "bg-amber-50 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                          : "hover:bg-muted/50 border border-transparent cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {driver.isUnavailable ? (
                          <UserX className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        ) : driver.hasPendingTimeOff ? (
                          <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        ) : (
                          <div
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isAssigned ? "bg-gray-300" : "bg-emerald-500"
                            }`}
                          />
                        )}
                        <span className="font-medium">{driver.name}</span>
                      </div>
                      {driver.isUnavailable && (
                        <Badge
                          variant="destructive"
                          className="text-[9px] px-1 py-0"
                        >
                          {driver.timeOffType?.toUpperCase() ?? "OFF"}
                        </Badge>
                      )}
                      {driver.hasPendingTimeOff && !driver.isUnavailable && (
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1 py-0 text-amber-600 border-amber-300"
                        >
                          PENDING
                        </Badge>
                      )}
                      {isAssigned && !driver.isUnavailable && (
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1 py-0"
                        >
                          ASSIGNED
                        </Badge>
                      )}
                    </button>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Casuals */}
          {casualDrivers.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Casuals
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {casualDrivers.map((driver) => {
                  const isAssigned =
                    assignedDriverIds.has(driver.id) ||
                    assignedOffsiderIds.has(driver.id);

                  return (
                    <button
                      key={driver.id}
                      onClick={() => !isAssigned && addAssignment(driver)}
                      disabled={isAssigned}
                      className={`w-full text-left p-2 rounded-md text-sm transition-colors flex items-center justify-between ${
                        isAssigned
                          ? "opacity-40 cursor-not-allowed bg-muted/30"
                          : "hover:bg-muted/50 border border-dashed border-muted-foreground/20 cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isAssigned ? "bg-gray-300" : "bg-gray-400"
                          }`}
                        />
                        <span>{driver.name}</span>
                      </div>
                      {isAssigned && (
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1 py-0"
                        >
                          ASSIGNED
                        </Badge>
                      )}
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Off-road trucks summary */}
          {offRoadTrucks.length > 0 && (
            <Card className="border-red-200 bg-red-50/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2 text-red-700">
                  <AlertTriangle className="w-4 h-4" />
                  Off Road ({offRoadTrucks.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {offRoadTrucks.map((t) => (
                  <div
                    key={t.id}
                    className="text-sm flex items-center justify-between"
                  >
                    <span className="font-medium text-red-700">
                      {t.registration}
                    </span>
                    {t.offRoadReason && (
                      <span className="text-xs text-red-500 truncate ml-2">
                        {t.offRoadReason}
                      </span>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Legend */}
          <Card>
            <CardContent className="p-3 space-y-2">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Legend
              </p>
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Available</span>
                </div>
                <div className="flex items-center gap-2">
                  <UserX className="w-3.5 h-3.5 text-red-500" />
                  <span>Approved time off</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span>Pending time off request</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-gray-300" />
                  <span>Already assigned</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
