/*
 * Driver Detail — Full individual driver profile with history
 * Design: EveryDollar-inspired — clean white, generous spacing, soft accents
 */
import { useParams, Link } from "wouter";
import {
  ArrowLeft,
  Clock,
  MapPin,
  AlertTriangle,
  Calendar,
  TrendingUp,
  CheckCircle,
  FileText,
  DollarSign,
  Plus,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  getEmployeeById,
  getWeeklyHoursForEmployee,
  getEmployeeWeeklyTrend,
  currentWeekEntries,
  sickLeaveRecords,
  getSickDaysForEmployee,
  alerts,
  type Employee,
} from "@/lib/data";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  ReferenceLine,
  BarChart,
  Bar,
} from "recharts";

const chartTooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: "8px",
  fontSize: "12px",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
};

const tickStyle = { fontSize: 11, fill: "#94a3b8" };

function StatusBadge({ status }: { status: Employee["status"] }) {
  const config: Record<string, { label: string; cls: string }> = {
    active: { label: "Active", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    "on-leave": { label: "On Leave", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    sick: { label: "Sick", cls: "bg-red-50 text-red-700 border-red-200" },
    inactive: { label: "Inactive", cls: "bg-gray-50 text-gray-500 border-gray-200" },
  };
  const c = config[status] || config.active;
  return <span className={`status-pill text-[11px] border ${c.cls}`}>{c.label}</span>;
}

export default function DriverDetail() {
  const params = useParams<{ id: string }>();
  const employee = getEmployeeById(params.id || "");

  if (!employee) {
    return (
      <div className="space-y-6">
        <Link href="/team" className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Team
        </Link>
        <div className="tile text-center py-16">
          <p className="text-foreground font-semibold">Employee not found</p>
          <p className="text-sm text-muted-foreground mt-1">The requested employee could not be located.</p>
        </div>
      </div>
    );
  }

  const weeklyHours = getWeeklyHoursForEmployee(employee.id);
  const entries = currentWeekEntries.filter(e => e.employeeId === employee.id);
  const corrections = entries.filter(e => e.correctionRequest).length;
  const sickDays4w = getSickDaysForEmployee(employee.id, 4);
  const sickDays8w = getSickDaysForEmployee(employee.id, 8);
  const onSiteCount = entries.filter(e => e.location === "on-site").length;
  const trendData = getEmployeeWeeklyTrend(employee.id);
  const employeeAlerts = alerts.filter(a => a.employeeId === employee.id && !a.acknowledged);
  const employeeSickRecords = sickLeaveRecords.filter(r => r.employeeId === employee.id);

  const hoursStatus =
    weeklyHours >= 50 ? "critical" :
    weeklyHours >= 45 ? "warning" : "normal";

  const avgHours = trendData.length > 0
    ? (trendData.reduce((sum, d) => sum + d.hours, 0) / trendData.length).toFixed(1)
    : "0";

  const maxHours = trendData.length > 0
    ? Math.max(...trendData.map(d => d.hours))
    : 0;

  // Sick days by day of week for this employee
  const sickByDay = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(day => ({
    day: day.slice(0, 3),
    count: employeeSickRecords.filter(r => r.dayOfWeek === day).length,
  }));

  // Bonus state
  const [showBonusForm, setShowBonusForm] = useState(false);
  const [bonusAmount, setBonusAmount] = useState("100");
  const [bonusType, setBonusType] = useState("South Run");
  const [bonusDescription, setBonusDescription] = useState("");

  const handleAddBonus = () => {
    toast.success(`$${bonusAmount} ${bonusType} bonus added for ${employee.name}`);
    setShowBonusForm(false);
    setBonusAmount("100");
    setBonusType("South Run");
    setBonusDescription("");
  };

  return (
    <div className="space-y-8">
      {/* Back link */}
      <Link href="/team" className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors font-medium">
        <ArrowLeft className="w-4 h-4" />
        Back to Team
      </Link>

      {/* Header card */}
      <div className="tile">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
              hoursStatus === "critical" ? "bg-red-50" :
              hoursStatus === "warning" ? "bg-amber-50" : "bg-blue-50"
            }`}>
              <span className={`text-lg font-bold ${
                hoursStatus === "critical" ? "text-red-600" :
                hoursStatus === "warning" ? "text-amber-600" : "text-blue-600"
              }`}>
                {employee.name.split(" ").map(n => n[0]).join("")}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">{employee.name}</h1>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-sm text-muted-foreground capitalize">{employee.role} — {employee.payType}</span>
                <span className="text-sm text-muted-foreground data-value">{employee.ipayrollId}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={employee.status} />
            <button
              onClick={() => setShowBonusForm(!showBonusForm)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium hover:bg-emerald-100 transition"
            >
              <DollarSign className="w-3.5 h-3.5" />
              Add Bonus
            </button>
          </div>
        </div>

        {/* Bonus form */}
        {showBonusForm && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <h3 className="text-sm font-semibold text-foreground mb-3">Add Bonus</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
              {/* Quick presets */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Quick Add</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setBonusAmount("100"); setBonusType("South Run"); }}
                    className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium border transition ${
                      bonusType === "South Run" && bonusAmount === "100"
                        ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    South Run — $100
                  </button>
                  <button
                    onClick={() => { setBonusAmount(""); setBonusType(""); }}
                    className="px-3 py-2 rounded-lg text-xs font-medium border bg-white border-gray-200 text-gray-600 hover:bg-gray-50 transition"
                  >
                    Custom
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Type</label>
                <input
                  type="text"
                  value={bonusType}
                  onChange={(e) => setBonusType(e.target.value)}
                  placeholder="e.g. South Run"
                  className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm text-foreground"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Amount ($)</label>
                <input
                  type="number"
                  value={bonusAmount}
                  onChange={(e) => setBonusAmount(e.target.value)}
                  placeholder="100"
                  className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm text-foreground"
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Note (optional)</label>
              <input
                type="text"
                value={bonusDescription}
                onChange={(e) => setBonusDescription(e.target.value)}
                placeholder="e.g. Delivered to Christchurch"
                className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm text-foreground"
              />
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowBonusForm(false)}>Cancel</Button>
              <Button
                size="sm"
                onClick={handleAddBonus}
                disabled={!bonusAmount || !bonusType}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add ${bonusAmount || "0"} Bonus
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Active alerts for this employee */}
      {employeeAlerts.length > 0 && (
        <div className="space-y-3">
          {employeeAlerts.map(alert => (
            <div key={alert.id} className={`tile border-l-4 ${
              alert.type === "critical" ? "border-l-red-500 bg-red-50/50" :
              alert.type === "warning" ? "border-l-amber-500 bg-amber-50/50" :
              "border-l-blue-500 bg-blue-50/50"
            }`}>
              <div className="flex items-start gap-3">
                <AlertTriangle className={`w-5 h-5 shrink-0 mt-0.5 ${
                  alert.type === "critical" ? "text-red-600" : "text-amber-600"
                }`} />
                <div>
                  <p className="text-sm font-semibold text-foreground">{alert.title}</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{alert.description}</p>
                  {alert.metric && (
                    <span className="inline-block mt-2 text-[11px] font-medium px-2.5 py-1 rounded-md bg-white border border-gray-200">
                      {alert.metric}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          {
            label: "This Week",
            value: employee.status === "sick" ? "—" : `${weeklyHours.toFixed(1)}h`,
            color: hoursStatus === "critical" ? "text-red-600" : hoursStatus === "warning" ? "text-amber-600" : "text-foreground",
            icon: Clock,
            iconBg: "bg-blue-50",
            iconColor: "text-blue-600",
          },
          {
            label: "8-Week Avg",
            value: `${avgHours}h`,
            color: "text-foreground",
            icon: TrendingUp,
            iconBg: "bg-blue-50",
            iconColor: "text-blue-600",
          },
          {
            label: "Peak Week",
            value: `${maxHours}h`,
            color: maxHours >= 50 ? "text-red-600" : "text-foreground",
            icon: TrendingUp,
            iconBg: "bg-amber-50",
            iconColor: "text-amber-600",
          },
          {
            label: "Sick Days (4w)",
            value: `${sickDays4w}`,
            color: sickDays4w >= 3 ? "text-red-600" : sickDays4w >= 2 ? "text-amber-600" : "text-foreground",
            icon: Calendar,
            iconBg: "bg-red-50",
            iconColor: "text-red-600",
          },
          {
            label: "Corrections",
            value: `${corrections}`,
            color: corrections > 0 ? "text-amber-600" : "text-foreground",
            icon: CheckCircle,
            iconBg: "bg-emerald-50",
            iconColor: "text-emerald-600",
          },
        ].map((stat, i) => (
          <div key={i} className="tile">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-6 h-6 rounded-md ${stat.iconBg} flex items-center justify-center`}>
                <stat.icon className={`w-3.5 h-3.5 ${stat.iconColor}`} />
              </div>
              <span className="text-[11px] text-muted-foreground font-medium">{stat.label}</span>
            </div>
            <p className={`text-xl font-bold data-value ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Hours trend */}
        <div className="tile">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-blue-600" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">Weekly Hours — 8 Week Trend</h2>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                <XAxis dataKey="week" tick={tickStyle} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 60]} tick={tickStyle} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <ReferenceLine y={40} stroke="#3b82f6" strokeDasharray="4 4" strokeOpacity={0.3} label={{ value: "40h", position: "right", fontSize: 10, fill: "#94a3b8" }} />
                <ReferenceLine y={50} stroke="#ef4444" strokeDasharray="4 4" strokeOpacity={0.3} label={{ value: "50h", position: "right", fontSize: 10, fill: "#ef4444" }} />
                <Line
                  type="monotone"
                  dataKey="hours"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  dot={{ fill: "#3b82f6", r: 4, strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: "#3b82f6" }}
                  name="Hours"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sick days by day of week */}
        <div className="tile">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center">
              <Calendar className="w-4 h-4 text-red-600" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">Sick Days by Day of Week</h2>
          </div>
          {sickDays8w > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sickByDay} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                  <XAxis dataKey="day" tick={tickStyle} axisLine={false} tickLine={false} />
                  <YAxis tick={tickStyle} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Bar dataKey="count" fill="#f59e0b" fillOpacity={0.7} radius={[6, 6, 0, 0]} maxBarSize={40} name="Sick Days" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center">
              <div className="text-center">
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-sm text-foreground font-medium">No sick days</p>
                <p className="text-xs text-muted-foreground mt-1">No sick leave recorded in the last 8 weeks</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Current week timesheet */}
      <div className="tile overflow-hidden p-0">
        <div className="px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-foreground">Current Week Timesheet</h2>
            <span className="text-[11px] text-muted-foreground ml-2">24 Feb — 28 Feb 2026</span>
          </div>
        </div>
        {entries.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Date</th>
                  <th className="text-left px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Clock In</th>
                  <th className="text-left px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Clock Out</th>
                  <th className="text-right px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Hours</th>
                  <th className="text-center px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Location</th>
                  <th className="text-center px-5 py-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody>
                {entries.map(entry => {
                  const date = new Date(entry.date);
                  const dayName = date.toLocaleDateString("en-NZ", { weekday: "short" });
                  const dateStr = date.toLocaleDateString("en-NZ", { day: "numeric", month: "short" });

                  return (
                    <tr key={entry.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-3.5">
                        <div>
                          <p className="text-sm font-medium text-foreground">{dayName}</p>
                          <p className="text-[11px] text-muted-foreground">{dateStr}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 data-value text-foreground">{entry.clockIn}</td>
                      <td className="px-5 py-3.5 data-value text-foreground">{entry.clockOut}</td>
                      <td className="px-5 py-3.5 text-right data-value font-semibold text-foreground">{entry.totalHours.toFixed(1)}h</td>
                      <td className="px-5 py-3.5 text-center">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                          entry.location === "on-site" ? "text-amber-600" : "text-muted-foreground"
                        }`}>
                          <MapPin className="w-3 h-3" />
                          {entry.location === "on-site" ? "On-site" : "Yard"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        {entry.correctionRequest ? (
                          <div>
                            <span className={`status-pill text-[11px] ${entry.approved ? "severity-good" : "severity-warning"}`}>
                              {entry.approved ? "Approved" : "Pending"}
                            </span>
                            {entry.notes && (
                              <p className="text-[10px] text-muted-foreground mt-1 max-w-[160px]">{entry.notes}</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-emerald-600 font-medium">OK</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50/80">
                  <td colSpan={3} className="px-5 py-3 text-sm font-semibold text-foreground">Total</td>
                  <td className="px-5 py-3 text-right text-sm font-bold data-value text-foreground">{weeklyHours.toFixed(1)}h</td>
                  <td colSpan={2} className="px-5 py-3 text-center text-[11px] text-muted-foreground">
                    {entries.length} day{entries.length !== 1 ? "s" : ""} worked
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <Calendar className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-foreground font-medium">No entries this week</p>
            <p className="text-xs text-muted-foreground mt-1">
              {employee.status === "sick" ? "Currently on sick leave" : "No clock-in records found"}
            </p>
          </div>
        )}
      </div>

      {/* Sick leave history */}
      {employeeSickRecords.length > 0 && (
        <div className="tile">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center">
              <Calendar className="w-4 h-4 text-red-600" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">Sick Leave History</h2>
            <span className="text-[11px] text-muted-foreground ml-2">{employeeSickRecords.length} day{employeeSickRecords.length !== 1 ? "s" : ""} recorded</span>
          </div>
          <div className="space-y-2">
            {employeeSickRecords.map((record, i) => {
              const date = new Date(record.date);
              return (
                <div key={i} className="flex items-center gap-3 py-2 px-3 rounded-lg bg-gray-50 border border-gray-100">
                  <div className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
                  <span className="text-sm text-foreground font-medium">
                    {date.toLocaleDateString("en-NZ", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  </span>
                  <span className="text-[11px] text-muted-foreground">({record.dayOfWeek})</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
