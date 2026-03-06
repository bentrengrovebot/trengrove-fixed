/*
 * Trends — Historical workforce data charts
 * Design: EveryDollar-inspired — clean white cards, soft chart colors, generous spacing
 */
import { useState } from "react";
import {
  TrendingUp,
  Clock,
  AlertTriangle,
  Users,
  CheckCircle,
} from "lucide-react";
import {
  weeklySummaries,
  getDrivers,
  getEmployeeWeeklyTrend,
  sickLeaveRecords,
} from "@/lib/data";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  ReferenceLine,
} from "recharts";

const chartTooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e2e8f0",
  borderRadius: "8px",
  fontSize: "12px",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
};

const tickStyle = { fontSize: 11, fill: "#94a3b8" };

export default function Trends() {
  const drivers = getDrivers();
  const [selectedDriver, setSelectedDriver] = useState(drivers[0]?.id || "");

  const driverTrend = getEmployeeWeeklyTrend(selectedDriver);
  const selectedDriverName = drivers.find(d => d.id === selectedDriver)?.name || "";

  const correctionsTrend = weeklySummaries.map(w => ({
    week: w.weekLabel,
    corrections: w.corrections,
  }));

  const dayOfWeekData = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map(day => ({
    day: day.slice(0, 3),
    count: sickLeaveRecords.filter(r => r.dayOfWeek === day).length,
  }));

  const overtimeTrend = weeklySummaries.map(w => ({
    week: w.weekLabel,
    overtime: w.overtimeHours,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Trends & Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">
          8-week historical view — data from Connecteam via Zapier
        </p>
      </div>

      {/* Top row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="tile">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
              <Clock className="w-4 h-4 text-blue-600" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">Team Avg Hours / Driver</h2>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklySummaries.map(w => ({ week: w.weekLabel, hours: w.avgHoursPerDriver }))} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                <defs>
                  <linearGradient id="avgGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="week" tick={tickStyle} axisLine={false} tickLine={false} />
                <YAxis domain={['auto', 'auto']} tick={tickStyle} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <ReferenceLine y={40} stroke="#3b82f6" strokeDasharray="4 4" strokeOpacity={0.3} />
                <Area type="monotone" dataKey="hours" stroke="#3b82f6" fill="url(#avgGrad)" strokeWidth={2} name="Avg Hours" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="tile">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">Team Overtime Hours</h2>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overtimeTrend} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                <XAxis dataKey="week" tick={tickStyle} axisLine={false} tickLine={false} />
                <YAxis tick={tickStyle} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="overtime" fill="#f59e0b" fillOpacity={0.7} radius={[6, 6, 0, 0]} maxBarSize={32} name="Overtime Hrs" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Middle row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="tile">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
                <Users className="w-4 h-4 text-blue-600" />
              </div>
              <h2 className="text-sm font-semibold text-foreground">Individual Driver Hours</h2>
            </div>
            <select
              value={selectedDriver}
              onChange={(e) => setSelectedDriver(e.target.value)}
              className="text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              {drivers.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={driverTrend} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                <XAxis dataKey="week" tick={tickStyle} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 60]} tick={tickStyle} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <ReferenceLine y={40} stroke="#3b82f6" strokeDasharray="4 4" strokeOpacity={0.3} />
                <ReferenceLine y={50} stroke="#ef4444" strokeDasharray="4 4" strokeOpacity={0.3} />
                <Line
                  type="monotone"
                  dataKey="hours"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ fill: "#3b82f6", r: 4, strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: "#3b82f6" }}
                  name={selectedDriverName}
                />
              </LineChart>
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

        <div className="tile">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">Clock Corrections / Week</h2>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={correctionsTrend} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                <XAxis dataKey="week" tick={tickStyle} axisLine={false} tickLine={false} />
                <YAxis tick={tickStyle} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="corrections" radius={[6, 6, 0, 0]} maxBarSize={32} name="Corrections" fill="#10b981" fillOpacity={0.7} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-muted-foreground mt-3">
            Corrections dropped from ~14/week to 2/week after geofencing was enabled in week of 17 Feb.
          </p>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="tile">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">Sick Days by Day of Week</h2>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dayOfWeekData} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                <XAxis dataKey="day" tick={tickStyle} axisLine={false} tickLine={false} />
                <YAxis tick={tickStyle} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="count" fill="#f59e0b" fillOpacity={0.7} radius={[6, 6, 0, 0]} maxBarSize={40} name="Sick Days" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-muted-foreground mt-3">
            Monday sick days are the most common — worth monitoring whether this reflects a recurring pattern for specific team members.
          </p>
        </div>

        <div className="tile">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-blue-600" />
            </div>
            <h2 className="text-sm font-semibold text-foreground">Weekly Sick Days</h2>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySummaries.map(w => ({ week: w.weekLabel, sickDays: w.sickDays }))} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                <XAxis dataKey="week" tick={tickStyle} axisLine={false} tickLine={false} />
                <YAxis tick={tickStyle} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="sickDays" fill="#ef4444" fillOpacity={0.6} radius={[6, 6, 0, 0]} maxBarSize={32} name="Sick Days" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-muted-foreground mt-3">
            Sick days have varied week to week. Spikes often correlate with seasonal illness or individual patterns worth tracking.
          </p>
        </div>
      </div>
    </div>
  );
}
