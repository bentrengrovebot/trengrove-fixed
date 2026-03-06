/*
 * Dashboard — Main overview page
 * Design: EveryDollar-inspired — clean white cards, subtle borders, meaningful color accents
 * Includes: Active Drivers Today widget + Celebrations feed
 */
import { useMemo } from "react";
import {
  Users,
  Clock,
  AlertTriangle,
  CheckCircle,
  Brain,
  ArrowUpRight,
  ArrowDownRight,
  MapPin,
  Cake,
  Award,
  PartyPopper,
  Loader2,
} from "lucide-react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import {
  getDrivers,
  getWeeklyHoursForEmployee,
  alerts,
  getCriticalAlerts,
  getActiveAlerts,
  weeklySummaries,
  currentWeekEntries,
  aiInsights,
} from "@/lib/workforce-data";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  ReferenceLine,
  AreaChart,
  Area,
} from "recharts";

function KPITile({
  label,
  value,
  subtext,
  icon: Icon,
  trend,
  trendDirection,
  iconBg = "bg-primary/10",
  iconColor = "text-primary",
}: {
  label: string;
  value: string;
  subtext?: string;
  icon: React.ElementType;
  trend?: string;
  trendDirection?: "up" | "down";
  iconBg?: string;
  iconColor?: string;
}) {
  return (
    <div className="tile">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
        {trend && (
          <div className={`flex items-center gap-0.5 text-xs font-medium ${
            trendDirection === "down" ? "text-green-600" : "text-amber-600"
          }`}>
            {trendDirection === "up" ? (
              <ArrowUpRight className="w-3.5 h-3.5" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5" />
            )}
            <span>{trend}</span>
          </div>
        )}
      </div>
      <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider mb-1">{label}</p>
      <p className="text-2xl font-bold text-foreground data-value">{value}</p>
      {subtext && <p className="text-xs text-muted-foreground mt-1.5">{subtext}</p>}
    </div>
  );
}

/** Format a UTC timestamp to a friendly time string */
function formatClockInTime(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/** Format duration from clock-in to now */
function formatDuration(clockInMs: number): string {
  const diff = Date.now() - clockInMs;
  const hours = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

/** Compute upcoming celebrations from driver data */
function useCelebrations(driversData: Array<{ id: number; name: string; birthday: string | null; startDate: string | null }> | undefined) {
  return useMemo(() => {
    if (!driversData) return [];
    const today = new Date();
    const todayMonth = today.getMonth();
    const todayDate = today.getDate();
    const currentYear = today.getFullYear();

    const celebrations: Array<{
      id: string;
      driverName: string;
      type: "birthday" | "anniversary";
      label: string;
      daysAway: number;
      isToday: boolean;
    }> = [];

    for (const driver of driversData) {
      // Birthday check
      if (driver.birthday) {
        const [, bMonth, bDay] = driver.birthday.split("-").map(Number);
        const bDate = new Date(currentYear, bMonth - 1, bDay);
        if (bDate < today && !(bDate.getMonth() === todayMonth && bDate.getDate() === todayDate)) {
          bDate.setFullYear(currentYear + 1);
        }
        const diffMs = bDate.getTime() - today.getTime();
        const daysAway = Math.ceil(diffMs / 86400000);
        const isToday = bDate.getMonth() === todayMonth && bDate.getDate() === todayDate;

        if (daysAway <= 30 || isToday) {
          celebrations.push({
            id: `bday-${driver.id}`,
            driverName: driver.name,
            type: "birthday",
            label: isToday ? "Birthday today!" : `Birthday in ${daysAway} day${daysAway !== 1 ? "s" : ""}`,
            daysAway: isToday ? 0 : daysAway,
            isToday,
          });
        }
      }

      // Work anniversary check
      if (driver.startDate) {
        const [sYear, sMonth, sDay] = driver.startDate.split("-").map(Number);
        const annivDate = new Date(currentYear, sMonth - 1, sDay);
        if (annivDate < today && !(annivDate.getMonth() === todayMonth && annivDate.getDate() === todayDate)) {
          annivDate.setFullYear(currentYear + 1);
        }
        const yearsOfService = annivDate.getFullYear() - sYear;
        const diffMs = annivDate.getTime() - today.getTime();
        const daysAway = Math.ceil(diffMs / 86400000);
        const isToday = annivDate.getMonth() === todayMonth && annivDate.getDate() === todayDate;

        if ((daysAway <= 30 || isToday) && yearsOfService > 0) {
          celebrations.push({
            id: `anniv-${driver.id}`,
            driverName: driver.name,
            type: "anniversary",
            label: isToday
              ? `${yearsOfService} year${yearsOfService !== 1 ? "s" : ""} today!`
              : `${yearsOfService} year${yearsOfService !== 1 ? "s" : ""} in ${daysAway} day${daysAway !== 1 ? "s" : ""}`,
            daysAway: isToday ? 0 : daysAway,
            isToday,
          });
        }
      }
    }

    celebrations.sort((a, b) => a.daysAway - b.daysAway);
    return celebrations;
  }, [driversData]);
}

export default function Dashboard() {
  const drivers = getDrivers();
  const activeDrivers = drivers.filter(d => d.status === "active");
  const sickDrivers = drivers.filter(d => d.status === "sick");
  const criticalAlerts = getCriticalAlerts();
  const activeAlerts = getActiveAlerts();
  const corrections = currentWeekEntries.filter(e => e.correctionRequest).length;
  const currentWeek = weeklySummaries[weeklySummaries.length - 1];
  const prevWeek = weeklySummaries[weeklySummaries.length - 2];

  // Live data from database
  const { data: clockedInDrivers, isLoading: clockedInLoading } = trpc.driver.admin.getActiveClockedIn.useQuery(
    undefined,
    { refetchInterval: 30000 } // Refresh every 30 seconds
  );
  const { data: celebrationDrivers, isLoading: celebrationsLoading } = trpc.driver.admin.getCelebrations.useQuery();
  const celebrations = useCelebrations(celebrationDrivers);

  const driverHoursData = drivers.map(d => ({
    name: d.name.split(" ")[0],
    hours: getWeeklyHoursForEmployee(d.id),
    fullName: d.name,
  })).sort((a, b) => b.hours - a.hours);

  const trendData = weeklySummaries.map(w => ({
    week: w.weekLabel,
    hours: w.avgHoursPerDriver,
  }));

  const hoursChange = ((currentWeek.avgHoursPerDriver - prevWeek.avgHoursPerDriver) / prevWeek.avgHoursPerDriver * 100).toFixed(1);
  const correctionsChange = currentWeek.corrections - prevWeek.corrections;

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Operations Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Week of 24 February 2026 — Pay period overview
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPITile
          label="Active Drivers"
          value={`${activeDrivers.length}/${drivers.length}`}
          subtext={sickDrivers.length > 0 ? `${sickDrivers.length} on sick leave` : "All active"}
          icon={Users}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
        />
        <KPITile
          label="Avg Hours / Driver"
          value={`${currentWeek.avgHoursPerDriver}h`}
          subtext="Target: 40h"
          icon={Clock}
          trend={`${hoursChange}%`}
          trendDirection={Number(hoursChange) > 0 ? "up" : "down"}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <KPITile
          label="Active Alerts"
          value={String(activeAlerts.length)}
          subtext={criticalAlerts.length > 0 ? `${criticalAlerts.length} critical` : "No critical alerts"}
          icon={AlertTriangle}
          iconBg={criticalAlerts.length > 0 ? "bg-red-50" : "bg-amber-50"}
          iconColor={criticalAlerts.length > 0 ? "text-red-600" : "text-amber-600"}
        />
        <KPITile
          label="Clocked In Now"
          value={clockedInLoading ? "..." : String(clockedInDrivers?.length || 0)}
          subtext="Live — refreshes every 30s"
          icon={MapPin}
          iconBg="bg-green-50"
          iconColor="text-green-600"
        />
      </div>

      {/* Active Drivers Today + Celebrations row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Active Drivers Today */}
        <div className="tile">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-green-50 flex items-center justify-center">
                <MapPin className="w-4 h-4 text-green-600" />
              </div>
              <h2 className="text-sm font-semibold text-foreground">Clocked In Today</h2>
            </div>
            <Link href="/workforce/drivers">
              <span className="text-xs text-primary font-medium hover:underline cursor-pointer">Manage drivers</span>
            </Link>
          </div>
          {clockedInLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : !clockedInDrivers || clockedInDrivers.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No drivers clocked in right now</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Drivers will appear here when they clock in</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {clockedInDrivers.map((d) => (
                <div
                  key={d.shiftId}
                  className="flex items-center gap-3 p-3 rounded-lg bg-green-50/50 border border-green-100"
                >
                  <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-green-700">
                      {d.driverName.charAt(0)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{d.driverName}</p>
                    <p className="text-xs text-muted-foreground">
                      {d.vehicle || "No vehicle"} · Clocked in {formatClockInTime(d.clockIn)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-green-700">{formatDuration(d.clockIn)}</p>
                    <div className="flex items-center gap-1 justify-end">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-[10px] text-green-600 font-medium">Active</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Celebrations Feed */}
        <div className="tile">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-pink-50 flex items-center justify-center">
                <PartyPopper className="w-4 h-4 text-pink-600" />
              </div>
              <h2 className="text-sm font-semibold text-foreground">Celebrations</h2>
            </div>
            <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Next 30 days</span>
          </div>
          {celebrationsLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : celebrations.length === 0 ? (
            <div className="text-center py-8">
              <Cake className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No upcoming celebrations</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Add birthdays and start dates in Driver Management</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {celebrations.slice(0, 6).map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center gap-3 p-3 rounded-lg ${
                    c.isToday
                      ? "bg-gradient-to-r from-pink-50 to-amber-50 border border-pink-200"
                      : "bg-secondary/50 border border-border"
                  }`}
                >
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    c.type === "birthday"
                      ? "bg-pink-100"
                      : "bg-amber-100"
                  }`}>
                    {c.type === "birthday" ? (
                      <Cake className="w-4 h-4 text-pink-600" />
                    ) : (
                      <Award className="w-4 h-4 text-amber-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {c.driverName}
                      {c.isToday && " 🎉"}
                    </p>
                    <p className={`text-xs ${c.isToday ? "text-pink-600 font-medium" : "text-muted-foreground"}`}>
                      {c.type === "birthday" ? "🎂 " : "⭐ "}
                      {c.label}
                    </p>
                  </div>
                  {c.isToday && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-200 text-pink-800 shrink-0">
                      TODAY
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Driver Hours Bar Chart */}
        <div className="tile">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-foreground">Hours by Driver — This Week</h2>
            <Link href="/team">
              <span className="text-xs text-primary font-medium hover:underline cursor-pointer">View all</span>
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={driverHoursData} layout="vertical" margin={{ left: 10, right: 20, top: 5, bottom: 5 }}>
                <XAxis type="number" domain={[0, 55]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} width={60} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                  }}
                  formatter={(value: number, _name: string, props: any) => [
                    `${value.toFixed(1)}h`,
                    props.payload.fullName,
                  ]}
                />
                <ReferenceLine x={40} stroke="#3b82f6" strokeDasharray="4 4" strokeOpacity={0.4} />
                <ReferenceLine x={50} stroke="#ef4444" strokeDasharray="4 4" strokeOpacity={0.4} />
                <Bar
                  dataKey="hours"
                  radius={[0, 6, 6, 0]}
                  fill="#3b82f6"
                  maxBarSize={18}
                  fillOpacity={0.85}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-5 mt-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="w-4 h-0 border-t border-dashed border-blue-400" />
              40h standard
            </span>
            <span className="flex items-center gap-2">
              <span className="w-4 h-0 border-t border-dashed border-red-400" />
              50h fatigue threshold
            </span>
          </div>
        </div>

        {/* Team Hours Trend */}
        <div className="tile">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-foreground">Team Avg Hours — 8 Week Trend</h2>
            <Link href="/trends">
              <span className="text-xs text-primary font-medium hover:underline cursor-pointer">View trends</span>
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ left: 0, right: 20, top: 5, bottom: 5 }}>
                <defs>
                  <linearGradient id="hoursGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis domain={[35, 46]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                  }}
                />
                <ReferenceLine y={40} stroke="#3b82f6" strokeDasharray="4 4" strokeOpacity={0.3} label={{ value: "40h", position: "right", fontSize: 10, fill: "#94a3b8" }} />
                <Area type="monotone" dataKey="hours" stroke="#3b82f6" fill="url(#hoursGradient)" strokeWidth={2} name="Avg Hours" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom row: Alerts + AI Insight preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Alerts */}
        <div className="tile">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-foreground">Active Alerts</h2>
            <Link href="/alerts">
              <span className="text-xs text-primary font-medium hover:underline cursor-pointer">View all</span>
            </Link>
          </div>
          <div className="space-y-3">
            {alerts.filter(a => !a.acknowledged).slice(0, 4).map(alert => (
              <div
                key={alert.id}
                className={`flex items-start gap-3 p-3.5 rounded-lg ${
                  alert.type === "critical"
                    ? "bg-red-50 border border-red-100"
                    : alert.type === "warning"
                    ? "bg-amber-50 border border-amber-100"
                    : "bg-secondary border border-border"
                }`}
              >
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                  alert.type === "critical" ? "bg-red-500" :
                  alert.type === "warning" ? "bg-amber-500" : "bg-blue-500"
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{alert.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{alert.description}</p>
                  {alert.metric && (
                    <span className="inline-block mt-2 text-[11px] data-value px-2 py-0.5 rounded-md bg-white border border-border text-foreground font-medium">
                      {alert.metric}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Insight Preview */}
        <div className="tile">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-violet-50 flex items-center justify-center">
                <Brain className="w-4 h-4 text-violet-600" />
              </div>
              <h2 className="text-sm font-semibold text-foreground">Latest AI Insights</h2>
            </div>
            <Link href="/insights">
              <span className="text-xs text-primary font-medium hover:underline cursor-pointer">View all</span>
            </Link>
          </div>
          <div className="space-y-3">
            {aiInsights.slice(0, 3).map(insight => (
              <div key={insight.id} className="p-3.5 rounded-lg bg-secondary/50 border border-border">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className={`w-2 h-2 rounded-full ${
                    insight.severity === "high" ? "bg-red-500" :
                    insight.severity === "medium" ? "bg-amber-500" : "bg-emerald-500"
                  }`} />
                  <span className="text-xs font-semibold text-foreground">{insight.title}</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{insight.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
