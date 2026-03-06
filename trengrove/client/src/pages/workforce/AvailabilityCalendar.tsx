/*
 * Availability Calendar — Weekly grid showing driver availability vs. leave
 * Design: EveryDollar-inspired — clean white cards, color-coded status cells
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// Helper to get Monday of the week containing a given date
function getMonday(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatDate(d: Date): string {
  return d.toISOString().split("T")[0];
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString("en-NZ", { weekday: "short", day: "numeric", month: "short" });
}

function formatWeekLabel(monday: Date): string {
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  return `${monday.toLocaleDateString("en-NZ", { day: "numeric", month: "short" })} — ${sunday.toLocaleDateString("en-NZ", { day: "numeric", month: "short", year: "numeric" })}`;
}

type DayStatus = "available" | "working" | "leave" | "sick" | "unknown";

export default function AvailabilityCalendar() {
  const [weekOffset, setWeekOffset] = useState(0);

  const monday = useMemo(() => {
    const m = getMonday(new Date());
    m.setDate(m.getDate() + weekOffset * 7);
    return m;
  }, [weekOffset]);

  const days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [monday]);

  const sunday = days[6];
  const startDate = formatDate(monday);
  const endDate = formatDate(sunday);
  const startMs = monday.getTime();
  const endMs = new Date(sunday).setHours(23, 59, 59, 999);

  const { data, isLoading } = trpc.driver.admin.getAvailability.useQuery(
    { startDate, endDate, startMs, endMs },
    { refetchInterval: 60000 }
  );

  // Build the availability grid
  const grid = useMemo(() => {
    if (!data) return [];

    return data.drivers.map((driver) => {
      const driverShifts = data.shifts.filter((s: any) => s.driverId === driver.id);
      const driverLeave = data.timeOff.filter((t: any) => t.request.driverId === driver.id);

      const dayCells: { date: Date; status: DayStatus; hours?: number; leaveType?: string }[] = days.map((day) => {
        const dayStr = formatDate(day);

        // Check if on leave
        const leave = driverLeave.find((t: any) => {
          return t.request.startDate <= dayStr && t.request.endDate >= dayStr;
        });
        if (leave) {
          const lt = leave.request.leaveType;
          return {
            date: day,
            status: lt === "sick" ? "sick" as const : "leave" as const,
            leaveType: lt,
          };
        }

        // Check if worked
        const dayStart = new Date(day).getTime();
        const dayEnd = dayStart + 24 * 60 * 60 * 1000 - 1;
        const shifts = driverShifts.filter((s: any) => {
          const clockIn = typeof s.clockIn === "number" ? s.clockIn : new Date(s.clockIn).getTime();
          return clockIn >= dayStart && clockIn <= dayEnd;
        });

        if (shifts.length > 0) {
          const totalHours = shifts.reduce((sum: number, s: any) => sum + (s.totalHours || 0), 0);
          return { date: day, status: "working" as const, hours: totalHours };
        }

        // Weekend days default to available (no expectation to work)
        const dayOfWeek = day.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) {
          return { date: day, status: "available" as const };
        }

        return { date: day, status: "available" as const };
      });

      return { driver, cells: dayCells };
    });
  }, [data, days]);

  // Summary stats
  const stats = useMemo(() => {
    if (!grid.length) return { available: 0, working: 0, onLeave: 0, sick: 0 };
    const today = formatDate(new Date());
    let available = 0, working = 0, onLeave = 0, sick = 0;
    grid.forEach((row) => {
      const todayCell = row.cells.find((c) => formatDate(c.date) === today);
      if (!todayCell) return;
      if (todayCell.status === "working") working++;
      else if (todayCell.status === "leave") onLeave++;
      else if (todayCell.status === "sick") sick++;
      else available++;
    });
    return { available, working, onLeave, sick };
  }, [grid]);

  const statusColors: Record<DayStatus, string> = {
    working: "bg-emerald-100 text-emerald-700 border-emerald-200",
    available: "bg-gray-50 text-gray-400 border-gray-100",
    leave: "bg-amber-100 text-amber-700 border-amber-200",
    sick: "bg-red-100 text-red-700 border-red-200",
    unknown: "bg-gray-50 text-gray-300 border-gray-100",
  };

  const statusIcons: Record<DayStatus, typeof CheckCircle> = {
    working: Clock,
    available: CheckCircle,
    leave: XCircle,
    sick: XCircle,
    unknown: CheckCircle,
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Availability Calendar</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Week of <span className="font-semibold text-foreground">{formatWeekLabel(monday)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setWeekOffset(0)} className="text-xs">
            This Week
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setWeekOffset((o) => o - 1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setWeekOffset((o) => o + 1)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Today's summary */}
      <div className="grid grid-cols-4 gap-4">
        <div className="tile text-center py-4">
          <p className="text-2xl font-bold data-value text-emerald-600">{stats.working}</p>
          <p className="text-[11px] text-muted-foreground font-medium mt-1">Working Today</p>
        </div>
        <div className="tile text-center py-4">
          <p className="text-2xl font-bold data-value text-blue-600">{stats.available}</p>
          <p className="text-[11px] text-muted-foreground font-medium mt-1">Available</p>
        </div>
        <div className="tile text-center py-4">
          <p className="text-2xl font-bold data-value text-amber-600">{stats.onLeave}</p>
          <p className="text-[11px] text-muted-foreground font-medium mt-1">On Leave</p>
        </div>
        <div className="tile text-center py-4">
          <p className="text-2xl font-bold data-value text-red-600">{stats.sick}</p>
          <p className="text-[11px] text-muted-foreground font-medium mt-1">Sick</p>
        </div>
      </div>

      {/* Calendar Grid */}
      {isLoading ? (
        <div className="tile flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          <span className="ml-3 text-sm text-muted-foreground">Loading availability...</span>
        </div>
      ) : grid.length === 0 ? (
        <div className="tile text-center py-16">
          <Calendar className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No drivers registered yet.</p>
          <p className="text-xs text-muted-foreground mt-1">Add drivers in Driver Management to see availability.</p>
        </div>
      ) : (
        <div className="tile overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/80">
                  <th className="text-left px-4 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider w-40 sticky left-0 bg-gray-50/80 z-10">
                    Driver
                  </th>
                  {days.map((day) => {
                    const isToday = formatDate(day) === formatDate(new Date());
                    const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                    return (
                      <th
                        key={formatDate(day)}
                        className={`text-center px-3 py-3 text-[11px] font-semibold uppercase tracking-wider min-w-[100px] ${
                          isToday
                            ? "text-primary bg-primary/5"
                            : isWeekend
                            ? "text-muted-foreground/50"
                            : "text-muted-foreground"
                        }`}
                      >
                        {formatShortDate(day)}
                      </th>
                    );
                  })}
                  <th className="text-center px-4 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider min-w-[80px]">
                    Week Hrs
                  </th>
                </tr>
              </thead>
              <tbody>
                {grid.map((row) => {
                  const weekHours = row.cells.reduce((sum, c) => sum + (c.hours || 0), 0);
                  return (
                    <tr key={row.driver.id} className="border-b border-gray-50 hover:bg-gray-50/30">
                      <td className="px-4 py-3 sticky left-0 bg-white z-10">
                        <p className="text-sm font-medium text-foreground">{row.driver.name}</p>
                        <p className="text-[10px] text-muted-foreground">{row.driver.employmentType}</p>
                      </td>
                      {row.cells.map((cell) => {
                        const Icon = statusIcons[cell.status];
                        const isToday = formatDate(cell.date) === formatDate(new Date());
                        return (
                          <td
                            key={formatDate(cell.date)}
                            className={`px-2 py-2 text-center ${isToday ? "bg-primary/3" : ""}`}
                          >
                            <div
                              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium border ${statusColors[cell.status]}`}
                            >
                              <Icon className="w-3 h-3" />
                              {cell.status === "working" && cell.hours
                                ? `${cell.hours.toFixed(1)}h`
                                : cell.status === "leave"
                                ? cell.leaveType || "Leave"
                                : cell.status === "sick"
                                ? "Sick"
                                : cell.status === "working"
                                ? "In"
                                : "—"}
                            </div>
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`data-value text-sm font-semibold ${
                            weekHours >= 50
                              ? "text-red-600"
                              : weekHours >= 40
                              ? "text-amber-600"
                              : weekHours > 0
                              ? "text-foreground"
                              : "text-muted-foreground"
                          }`}
                        >
                          {weekHours > 0 ? weekHours.toFixed(1) : "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-6 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-emerald-100 border border-emerald-200" />
          <span>Working</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-gray-50 border border-gray-200" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-amber-100 border border-amber-200" />
          <span>On Leave</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-red-100 border border-red-200" />
          <span>Sick</span>
        </div>
      </div>
    </div>
  );
}
