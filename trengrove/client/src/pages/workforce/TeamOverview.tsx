/*
 * Team Overview — Individual driver cards with live data from database
 * Design: EveryDollar-inspired — clean white cards, soft color accents, generous spacing
 */
import { useState, useMemo } from "react";
import {
  Truck,
  Clock,
  MapPin,
  ChevronRight,
  Users,
  CalendarOff,
  Phone,
  Mail,
  Search,
  Loader2,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Compute hours from shift data
function computeHoursMs(clockInMs: number, clockOutMs: number | null): number {
  if (!clockOutMs) return (Date.now() - clockInMs) / 3_600_000;
  return (clockOutMs - clockInMs) / 3_600_000;
}

function StatusBadge({ isActive, hasActiveShift }: { isActive: boolean; hasActiveShift: boolean }) {
  if (!isActive) {
    return <span className="text-[11px] px-2.5 py-1 rounded-full border bg-gray-50 text-gray-500 border-gray-200 font-medium">Inactive</span>;
  }
  if (hasActiveShift) {
    return <span className="text-[11px] px-2.5 py-1 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200 font-medium">Clocked In</span>;
  }
  return <span className="text-[11px] px-2.5 py-1 rounded-full border bg-blue-50 text-blue-700 border-blue-200 font-medium">Active</span>;
}

interface DriverWithStats {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  employmentType: string | null;
  hourlyRate: string | null;
  ipayrollId: string | null;
  isActive: number;
  hasActiveShift: boolean;
  weeklyHours: number;
  shiftsThisWeek: number;
  pendingTimeOff: number;
  approvedTimeOff: number;
}

function DriverCard({ driver, onSelect }: { driver: DriverWithStats; onSelect: () => void }) {
  const hoursStatus =
    driver.weeklyHours >= 50 ? "critical" :
    driver.weeklyHours >= 45 ? "warning" : "normal";

  const barColor =
    hoursStatus === "critical" ? "bg-red-500" :
    hoursStatus === "warning" ? "bg-amber-500" : "bg-blue-500";

  const hoursColor =
    hoursStatus === "critical" ? "text-red-600" :
    hoursStatus === "warning" ? "text-amber-600" : "text-foreground";

  return (
    <div
      onClick={onSelect}
      className={`tile cursor-pointer hover:shadow-md transition-shadow ${
        hoursStatus === "critical" ? "border-red-200" :
        hoursStatus === "warning" ? "border-amber-200" : ""
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            driver.hasActiveShift ? "bg-emerald-50" : "bg-blue-50"
          }`}>
            <span className={`text-sm font-bold ${
              driver.hasActiveShift ? "text-emerald-600" : "text-blue-600"
            }`}>
              {driver.name.split(" ").map(n => n[0]).join("")}
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{driver.name}</p>
            <p className="text-[11px] text-muted-foreground">
              {driver.employmentType ? driver.employmentType.replace("-", " ") : "Driver"}
              {driver.ipayrollId ? ` — ${driver.ipayrollId}` : ""}
            </p>
          </div>
        </div>
        <StatusBadge isActive={driver.isActive === 1} hasActiveShift={driver.hasActiveShift} />
      </div>

      {/* Hours bar */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] text-muted-foreground font-medium">Weekly Hours</span>
          <span className={`text-sm font-bold ${hoursColor}`}>
            {driver.weeklyHours.toFixed(1)}h
          </span>
        </div>
        <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${Math.min((driver.weeklyHours / 55) * 100, 100)}%`, opacity: 0.8 }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-muted-foreground">0</span>
          <span className="text-[10px] text-muted-foreground">40h</span>
          <span className="text-[10px] text-muted-foreground">50h</span>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-border">
        <div className="text-center">
          <p className="text-[10px] text-muted-foreground font-medium">Shifts</p>
          <p className="text-sm font-bold text-foreground mt-0.5">{driver.shiftsThisWeek}</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] text-muted-foreground font-medium">Pending</p>
          <p className={`text-sm font-bold mt-0.5 ${driver.pendingTimeOff > 0 ? "text-amber-600" : "text-foreground"}`}>
            {driver.pendingTimeOff}
          </p>
        </div>
        <div className="text-center">
          <p className="text-[10px] text-muted-foreground font-medium">Leave</p>
          <p className={`text-sm font-bold mt-0.5 ${driver.approvedTimeOff > 0 ? "text-blue-600" : "text-foreground"}`}>
            {driver.approvedTimeOff}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end mt-3 pt-3 border-t border-gray-100">
        <span className="text-[11px] text-primary font-medium flex items-center gap-1">
          View details <ChevronRight className="w-3 h-3" />
        </span>
      </div>
    </div>
  );
}

function DriverDetailDialog({ driver, open, onClose }: { driver: DriverWithStats | null; open: boolean; onClose: () => void }) {
  // Get this week's date range
  const now = new Date();
  const dayOfWeek = now.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const { data: shifts } = trpc.driver.admin.getAllShifts.useQuery(
    { startMs: monday.getTime(), endMs: sunday.getTime() },
    { enabled: open && !!driver }
  );

  const driverShifts = useMemo(() => {
    if (!shifts || !driver) return [];
    return shifts.filter((s: any) => s.shift.driverId === driver.id);
  }, [shifts, driver]);

  if (!driver) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              driver.hasActiveShift ? "bg-emerald-50" : "bg-blue-50"
            }`}>
              <span className={`text-sm font-bold ${
                driver.hasActiveShift ? "text-emerald-600" : "text-blue-600"
              }`}>
                {driver.name.split(" ").map(n => n[0]).join("")}
              </span>
            </div>
            <div>
              <p>{driver.name}</p>
              <p className="text-xs font-normal text-muted-foreground">
                {driver.employmentType?.replace("-", " ") || "Driver"}
                {driver.hourlyRate ? ` — $${parseFloat(driver.hourlyRate).toFixed(2)}/hr` : ""}
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>

        {/* Contact info */}
        <div className="space-y-2 mt-2">
          {driver.phone && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="w-3.5 h-3.5" />
              <span>{driver.phone}</span>
            </div>
          )}
          {driver.email && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="w-3.5 h-3.5" />
              <span>{driver.email}</span>
            </div>
          )}
        </div>

        {/* Weekly stats */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <p className="text-[11px] text-muted-foreground font-medium">Hours</p>
            <p className="text-lg font-bold text-foreground mt-1">{driver.weeklyHours.toFixed(1)}h</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <p className="text-[11px] text-muted-foreground font-medium">Shifts</p>
            <p className="text-lg font-bold text-foreground mt-1">{driver.shiftsThisWeek}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <p className="text-[11px] text-muted-foreground font-medium">Status</p>
            <p className={`text-lg font-bold mt-1 ${driver.hasActiveShift ? "text-emerald-600" : "text-blue-600"}`}>
              {driver.hasActiveShift ? "Working" : "Off"}
            </p>
          </div>
        </div>

        {/* This week's shifts */}
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-foreground mb-3">This Week's Shifts</h3>
          {driverShifts.length > 0 ? (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {driverShifts.map((s: any) => {
                const clockIn = new Date(Number(s.shift.clockIn));
                const clockOut = s.shift.clockOut ? new Date(Number(s.shift.clockOut)) : null;
                const hours = computeHoursMs(Number(s.shift.clockIn), s.shift.clockOut ? Number(s.shift.clockOut) : null);

                return (
                  <div key={s.shift.id} className="flex items-center justify-between py-2.5 px-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {clockIn.toLocaleDateString("en-NZ", { weekday: "short", day: "numeric", month: "short" })}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {clockIn.toLocaleTimeString("en-NZ", { hour: "2-digit", minute: "2-digit" })}
                        {" — "}
                        {clockOut
                          ? clockOut.toLocaleTimeString("en-NZ", { hour: "2-digit", minute: "2-digit" })
                          : "In progress"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-foreground">{hours.toFixed(1)}h</p>
                      {!clockOut && (
                        <span className="text-[10px] text-emerald-600 font-medium">Live</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-6 bg-gray-50 rounded-lg">
              <Clock className="w-6 h-6 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No shifts this week</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function TeamOverview() {
  const [filter, setFilter] = useState<"all" | "active" | "clocked-in">("all");
  const [search, setSearch] = useState("");
  const [selectedDriver, setSelectedDriver] = useState<DriverWithStats | null>(null);

  // Get this week's date range
  const now = useMemo(() => new Date(), []);
  const { monday, sunday, startDate, endDate } = useMemo(() => {
    const dayOfWeek = now.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mon = new Date(now);
    mon.setDate(now.getDate() + mondayOffset);
    mon.setHours(0, 0, 0, 0);
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    sun.setHours(23, 59, 59, 999);
    return {
      monday: mon,
      sunday: sun,
      startDate: mon.toISOString().slice(0, 10),
      endDate: sun.toISOString().slice(0, 10),
    };
  }, [now]);

  // Fetch all drivers
  const { data: allDrivers, isLoading: driversLoading } = trpc.driver.admin.listDrivers.useQuery();

  // Fetch shifts for this week
  const { data: weekShifts, isLoading: shiftsLoading } = trpc.driver.admin.getAllShifts.useQuery({
    startMs: monday.getTime(),
    endMs: sunday.getTime(),
  });

  // Fetch time-off requests
  const { data: timeOffRequests } = trpc.driver.admin.getAllRequests.useQuery();

  const isLoading = driversLoading || shiftsLoading;

  // Compute stats per driver
  const driversWithStats: DriverWithStats[] = useMemo(() => {
    if (!allDrivers) return [];

    return allDrivers.map((d: any) => {
      // Find shifts for this driver this week
      const driverShifts = (weekShifts || []).filter((s: any) => s.shift.driverId === d.id);
      const hasActiveShift = driverShifts.some((s: any) => s.shift.status === "active");

      // Calculate weekly hours
      const weeklyHours = driverShifts.reduce((sum: number, s: any) => {
        return sum + computeHoursMs(Number(s.shift.clockIn), s.shift.clockOut ? Number(s.shift.clockOut) : null);
      }, 0);

      // Count time-off requests
      const driverTimeOff = (timeOffRequests || []).filter((r: any) => r.request.driverId === d.id);
      const pendingTimeOff = driverTimeOff.filter((r: any) => r.request.status === "pending").length;
      const approvedTimeOff = driverTimeOff.filter((r: any) => r.request.status === "approved").length;

      return {
        id: d.id,
        name: d.name,
        phone: d.phone,
        email: d.email,
        employmentType: d.employmentType,
        hourlyRate: d.hourlyRate,
        ipayrollId: d.ipayrollId,
        isActive: d.isActive,
        hasActiveShift,
        weeklyHours,
        shiftsThisWeek: driverShifts.filter((s: any) => s.shift.status === "completed").length,
        pendingTimeOff,
        approvedTimeOff,
      };
    });
  }, [allDrivers, weekShifts, timeOffRequests]);

  // Filter and search
  const filteredDrivers = useMemo(() => {
    let result = driversWithStats;

    if (filter === "active") {
      result = result.filter(d => d.isActive === 1);
    } else if (filter === "clocked-in") {
      result = result.filter(d => d.hasActiveShift);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(d => d.name.toLowerCase().includes(q));
    }

    // Sort: clocked-in first, then by weekly hours desc
    return result.sort((a, b) => {
      if (a.hasActiveShift !== b.hasActiveShift) return a.hasActiveShift ? -1 : 1;
      return b.weeklyHours - a.weeklyHours;
    });
  }, [driversWithStats, filter, search]);

  const clockedInCount = driversWithStats.filter(d => d.hasActiveShift).length;
  const activeCount = driversWithStats.filter(d => d.isActive === 1).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Team Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {activeCount} active driver{activeCount !== 1 ? "s" : ""}
            {clockedInCount > 0 && (
              <span className="text-emerald-600 font-medium"> — {clockedInCount} clocked in now</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search drivers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-1.5 rounded-lg border border-input bg-background text-sm w-48"
            />
          </div>
          {/* Filter tabs */}
          <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
            {([
              { key: "all", label: "All" },
              { key: "active", label: "Active" },
              { key: "clocked-in", label: "Clocked In" },
            ] as const).map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                  filter === f.key
                    ? "bg-white text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-sm text-muted-foreground">Loading team data...</span>
        </div>
      ) : filteredDrivers.length === 0 ? (
        <div className="tile text-center py-16">
          <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-foreground font-semibold">No drivers found</p>
          <p className="text-sm text-muted-foreground mt-1">
            {search ? "Try a different search term" : "Add drivers via Driver Management or sync from Connecteam"}
          </p>
        </div>
      ) : (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Truck className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-foreground">
              Drivers ({filteredDrivers.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredDrivers.map(d => (
              <DriverCard
                key={d.id}
                driver={d}
                onSelect={() => setSelectedDriver(d)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Driver detail dialog */}
      <DriverDetailDialog
        driver={selectedDriver}
        open={!!selectedDriver}
        onClose={() => setSelectedDriver(null)}
      />
    </div>
  );
}
