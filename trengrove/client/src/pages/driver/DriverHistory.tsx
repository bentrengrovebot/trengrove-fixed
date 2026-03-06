/**
 * DriverHistory — Connecteam-inspired Timesheet view.
 * Week navigation with day rows showing Regular/OT/Total columns.
 */
import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  CalendarDays,
} from "lucide-react";

interface Props {
  driverId: number;
}

function getWeekStart(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
  d.setDate(diff);
  return d;
}

function getWeekEnd(weekStart: Date): Date {
  const d = new Date(weekStart);
  d.setDate(d.getDate() + 6);
  d.setHours(23, 59, 59, 999);
  return d;
}

function formatDateRange(start: Date, end: Date): string {
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-NZ", { day: "2-digit", month: "short" });
  return `${fmt(start)} — ${fmt(end)}`;
}

function formatHoursShort(h: number): string {
  if (h === 0) return "—";
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  return `${hrs}:${mins.toString().padStart(2, "0")}`;
}

const OT_THRESHOLD = 8; // Hours per day before overtime kicks in

export default function DriverHistory({ driverId }: Props) {
  const [weekOffset, setWeekOffset] = useState(0);

  const weekStart = useMemo(() => {
    const now = new Date();
    const ws = getWeekStart(now);
    ws.setDate(ws.getDate() + weekOffset * 7);
    return ws;
  }, [weekOffset]);

  const weekEnd = useMemo(() => getWeekEnd(weekStart), [weekStart]);

  const isCurrentWeek = weekOffset === 0;

  const { data: shifts, isLoading } = trpc.driver.getShiftHistory.useQuery(
    { driverId, limit: 200 },
    { refetchInterval: 60000 }
  );

  // Build day data for the week
  const weekDays = useMemo(() => {
    const days: Array<{
      date: Date;
      dayNum: number;
      dayName: string;
      regular: number;
      ot: number;
      total: number;
      isToday: boolean;
    }> = [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + i);
      const dayStart = date.getTime();
      const dayEnd = dayStart + 86400000;

      const dayShifts = (shifts || []).filter(
        (s) =>
          s.status === "completed" &&
          s.clockIn >= dayStart &&
          s.clockIn < dayEnd
      );

      const totalHours = dayShifts.reduce(
        (sum, s) => sum + (s.totalHours || 0),
        0
      );
      const regular = Math.min(totalHours, OT_THRESHOLD);
      const ot = Math.max(0, totalHours - OT_THRESHOLD);

      const dateCheck = new Date(date);
      dateCheck.setHours(0, 0, 0, 0);

      days.push({
        date,
        dayNum: date.getDate(),
        dayName: date.toLocaleDateString("en-NZ", { weekday: "short" }),
        regular,
        ot,
        total: totalHours,
        isToday: dateCheck.getTime() === today.getTime(),
      });
    }

    return days;
  }, [weekStart, shifts]);

  // Week totals
  const weekTotals = useMemo(() => {
    return weekDays.reduce(
      (acc, day) => ({
        regular: acc.regular + day.regular,
        ot: acc.ot + day.ot,
        total: acc.total + day.total,
      }),
      { regular: 0, ot: 0, total: 0 }
    );
  }, [weekDays]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="px-4 py-5 space-y-4 driver-page-enter">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-lg font-bold text-slate-900">Timesheet</h1>
      </div>

      {/* Week Navigation */}
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => setWeekOffset((o) => o - 1)}
          className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 active:bg-slate-100 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="bg-slate-100 rounded-full px-5 py-2 min-w-[180px] text-center">
          <span className="text-sm font-medium text-slate-700">
            {formatDateRange(weekStart, weekEnd)}
          </span>
        </div>
        <button
          onClick={() => setWeekOffset((o) => o + 1)}
          disabled={isCurrentWeek}
          className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 active:bg-slate-100 transition-colors disabled:opacity-30"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        {!isCurrentWeek && (
          <button
            onClick={() => setWeekOffset(0)}
            className="text-xs font-medium text-blue-500 px-3 py-1.5 rounded-full border border-blue-200 hover:bg-blue-50 transition-colors"
          >
            Today
          </button>
        )}
      </div>

      {/* Week Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {/* Summary row */}
        <div className="grid grid-cols-4 text-center py-3.5 border-b border-slate-100">
          <div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider">Regular</p>
            <p className="text-sm font-semibold text-slate-700 mt-0.5">
              {formatHoursShort(weekTotals.regular)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider">OT</p>
            <p className="text-sm font-semibold text-orange-500 mt-0.5">
              {formatHoursShort(weekTotals.ot)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider">Total</p>
            <p className="text-sm font-semibold text-blue-600 mt-0.5">
              {formatHoursShort(weekTotals.total)}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider">Absence</p>
            <p className="text-sm font-semibold text-slate-300 mt-0.5">—</p>
          </div>
        </div>

        {/* Week total row */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50/80 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-sm font-semibold text-slate-700">
              Week total {formatHoursShort(weekTotals.total)}
            </span>
          </div>
        </div>

        {/* Day Rows */}
        <div className="divide-y divide-slate-50">
          {weekDays.map((day) => (
            <div
              key={day.dayNum}
              className={`flex items-center px-4 py-3 transition-colors ${
                day.isToday ? "bg-blue-50/50" : ""
              }`}
            >
              {/* Day indicator */}
              <div className="flex items-center gap-3 w-16 shrink-0">
                {day.isToday && (
                  <div className="w-1 h-10 rounded-full bg-blue-500 -ml-1 mr-1" />
                )}
                <div className={!day.isToday ? "ml-2" : ""}>
                  <p
                    className={`text-xl font-bold leading-tight ${
                      day.isToday ? "text-blue-600" : day.total > 0 ? "text-slate-700" : "text-slate-300"
                    }`}
                  >
                    {day.dayNum.toString().padStart(2, "0")}
                  </p>
                  <p
                    className={`text-xs font-medium ${
                      day.isToday ? "text-blue-500" : "text-slate-400"
                    }`}
                  >
                    {day.dayName}
                  </p>
                </div>
              </div>

              {/* Hours columns */}
              <div className="flex-1 grid grid-cols-3 text-center">
                <div>
                  <p className="text-[10px] text-slate-400 mb-0.5">Regular</p>
                  <p className={`text-sm font-medium ${day.regular > 0 ? "text-slate-600" : "text-slate-300"}`}>
                    {formatHoursShort(day.regular)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 mb-0.5">OT</p>
                  <p
                    className={`text-sm font-medium ${
                      day.ot > 0 ? "text-orange-500" : "text-slate-300"
                    }`}
                  >
                    {formatHoursShort(day.ot)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-blue-400 mb-0.5">Total</p>
                  <p
                    className={`text-sm font-semibold ${
                      day.total > 0 ? "text-blue-600" : "text-slate-300"
                    }`}
                  >
                    {formatHoursShort(day.total)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Empty state */}
      {weekTotals.total === 0 && (
        <div className="text-center py-6">
          <CalendarDays className="w-10 h-10 text-slate-200 mx-auto mb-2" />
          <p className="text-sm text-slate-400">No shifts this week</p>
        </div>
      )}
    </div>
  );
}
