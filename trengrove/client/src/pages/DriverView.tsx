/*
 * Driver Analysis — Compare driver efficiency, revenue per hour, cost per consignment
 * Uses new data model: getDriverStats()
 */
import { useMemo } from "react";
import { formatCurrency, formatPercent, isExcluded } from "@/lib/data";
import { useData } from "@/contexts/DataContext";
import { Users, Info } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend,
} from "recharts";

export default function DriverView() {
  const { dailyRuns } = useData();

  const driverStats = useMemo(() => {
    const stats: Record<string, { revenue: number; cost: number; consignments: number; hours: number; days: number; vehicles: Set<string> }> = {};
    for (const run of dailyRuns) {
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
      revenue: s.revenue,
      cost: s.cost,
      profit: s.revenue - s.cost,
      margin: s.revenue > 0 ? (s.revenue - s.cost) / s.revenue * 100 : 0,
      consignments: s.consignments,
      hours: s.hours,
      days: s.days,
      vehicles: Array.from(s.vehicles),
      revenuePerHour: s.hours > 0 ? s.revenue / s.hours : 0,
      revenuePerDrop: s.consignments > 0 ? s.revenue / s.consignments : 0,
      costPerDrop: s.consignments > 0 ? s.cost / s.consignments : 0,
    })).sort((a, b) => b.revenue - a.revenue);
  }, [dailyRuns]);

  // Radar chart data (normalised 0-100)
  const maxRevPerHr = Math.max(...driverStats.map((d) => d.revenuePerHour), 1);
  const maxDropsPerHr = Math.max(...driverStats.map((d) => d.consignments / Math.max(d.hours, 1)), 1);
  const maxMargin = Math.max(...driverStats.map((d) => d.margin), 1);
  const maxProfitPerHr = Math.max(...driverStats.map((d) => Math.abs(d.profit / Math.max(d.hours, 1))), 1);

  const radarData = [
    { metric: "Rev/Hour", ...Object.fromEntries(driverStats.slice(0, 4).map((d) => [d.name.split(" ")[0], Math.round((d.revenuePerHour / maxRevPerHr) * 100)])) },
    { metric: "Drops/Hour", ...Object.fromEntries(driverStats.slice(0, 4).map((d) => [d.name.split(" ")[0], Math.round(((d.consignments / Math.max(d.hours, 1)) / maxDropsPerHr) * 100)])) },
    { metric: "Margin %", ...Object.fromEntries(driverStats.slice(0, 4).map((d) => [d.name.split(" ")[0], Math.round((d.margin / maxMargin) * 100)])) },
    { metric: "Profit/Hr", ...Object.fromEntries(driverStats.slice(0, 4).map((d) => [d.name.split(" ")[0], maxProfitPerHr > 0 ? Math.round((Math.max(0, d.profit / Math.max(d.hours, 1)) / maxProfitPerHr) * 100) : 0])) },
  ];

  const radarColors = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6"];

  if (driverStats.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Driver Analysis</h1>
        <p className="text-muted-foreground">No driver data available.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="w-6 h-6" /> Driver Efficiency Analysis
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {driverStats.length} drivers — weekly performance comparison
        </p>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Revenue & Profit per Hour</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={driverStats.map((d) => ({
                name: d.name.split(" ")[0],
                revPerHr: d.revenuePerHour,
                profitPerHr: d.hours > 0 ? Math.round(d.profit / d.hours) : 0,
              }))}
              layout="vertical"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={70} />
              <Tooltip formatter={(value: number) => [`$${value}/hr`, ""]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="revPerHr" name="Revenue/Hr" fill="#3b82f6" />
              <Bar dataKey="profitPerHr" name="Profit/Hr" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Driver Efficiency Radar (Top 4)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#e5e7eb" />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10 }} />
              <PolarRadiusAxis tick={{ fontSize: 9 }} domain={[0, 100]} />
              {driverStats.slice(0, 4).map((d, i) => (
                <Radar
                  key={d.name}
                  name={d.name.split(" ")[0]}
                  dataKey={d.name.split(" ")[0]}
                  stroke={radarColors[i]}
                  fill={radarColors[i]}
                  fillOpacity={0.1}
                />
              ))}
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Driver detail table */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Driver Performance Summary</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-3 px-2 font-semibold text-muted-foreground">Driver</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground">Vehicles</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Days</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Drops</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Hours</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Revenue</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Cost</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Profit</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Margin</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">$/Hour</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">$/Drop</th>
              </tr>
            </thead>
            <tbody>
              {driverStats.map((d) => (
                <tr key={d.name} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                  <td className="py-3 px-2 font-medium">{d.name}</td>
                  <td className="py-3 px-2 text-xs text-muted-foreground font-mono">{d.vehicles.join(", ")}</td>
                  <td className="py-3 px-2 text-right">{d.days}</td>
                  <td className="py-3 px-2 text-right">{d.consignments}</td>
                  <td className="py-3 px-2 text-right">{d.hours}</td>
                  <td className="py-3 px-2 text-right font-semibold">{formatCurrency(d.revenue)}</td>
                  <td className="py-3 px-2 text-right text-orange-600">{formatCurrency(d.cost)}</td>
                  <td className={`py-3 px-2 text-right font-semibold ${d.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {formatCurrency(d.profit)}
                  </td>
                  <td className="py-3 px-2 text-right">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                      d.margin >= 50 ? "bg-emerald-50 text-emerald-700" : d.margin >= 25 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"
                    }`}>
                      {formatPercent(d.margin)}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right">{formatCurrency(d.revenuePerHour)}</td>
                  <td className="py-3 px-2 text-right">{formatCurrency(d.revenuePerDrop)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info */}
      <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200">
        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-700">
          Costs = Wages + Maintenance only. Fuel/RUC pending Webfleet GPS integration.
          Revenue/Hour and Profit/Hour are key efficiency indicators for driver comparison.
        </p>
      </div>
    </div>
  );
}
