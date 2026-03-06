/**
 * DriverHome — Connecteam-inspired home feed for drivers.
 * Quick-access tiles, prominent Clock In button, celebrations feed, recent activity.
 */
import { useMemo } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import {
  Clock,
  CalendarDays,
  FileText,
  User,
  Timer,
  Cake,
  Award,
  Truck,
  ChevronRight,
  BookOpen,
  ClipboardCheck,
  DollarSign,
  TrendingUp,
} from "lucide-react";

interface Props {
  driverId: number;
  driverName: string;
}

function formatHours(h: number): string {
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  return `${hrs}h ${mins}m`;
}

export default function DriverHome({ driverId, driverName }: Props) {
  const { data: activeShift } = trpc.driver.getActiveShift.useQuery(
    { driverId },
    { refetchInterval: 15000 }
  );

  const { data: shifts } = trpc.driver.getShiftHistory.useQuery(
    { driverId, limit: 50 },
    { refetchInterval: 60000 }
  );

  const { data: celebrations } = trpc.driver.getCelebrations.useQuery(
    { days: 14 },
    { refetchInterval: 300000 }
  );

  // Calculate this week's hours
  const weekStats = useMemo(() => {
    if (!shifts) return { hours: 0, shifts: 0 };
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
    const weekMs = weekStart.getTime();
    const weekShifts = shifts.filter(
      (s) => s.status === "completed" && s.clockIn >= weekMs
    );
    return {
      hours: weekShifts.reduce((sum, s) => sum + (s.totalHours || 0), 0),
      shifts: weekShifts.length,
    };
  }, [shifts]);

  const isOnDuty = !!activeShift;

  // Quick access tiles
  const quickTiles = [
    {
      label: "Time Clock",
      icon: Clock,
      href: "/driver/clock",
      bg: "bg-blue-50",
      iconColor: "text-blue-500",
    },
    {
      label: "Timesheet",
      icon: CalendarDays,
      href: "/driver/history",
      bg: "bg-emerald-50",
      iconColor: "text-emerald-500",
    },
    {
      label: "Requests",
      icon: FileText,
      href: "/driver/time-off",
      bg: "bg-orange-50",
      iconColor: "text-orange-500",
    },
    {
      label: "SOPs",
      icon: BookOpen,
      href: "/driver/sops",
      bg: "bg-violet-50",
      iconColor: "text-violet-500",
    },
  ];

  // Second row of tiles
  const quickTiles2 = [
    {
      label: "Truck Check",
      icon: ClipboardCheck,
      href: "/driver/truck-check",
      bg: "bg-amber-50",
      iconColor: "text-amber-500",
    },
    {
      label: "Payslips",
      icon: DollarSign,
      href: "/driver/payslips",
      bg: "bg-green-50",
      iconColor: "text-green-500",
    },
    {
      label: "My Level",
      icon: TrendingUp,
      href: "/driver/progression",
      bg: "bg-purple-50",
      iconColor: "text-purple-500",
    },
    {
      label: "Profile",
      icon: User,
      href: "/driver/profile",
      bg: "bg-slate-100",
      iconColor: "text-slate-500",
    },
  ];

  return (
    <div className="px-4 py-5 space-y-5 driver-page-enter">
      {/* Quick Access Tiles */}
      <div className="grid grid-cols-4 gap-3">
        {quickTiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <Link key={tile.href} href={tile.href}>
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={`w-14 h-14 rounded-2xl ${tile.bg} flex items-center justify-center shadow-sm active:scale-95 transition-transform`}
                >
                  <Icon className={`w-6 h-6 ${tile.iconColor}`} />
                </div>
                <span className="text-[11px] font-medium text-slate-600 text-center leading-tight">
                  {tile.label}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Second Row: Truck Check + Payslips + Profile */}
      <div className="grid grid-cols-4 gap-3">
        {quickTiles2.map((tile) => {
          const Icon = tile.icon;
          return (
            <Link key={tile.href} href={tile.href}>
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={`w-14 h-14 rounded-2xl ${tile.bg} flex items-center justify-center shadow-sm active:scale-95 transition-transform`}
                >
                  <Icon className={`w-6 h-6 ${tile.iconColor}`} />
                </div>
                <span className="text-[11px] font-medium text-slate-600 text-center leading-tight">
                  {tile.label}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Clock In / Status Button */}
      <Link href="/driver/clock">
        <div
          className={`w-full rounded-2xl py-4 px-5 flex items-center justify-center gap-3 shadow-md transition-all active:scale-[0.98] ${
            isOnDuty
              ? "bg-gradient-to-r from-emerald-500 to-emerald-600 text-white"
              : "bg-gradient-to-r from-blue-500 to-blue-600 text-white"
          }`}
        >
          <Timer className="w-5 h-5" />
          <span className="text-base font-semibold">
            {isOnDuty ? "On Duty — Tap to View" : "Clock In"}
          </span>
          <ChevronRight className="w-4 h-4 ml-auto opacity-70" />
        </div>
      </Link>

      {/* Week Summary Card */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
          This Week
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-900">
              {weekStats.hours.toFixed(1)}
            </p>
            <p className="text-xs text-slate-400">Hours</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-slate-900">
              {weekStats.shifts}
            </p>
            <p className="text-xs text-slate-400">Shifts</p>
          </div>
        </div>
      </div>

      {/* Celebrations Feed */}
      {celebrations && celebrations.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Celebrations
          </p>
          <div className="space-y-2">
            {celebrations.slice(0, 3).map((c, i) => (
              <div
                key={i}
                className={`rounded-2xl p-4 flex items-center gap-3 ${
                  c.type === "birthday"
                    ? "bg-gradient-to-r from-pink-50 to-rose-50 border border-pink-100"
                    : "bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-100"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    c.type === "birthday"
                      ? "bg-pink-100 text-pink-500"
                      : "bg-amber-100 text-amber-500"
                  }`}
                >
                  {c.type === "birthday" ? (
                    <Cake className="w-5 h-5" />
                  ) : (
                    <Award className="w-5 h-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {c.driverName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {c.type === "birthday"
                      ? c.isToday
                        ? "Birthday today!"
                        : `Birthday in ${c.daysUntil} day${c.daysUntil === 1 ? "" : "s"}`
                      : c.isToday
                      ? `${c.years} year${c.years === 1 ? "" : "s"} today!`
                      : `${c.years} year${c.years === 1 ? "" : "s"} in ${c.daysUntil} day${c.daysUntil === 1 ? "" : "s"}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Shifts */}
      {shifts && shifts.filter((s) => s.status === "completed").length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Recent Shifts
            </p>
            <Link href="/driver/history">
              <span className="text-xs font-medium text-blue-500">
                View All
              </span>
            </Link>
          </div>
          <div className="space-y-2">
            {shifts
              .filter((s) => s.status === "completed")
              .slice(0, 3)
              .map((shift) => (
                <div
                  key={shift.id}
                  className="bg-white rounded-xl p-3 border border-slate-100 shadow-sm flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                    <Truck className="w-5 h-5 text-slate-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {new Date(shift.clockIn).toLocaleDateString("en-NZ", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                    <p className="text-xs text-slate-400">
                      {shift.vehicle || "No vehicle"} &middot;{" "}
                      {new Date(shift.clockIn).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      –{" "}
                      {shift.clockOut
                        ? new Date(shift.clockOut).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-blue-600 font-mono shrink-0">
                    {formatHours(shift.totalHours || 0)}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
