/*
 * Truck P&L View — Individual truck drill-down
 * Uses new data model: FLEET, REAL_DAILY_RUNS, REAL_CONSIGNMENTS, getVehicleStats
 */
import { useMemo, useState } from "react";
import { FLEET, formatCurrency, formatPercent, isExcluded } from "@/lib/data";
import { useData } from "@/contexts/DataContext";
import GaugeKPI from "@/components/GaugeKPI";
import { Truck, Info } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from "recharts";

const COST_COLORS = ["#3b82f6", "#a78bfa"];

export default function TruckView() {
  const { dailyRuns, consignments } = useData();

  const vehicleStats = useMemo(() => {
    const stats: Record<string, { revenue: number; cost: number; consignments: number; hours: number; days: number; drivers: Set<string>; revenuePerHour: number; revenuePerDrop: number; costPerDrop: number }> = {};
    for (const run of dailyRuns) {
      if (isExcluded(run.driver, run.vehicle)) continue;
      if (!stats[run.vehicle]) {
        stats[run.vehicle] = { revenue: 0, cost: 0, consignments: 0, hours: 0, days: 0, drivers: new Set(), revenuePerHour: 0, revenuePerDrop: 0, costPerDrop: 0 };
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
      revenue: s.revenue,
      cost: s.cost,
      profit: s.revenue - s.cost,
      margin: s.revenue > 0 ? (s.revenue - s.cost) / s.revenue * 100 : 0,
      consignments: s.consignments,
      hours: s.hours,
      days: s.days,
      drivers: Array.from(s.drivers),
      revenuePerHour: s.hours > 0 ? s.revenue / s.hours : 0,
      revenuePerDrop: s.consignments > 0 ? s.revenue / s.consignments : 0,
      costPerDrop: s.consignments > 0 ? s.cost / s.consignments : 0,
    })).sort((a, b) => b.revenue - a.revenue);
  }, [dailyRuns]);

  const vehicles = useMemo(() => vehicleStats.map((v) => v.vehicle), [vehicleStats]);
  const [selectedVehicle, setSelectedVehicle] = useState(vehicles[0] || "");

  const truck = vehicleStats.find((v) => v.vehicle === selectedVehicle);
  const fleetInfo = FLEET.find((f) => f.vehicle === selectedVehicle);
  const truckRuns = useMemo(
    () => dailyRuns.filter((r) => r.vehicle === selectedVehicle && !isExcluded(r.driver, r.vehicle)),
    [dailyRuns, selectedVehicle]
  );
  const truckConsignments = useMemo(
    () => consignments.filter((c) => c.vehicle === selectedVehicle && c.revenue > 0 && !isExcluded(c.driver, c.vehicle)),
    [consignments, selectedVehicle]
  );

  if (!truck) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Truck P&L</h1>
        <p className="text-muted-foreground">No truck data available.</p>
      </div>
    );
  }

  const dailyData = truckRuns.map((r) => {
    const [dd, mm] = r.date.split("-");
    return {
      date: `${dd}/${mm}`,
      revenue: r.revenue,
      cost: r.totalCost,
      profit: r.profit,
      drops: r.consignments,
    };
  });

  // Cost breakdown
  const totalWages = truckRuns.reduce((s, r) => s + r.wageCost, 0);
  const totalMaint = truckRuns.reduce((s, r) => s + r.maintCost, 0);
  const costBreakdown = [
    { name: "Wages", value: Math.round(totalWages) },
    { name: "Maintenance", value: Math.round(totalMaint) },
  ];

  // Top customers for this truck
  const customerRevenue: Record<string, { revenue: number; count: number }> = {};
  for (const c of truckConsignments) {
    const name = c.customer || "Unknown";
    if (!customerRevenue[name]) customerRevenue[name] = { revenue: 0, count: 0 };
    customerRevenue[name].revenue += c.revenue;
    customerRevenue[name].count += 1;
  }
  const topCustomers = Object.entries(customerRevenue)
    .map(([name, s]) => ({ name, ...s }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Truck className="w-6 h-6" /> Truck P&L
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {selectedVehicle} — {truck.drivers.join(", ")}
            {fleetInfo && <span className="ml-2 text-xs">Fleet: {fleetInfo.fleet}</span>}
          </p>
        </div>
        <select
          value={selectedVehicle}
          onChange={(e) => setSelectedVehicle(e.target.value)}
          className="text-sm border border-border rounded-lg px-3 py-2 bg-card"
        >
          {vehicles.map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KPICard label="REVENUE" value={formatCurrency(truck.revenue)} color="border-t-blue-500" />
        <KPICard label="COST" value={formatCurrency(truck.cost)} color="border-t-orange-500" />
        <KPICard label="PROFIT" value={formatCurrency(truck.profit)} color="border-t-emerald-500" />
        <KPICard label="DROPS" value={String(truck.consignments)} color="border-t-purple-500" />
        <KPICard label="HOURS" value={truck.hours.toFixed(1)} color="border-t-cyan-500" />
      </div>

      {/* Gauges */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <GaugeKPI
            value={truck.margin}
            max={100}
            label="MARGIN"
            format={(v) => formatPercent(v)}
            color={truck.margin >= 50 ? "#10b981" : "#f59e0b"}
          />
          <GaugeKPI
            value={truck.revenuePerHour}
            max={400}
            label="REV / HOUR"
            format={(v) => formatCurrency(v)}
            color="#3b82f6"
          />
          <GaugeKPI
            value={truck.revenuePerDrop}
            max={400}
            label="REV / DROP"
            format={(v) => formatCurrency(v)}
            color="#8b5cf6"
          />
          <GaugeKPI
            value={truck.costPerDrop}
            max={100}
            label="COST / DROP"
            format={(v) => formatCurrency(v)}
            color="#f59e0b"
          />
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Daily Revenue vs Cost</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Revenue" />
              <Bar dataKey="cost" fill="#f97316" radius={[4, 4, 0, 0]} name="Cost" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Cost Breakdown</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={costBreakdown}
                cx="50%"
                cy="45%"
                innerRadius={50}
                outerRadius={80}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {costBreakdown.map((_, index) => (
                  <Cell key={index} fill={COST_COLORS[index % COST_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
          <p className="text-[10px] text-center text-muted-foreground mt-2">Fuel & RUC pending Webfleet GPS</p>
        </div>
      </div>

      {/* Daily Runs Table */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Daily Run Detail</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-3 px-2 font-semibold text-muted-foreground">Date</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground">Driver</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Drops</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Hours</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Revenue</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Cost</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Profit</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Margin</th>
              </tr>
            </thead>
            <tbody>
              {truckRuns.map((r, i) => (
                <tr key={i} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                  <td className="py-3 px-2">{r.date}</td>
                  <td className="py-3 px-2">{r.driver}</td>
                  <td className="py-3 px-2 text-right">{r.consignments}</td>
                  <td className="py-3 px-2 text-right">{r.hoursWorked.toFixed(1)}</td>
                  <td className="py-3 px-2 text-right font-semibold">{formatCurrency(r.revenue)}</td>
                  <td className="py-3 px-2 text-right text-orange-600">{formatCurrency(r.totalCost)}</td>
                  <td className={`py-3 px-2 text-right font-semibold ${r.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {formatCurrency(r.profit)}
                  </td>
                  <td className="py-3 px-2 text-right">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                      r.margin >= 50 ? "bg-emerald-50 text-emerald-700" : r.margin >= 25 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"
                    }`}>
                      {r.revenue > 0 ? formatPercent(r.margin) : "N/A"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Customers */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Top Customers on {selectedVehicle}</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-3 px-2 font-semibold text-muted-foreground">Customer</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Drops</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Revenue</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Avg $/Drop</th>
              </tr>
            </thead>
            <tbody>
              {topCustomers.map((c) => (
                <tr key={c.name} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                  <td className="py-3 px-2">{c.name}</td>
                  <td className="py-3 px-2 text-right">{c.count}</td>
                  <td className="py-3 px-2 text-right font-semibold">{formatCurrency(c.revenue)}</td>
                  <td className="py-3 px-2 text-right">{formatCurrency(c.revenue / c.count)}</td>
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
          Drivers: <strong>{truck.drivers.join(", ")}</strong> &middot; {truck.days} active days.
          Costs = Wages + Maintenance only. Fuel/RUC pending Webfleet.
        </p>
      </div>
    </div>
  );
}

function KPICard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className={`bg-card rounded-xl border border-border ${color} border-t-3 p-4`}>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="text-xl font-bold text-foreground mt-1 font-mono">{value}</p>
    </div>
  );
}
