/*
 * Overview — Fleet dashboard with real HiTrak data
 * Clean EveryDollar-inspired design, Plus Jakarta Sans
 * Now uses DataContext for dynamic week data from the database
 */
import { useMemo } from "react";
import {
  FLEET,
  formatCurrency,
  formatPercent,
  isExcluded,
  type DailyRun,
  type Consignment,
} from "@/lib/data";
import { useData } from "@/contexts/DataContext";
import GaugeKPI from "@/components/GaugeKPI";
import { Info, Database, HardDrive } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";

// Compute stats from runs arrays (replaces the global helper functions)
function computeVehicleStats(runs: DailyRun[]) {
  const stats: Record<string, { revenue: number; cost: number; consignments: number; hours: number; days: number; drivers: Set<string> }> = {};
  for (const run of runs) {
    if (isExcluded(run.driver, run.vehicle)) continue;
    if (!stats[run.vehicle]) {
      stats[run.vehicle] = { revenue: 0, cost: 0, consignments: 0, hours: 0, days: 0, drivers: new Set() };
    }
    const v = stats[run.vehicle];
    v.revenue += run.revenue;
    v.cost += run.totalCost;
    v.consignments += run.consignments;
    v.hours += run.hoursWorked;
    v.days += 1;
    v.drivers.add(run.driver);
  }
  return Object.entries(stats).map(([vehicle, s]) => ({
    vehicle,
    revenue: Math.round(s.revenue * 100) / 100,
    cost: Math.round(s.cost * 100) / 100,
    profit: Math.round((s.revenue - s.cost) * 100) / 100,
    margin: s.revenue > 0 ? Math.round((s.revenue - s.cost) / s.revenue * 1000) / 10 : 0,
    consignments: s.consignments,
    hours: Math.round(s.hours * 10) / 10,
    days: s.days,
    drivers: Array.from(s.drivers),
  })).sort((a, b) => b.revenue - a.revenue);
}

function computeDriverStats(runs: DailyRun[]) {
  const stats: Record<string, { revenue: number; cost: number; consignments: number; hours: number; days: number; vehicles: Set<string> }> = {};
  for (const run of runs) {
    if (isExcluded(run.driver, run.vehicle)) continue;
    if (!stats[run.driver]) {
      stats[run.driver] = { revenue: 0, cost: 0, consignments: 0, hours: 0, days: 0, vehicles: new Set() };
    }
    const d = stats[run.driver];
    d.revenue += run.revenue;
    d.cost += run.totalCost;
    d.consignments += run.consignments;
    d.hours += run.hoursWorked;
    d.days += 1;
    d.vehicles.add(run.vehicle);
  }
  return Object.entries(stats).map(([name, s]) => ({
    name,
    revenue: Math.round(s.revenue * 100) / 100,
    cost: Math.round(s.cost * 100) / 100,
    profit: Math.round((s.revenue - s.cost) * 100) / 100,
    consignments: s.consignments,
    hours: Math.round(s.hours * 10) / 10,
    days: s.days,
    revenuePerHour: s.hours > 0 ? Math.round(s.revenue / s.hours * 100) / 100 : 0,
    revenuePerDrop: s.consignments > 0 ? Math.round(s.revenue / s.consignments * 100) / 100 : 0,
  })).sort((a, b) => b.revenue - a.revenue);
}

function computeDailyStats(runs: DailyRun[]) {
  const stats: Record<string, { revenue: number; cost: number; consignments: number; hours: number; trucks: Set<string> }> = {};
  for (const run of runs) {
    if (isExcluded(run.driver, run.vehicle)) continue;
    if (!stats[run.date]) {
      stats[run.date] = { revenue: 0, cost: 0, consignments: 0, hours: 0, trucks: new Set() };
    }
    const d = stats[run.date];
    d.revenue += run.revenue;
    d.cost += run.totalCost;
    d.consignments += run.consignments;
    d.hours += run.hoursWorked;
    d.trucks.add(run.vehicle);
  }
  return Object.entries(stats)
    .sort(([a], [b]) => {
      const [da, ma, ya] = a.split('-').map(Number);
      const [db, mb, yb] = b.split('-').map(Number);
      return (ya - yb) || (ma - mb) || (da - db);
    })
    .map(([date, s]) => ({
      date,
      revenue: Math.round(s.revenue * 100) / 100,
      cost: Math.round(s.cost * 100) / 100,
      profit: Math.round((s.revenue - s.cost) * 100) / 100,
    }));
}

export default function Overview() {
  const { weeks, selectedWeekIndex, setSelectedWeekIndex, currentWeek: week, dailyRuns, isLiveData, loading } = useData();

  const vehicleStats = useMemo(() => computeVehicleStats(dailyRuns), [dailyRuns]);
  const driverStats = useMemo(() => computeDriverStats(dailyRuns), [dailyRuns]);
  const dailyStats = useMemo(() => computeDailyStats(dailyRuns), [dailyRuns]);

  const dailyChart = useMemo(() => {
    return dailyStats.map((d) => {
      const [dd, mm] = d.date.split("-");
      return {
        date: `${dd}/${mm}`,
        revenue: Math.round(d.revenue),
        cost: Math.round(d.cost),
        profit: Math.round(d.profit),
      };
    });
  }, [dailyStats]);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-foreground">Fleet Overview</h1>
        <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/30 border border-border">
          <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full" />
          <p className="text-sm text-muted-foreground">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  if (!week || week.totalRevenue === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-foreground">Fleet Overview</h1>
        <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200">
          <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-blue-900">No Data Loaded</p>
            <p className="text-xs text-blue-700 mt-1">
              Upload your HiTrak Delivery Runs Extract and Invoice Extract via the Data Upload page.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const margin = week.totalRevenue > 0 ? (week.grossProfit / week.totalRevenue) * 100 : 0;
  const revPerHour = week.totalHours > 0 ? week.totalRevenue / week.totalHours : 0;
  const revPerCon = week.totalConsignments > 0 ? week.totalRevenue / week.totalConsignments : 0;
  const costPerHour = week.totalHours > 0 ? week.totalCost / week.totalHours : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-foreground">Fleet Overview</h1>
            {isLiveData ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-green-50 text-green-700 rounded-full border border-green-200">
                <Database className="w-3 h-3" /> Live Data
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium bg-amber-50 text-amber-700 rounded-full border border-amber-200">
                <HardDrive className="w-3 h-3" /> Sample Data
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {week.dateRange} — {week.activeTrucks} trucks, {week.totalConsignments} consignments
          </p>
        </div>
        {weeks.length > 1 && (
          <select
            value={selectedWeekIndex}
            onChange={(e) => setSelectedWeekIndex(Number(e.target.value))}
            className="text-sm border border-border rounded-lg px-3 py-2 bg-card"
          >
            {weeks.map((w, i) => (
              <option key={i} value={i}>
                {w.dateRange}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KPICard label="REVENUE" value={formatCurrency(week.totalRevenue)} color="border-t-blue-500" sub="Invoiced only" />
        <KPICard label="TOTAL COST" value={formatCurrency(week.totalCost)} color="border-t-orange-500" sub="Wages + Maint." />
        <KPICard label="GROSS PROFIT" value={formatCurrency(week.grossProfit)} color="border-t-emerald-500" sub="Before fuel & RUC" />
        <KPICard label="CONSIGNMENTS" value={String(week.totalConsignments)} color="border-t-purple-500" sub={`${week.activeTrucks} trucks`} />
        <KPICard label="TOTAL HOURS" value={String(week.totalHours)} color="border-t-cyan-500" sub={`${week.activeDrivers} drivers`} />
      </div>

      {/* Gauges */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-6">Fleet Efficiency</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          <GaugeKPI
            value={margin}
            max={100}
            label="FLEET MARGIN"
            format={(v) => formatPercent(v)}
            color={margin >= 30 ? "#10b981" : margin >= 15 ? "#f59e0b" : "#ef4444"}
            sub="Target: 30%+"
          />
          <GaugeKPI
            value={week.activeTrucks}
            max={FLEET.length}
            label="TRUCK UTILISATION"
            format={(v) => `${Math.round(v)}/${FLEET.length}`}
            color="#3b82f6"
            sub="All trucks active"
          />
          <GaugeKPI
            value={revPerHour}
            max={300}
            label="REV / HOUR"
            format={(v) => formatCurrency(v)}
            color={revPerHour >= 150 ? "#10b981" : "#f59e0b"}
            sub="Target: $150+/hr"
          />
          <GaugeKPI
            value={revPerCon}
            max={300}
            label="REV / CONSIGNMENT"
            format={(v) => formatCurrency(v)}
            color={revPerCon >= 120 ? "#10b981" : "#f59e0b"}
            sub="Target: $120+"
          />
          <GaugeKPI
            value={costPerHour}
            max={100}
            label="COST / HOUR"
            format={(v) => formatCurrency(v)}
            color={costPerHour <= 40 ? "#10b981" : "#f59e0b"}
            sub="Target: <$40/hr"
          />
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Daily Revenue vs Cost</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={dailyChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Revenue" />
              <Bar dataKey="cost" fill="#f97316" radius={[4, 4, 0, 0]} name="Cost" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Daily Profit</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={dailyChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} name="Profit" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Truck P&L Table */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Truck Performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-3 px-2 font-semibold text-muted-foreground">Vehicle</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground">Drivers</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Days</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Drops</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Hours</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Revenue</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Cost</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Profit</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Margin</th>
              </tr>
            </thead>
            <tbody>
              {vehicleStats.map((v) => (
                <tr key={v.vehicle} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                  <td className="py-3 px-2 font-mono font-semibold">{v.vehicle}</td>
                  <td className="py-3 px-2 text-xs text-muted-foreground">{v.drivers.join(", ")}</td>
                  <td className="py-3 px-2 text-right">{v.days}</td>
                  <td className="py-3 px-2 text-right">{v.consignments}</td>
                  <td className="py-3 px-2 text-right">{v.hours.toFixed(1)}</td>
                  <td className="py-3 px-2 text-right font-semibold">{formatCurrency(v.revenue)}</td>
                  <td className="py-3 px-2 text-right text-orange-600">{formatCurrency(v.cost)}</td>
                  <td className={`py-3 px-2 text-right font-semibold ${v.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {formatCurrency(v.profit)}
                  </td>
                  <td className="py-3 px-2 text-right">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                      v.margin >= 50 ? "bg-emerald-50 text-emerald-700" : v.margin >= 25 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"
                    }`}>
                      {v.revenue > 0 ? formatPercent(v.margin) : "N/A"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Driver Summary Table */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Driver Performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-3 px-2 font-semibold text-muted-foreground">Driver</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Days</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Drops</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Hours</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Revenue</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Cost</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Profit</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">$/Hour</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">$/Drop</th>
              </tr>
            </thead>
            <tbody>
              {driverStats.map((d) => (
                <tr key={d.name} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                  <td className="py-3 px-2 font-medium">{d.name}</td>
                  <td className="py-3 px-2 text-right">{d.days}</td>
                  <td className="py-3 px-2 text-right">{d.consignments}</td>
                  <td className="py-3 px-2 text-right">{d.hours.toFixed(1)}</td>
                  <td className="py-3 px-2 text-right font-semibold">{formatCurrency(d.revenue)}</td>
                  <td className="py-3 px-2 text-right text-orange-600">{formatCurrency(d.cost)}</td>
                  <td className={`py-3 px-2 text-right font-semibold ${d.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {formatCurrency(d.profit)}
                  </td>
                  <td className="py-3 px-2 text-right">{formatCurrency(d.revenuePerHour)}</td>
                  <td className="py-3 px-2 text-right">{formatCurrency(d.revenuePerDrop)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Data notice */}
      <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200">
        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-blue-900">Data Notes</p>
          <p className="text-xs text-blue-700 mt-1 leading-relaxed">
            Costs include <strong>Wages + Fixed Maintenance</strong> only.
            Fuel and RUC costs will be added once Webfleet GPS provides actual km data.
          </p>
        </div>
      </div>
    </div>
  );
}

function KPICard({ label, value, color, sub }: { label: string; value: string; color: string; sub?: string }) {
  return (
    <div className={`bg-card rounded-xl border border-border ${color} border-t-3 p-4`}>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-xl font-bold text-foreground mt-1 font-mono">{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}
