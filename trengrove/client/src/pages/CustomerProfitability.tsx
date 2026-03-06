/*
 * Customer Profitability — Shows profit per customer using real consignment data
 * Uses new data model: REAL_CONSIGNMENTS, REAL_DAILY_RUNS, getCustomerStats
 * Cost model: shared daily truck cost / consignments on that run
 */
import { useMemo, useState } from "react";
import { formatCurrency, formatPercent, isExcluded } from "@/lib/data";
import { useData } from "@/contexts/DataContext";
import { RUN_BASED_COSTS } from "@/lib/pricing-data";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Briefcase, AlertTriangle, ChevronDown, ChevronUp, Info } from "lucide-react";

const CHART_COLORS = [
  "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444",
  "#06b6d4", "#ec4899", "#14b8a6", "#f97316", "#6366f1",
  "#84cc16", "#a855f7",
];

interface CustomerStat {
  name: string;
  consignments: number;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
  avgRevPerDrop: number;
  avgCostPerDrop: number;
  drivers: string[];
  serviceTypes: string[];
  items: number;
  volume: number;
  weight: number;
}

export default function CustomerProfitability() {
  const [sortField, setSortField] = useState<keyof CustomerStat>("revenue");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [expandedCustomer, setExpandedCustomer] = useState<string | null>(null);

  const { currentWeek: week, consignments: REAL_CONSIGNMENTS, dailyRuns: REAL_DAILY_RUNS } = useData();

  // Build customer stats with cost allocation
  const customerStats = useMemo(() => {
    const invoiced = REAL_CONSIGNMENTS.filter((c) => c.revenue > 0 && !isExcluded(c.driver, c.vehicle));
    const customerMap = new Map<string, typeof invoiced>();

    for (const c of invoiced) {
      const key = c.customer || "Unknown";
      if (!customerMap.has(key)) customerMap.set(key, []);
      customerMap.get(key)!.push(c);
    }

    const stats: CustomerStat[] = [];

    customerMap.forEach((cons, name) => {
      if (name === "Unknown" || name === "") return;

      const revenue = cons.reduce((s, c) => s + c.revenue, 0);
      const items = cons.reduce((s, c) => s + c.itemCount, 0);
      const volume = cons.reduce((s, c) => s + c.volume, 0);
      const weight = cons.reduce((s, c) => s + c.weight, 0);

      // Allocate cost using shared daily truck cost model
      let totalCost = 0;
      for (const c of cons) {
        const dailyRun = REAL_DAILY_RUNS.find(
          (r: any) => r.runRefs.some((ref: string) => ref === c.runRef) && r.date === c.runDate
        );
        if (dailyRun && dailyRun.consignments > 0) {
          totalCost += dailyRun.totalCost / dailyRun.consignments;
        } else {
          totalCost += RUN_BASED_COSTS.overall.avgCostPerCon;
        }
      }

      const profit = revenue - totalCost;
      const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
      const drivers = Array.from(new Set(cons.map((c) => c.driver)));
      const serviceTypes = Array.from(new Set(cons.map((c) => c.serviceType)));

      stats.push({
        name,
        consignments: cons.length,
        revenue: Math.round(revenue * 100) / 100,
        cost: Math.round(totalCost * 100) / 100,
        profit: Math.round(profit * 100) / 100,
        margin: Math.round(margin * 10) / 10,
        avgRevPerDrop: cons.length > 0 ? Math.round(revenue / cons.length) : 0,
        avgCostPerDrop: cons.length > 0 ? Math.round(totalCost / cons.length) : 0,
        drivers,
        serviceTypes,
        items,
        volume: Math.round(volume * 10) / 10,
        weight: Math.round(weight * 10) / 10,
      });
    });

    return stats;
  }, []);

  // Sort
  const sorted = useMemo(() => {
    return [...customerStats].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDir === "desc" ? bVal - aVal : aVal - bVal;
      }
      return sortDir === "desc" ? String(bVal).localeCompare(String(aVal)) : String(aVal).localeCompare(String(bVal));
    });
  }, [customerStats, sortField, sortDir]);

  // Totals
  const totals = useMemo(() => ({
    revenue: customerStats.reduce((s, c) => s + c.revenue, 0),
    cost: customerStats.reduce((s, c) => s + c.cost, 0),
    profit: customerStats.reduce((s, c) => s + c.profit, 0),
    consignments: customerStats.reduce((s, c) => s + c.consignments, 0),
  }), [customerStats]);

  // Pie chart — top 10 by revenue
  const pieData = useMemo(() => {
    const top = [...customerStats].sort((a, b) => b.revenue - a.revenue).slice(0, 10);
    const others = customerStats.length > 10
      ? [{ name: "Others", value: customerStats.slice(10).reduce((s, c) => s + c.revenue, 0) }]
      : [];
    return [...top.map((c) => ({ name: c.name, value: c.revenue })), ...others];
  }, [customerStats]);

  // Profit bar chart
  const profitBarData = useMemo(() => {
    const byProfit = [...customerStats].sort((a, b) => b.profit - a.profit);
    const top = byProfit.slice(0, 8);
    const bottom = byProfit.slice(-3).reverse();
    return [...top, ...bottom].map((c) => ({
      name: c.name.length > 18 ? c.name.slice(0, 16) + "..." : c.name,
      profit: c.profit,
      margin: c.margin,
    }));
  }, [customerStats]);

  const handleSort = (field: keyof CustomerStat) => {
    if (sortField === field) setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else { setSortField(field); setSortDir("desc"); }
  };

  const SortIcon = ({ field }: { field: keyof CustomerStat }) => {
    if (sortField !== field) return null;
    return sortDir === "desc" ? <ChevronDown className="w-3 h-3 inline ml-0.5" /> : <ChevronUp className="w-3 h-3 inline ml-0.5" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Briefcase className="w-6 h-6" /> Customer Profitability
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {customerStats.length} customers — {totals.consignments} consignments — {week?.dateRange || ""}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard label="TOTAL REVENUE" value={formatCurrency(totals.revenue)} color="border-t-blue-500" />
        <KPICard label="TOTAL COST" value={formatCurrency(totals.cost)} color="border-t-orange-500" />
        <KPICard label="GROSS PROFIT" value={formatCurrency(totals.profit)} color="border-t-emerald-500" />
        <KPICard label="AVG MARGIN" value={formatPercent(totals.revenue > 0 ? ((totals.profit / totals.revenue) * 100) : 0)} color="border-t-purple-500" />
      </div>

      {/* Partial cost notice */}
      <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-700">
          <strong>Partial COGS:</strong> Costs include Wages + Maintenance only. Fuel and RUC are pending Webfleet GPS data.
          Actual margins will be lower once km-based costs are added.
        </p>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Revenue by Customer</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                outerRadius={100}
                innerRadius={50}
                dataKey="value"
                label={({ name, percent }) => `${name.slice(0, 12)} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Profit by Customer (Top 8 + Bottom 3)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={profitBarData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(v) => `$${v}`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={120} />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Bar dataKey="profit" name="Profit" fill="#10b981">
                {profitBarData.map((entry, i) => (
                  <Cell key={i} fill={entry.profit >= 0 ? "#10b981" : "#ef4444"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Customer table */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Customer Detail</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <Th field="name" label="Customer" onSort={handleSort} sortField={sortField} sortDir={sortDir} />
                <Th field="consignments" label="Drops" onSort={handleSort} sortField={sortField} sortDir={sortDir} align="right" />
                <Th field="revenue" label="Revenue" onSort={handleSort} sortField={sortField} sortDir={sortDir} align="right" />
                <Th field="cost" label="Cost" onSort={handleSort} sortField={sortField} sortDir={sortDir} align="right" />
                <Th field="profit" label="Profit" onSort={handleSort} sortField={sortField} sortDir={sortDir} align="right" />
                <Th field="margin" label="Margin" onSort={handleSort} sortField={sortField} sortDir={sortDir} align="right" />
                <Th field="avgRevPerDrop" label="$/Drop" onSort={handleSort} sortField={sortField} sortDir={sortDir} align="right" />
                <th className="py-3 px-2 text-right font-semibold text-muted-foreground text-xs">Detail</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((c) => (
                <>
                  <tr key={c.name} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                    <td className="py-3 px-2 font-medium">{c.name}</td>
                    <td className="py-3 px-2 text-right">{c.consignments}</td>
                    <td className="py-3 px-2 text-right font-semibold">{formatCurrency(c.revenue)}</td>
                    <td className="py-3 px-2 text-right text-orange-600">{formatCurrency(c.cost)}</td>
                    <td className={`py-3 px-2 text-right font-semibold ${c.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                      {formatCurrency(c.profit)}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                        c.margin >= 70 ? "bg-emerald-50 text-emerald-700" : c.margin >= 40 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"
                      }`}>
                        {formatPercent(c.margin)}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-mono">{formatCurrency(c.avgRevPerDrop)}</td>
                    <td className="py-3 px-2 text-right">
                      <button
                        onClick={() => setExpandedCustomer(expandedCustomer === c.name ? null : c.name)}
                        className="text-xs text-primary hover:underline"
                      >
                        {expandedCustomer === c.name ? "Hide" : "Show"}
                      </button>
                    </td>
                  </tr>
                  {expandedCustomer === c.name && (
                    <tr key={`${c.name}-detail`} className="bg-secondary/20">
                      <td colSpan={8} className="p-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                          <div>
                            <span className="text-muted-foreground">Service Types:</span>
                            <p className="font-medium">{c.serviceTypes.join(", ")}</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Drivers:</span>
                            <p className="font-medium">{c.drivers.join(", ")}</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Items / Volume / Weight:</span>
                            <p className="font-medium">{c.items} items / {c.volume}m³ / {c.weight}kg</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Cost per Drop:</span>
                            <p className="font-medium">{formatCurrency(c.avgCostPerDrop)}</p>
                          </div>
                        </div>
                        {/* Individual consignments */}
                        <div className="mt-3 max-h-48 overflow-y-auto">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="border-b border-border text-left">
                                <th className="py-1 px-1 text-muted-foreground">Ref</th>
                                <th className="py-1 px-1 text-muted-foreground">Date</th>
                                <th className="py-1 px-1 text-muted-foreground">Delivery</th>
                                <th className="py-1 px-1 text-right text-muted-foreground">Items</th>
                                <th className="py-1 px-1 text-right text-muted-foreground">Revenue</th>
                              </tr>
                            </thead>
                            <tbody>
                              {REAL_CONSIGNMENTS
                                .filter((con) => con.customer === c.name && con.revenue > 0 && !isExcluded(con.driver, con.vehicle))
                                .map((con) => (
                                  <tr key={con.ref} className="border-b border-border/30">
                                    <td className="py-1 px-1 font-mono">{con.ref}</td>
                                    <td className="py-1 px-1">{con.runDate}</td>
                                    <td className="py-1 px-1 truncate max-w-[200px]">{con.deliveryName}</td>
                                    <td className="py-1 px-1 text-right">{con.itemCount}</td>
                                    <td className="py-1 px-1 text-right font-semibold">{formatCurrency(con.revenue)}</td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-border font-bold">
                <td className="py-3 px-2">TOTAL ({customerStats.length} customers)</td>
                <td className="py-3 px-2 text-right">{totals.consignments}</td>
                <td className="py-3 px-2 text-right">{formatCurrency(totals.revenue)}</td>
                <td className="py-3 px-2 text-right text-orange-600">{formatCurrency(totals.cost)}</td>
                <td className={`py-3 px-2 text-right ${totals.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {formatCurrency(totals.profit)}
                </td>
                <td className="py-3 px-2 text-right">
                  <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700">
                    {formatPercent(totals.revenue > 0 ? ((totals.profit / totals.revenue) * 100) : 0)}
                  </span>
                </td>
                <td className="py-3 px-2 text-right font-mono">
                  {formatCurrency(totals.consignments > 0 ? totals.revenue / totals.consignments : 0)}
                </td>
                <td className="py-3 px-2"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Info */}
      <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200">
        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-700">
          Cost allocation uses the <strong>shared daily truck cost model</strong>: each truck's daily cost (wages + maintenance)
          is divided equally among all consignments on that run. This reflects how Trengrove operates — loading all jobs at the warehouse
          and delivering in sequence.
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

function Th({ field, label, onSort, sortField, sortDir, align }: {
  field: keyof CustomerStat; label: string;
  onSort: (f: keyof CustomerStat) => void;
  sortField: keyof CustomerStat; sortDir: "asc" | "desc";
  align?: "right";
}) {
  return (
    <th
      className={`py-3 px-2 font-semibold text-muted-foreground text-xs cursor-pointer hover:text-foreground ${align === "right" ? "text-right" : "text-left"}`}
      onClick={() => onSort(field)}
    >
      {label}
      {sortField === field && (sortDir === "desc" ? <ChevronDown className="w-3 h-3 inline ml-0.5" /> : <ChevronUp className="w-3 h-3 inline ml-0.5" />)}
    </th>
  );
}
