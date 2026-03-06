/*
 * WeeklyPL — Weekly Profit & Loss statement
 * Uses run-based shared cost model (wages + maintenance)
 */
import { useMemo } from "react";
import { formatCurrency, formatPercent, type WeeklySummary } from "@/lib/data";
import { useData } from "@/contexts/DataContext";
import { Info } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from "recharts";

export default function WeeklyPL() {
  const { weeks, selectedWeekIndex, setSelectedWeekIndex, currentWeek } = useData();
  const week: WeeklySummary | undefined = currentWeek;

  const costBreakdown = useMemo(() => {
    if (!week) return { wages: 0, maintenance: 0, total: 0 };
    const wages = week.runs.reduce((s: number, r) => s + r.wageCost, 0);
    const maintenance = week.runs.reduce((s: number, r) => s + r.maintCost, 0);
    return { wages, maintenance, total: wages + maintenance };
  }, [week]);

  const waterfallData = useMemo(() => {
    if (!week) return [];
    return [
      { name: "Revenue", value: week.totalRevenue, fill: "#3b82f6" },
      { name: "Wages", value: -costBreakdown.wages, fill: "#f97316" },
      { name: "Maintenance", value: -costBreakdown.maintenance, fill: "#a855f7" },
      { name: "Gross Profit", value: week.grossProfit, fill: week.grossProfit >= 0 ? "#10b981" : "#ef4444" },
    ];
  }, [week, costBreakdown]);

  const dailyPL = useMemo(() => {
    if (!week) return [];
    const byDate: Record<string, { revenue: number; cost: number; consignments: number; hours: number }> = {};
    for (const run of week.runs) {
      if (!byDate[run.date]) byDate[run.date] = { revenue: 0, cost: 0, consignments: 0, hours: 0 };
      byDate[run.date].revenue += run.revenue;
      byDate[run.date].cost += run.totalCost;
      byDate[run.date].consignments += run.consignments;
      byDate[run.date].hours += run.hoursWorked;
    }
    return Object.entries(byDate)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, vals]) => ({
        date: date.substring(0, 5),
        fullDate: date,
        revenue: Math.round(vals.revenue),
        cost: Math.round(vals.cost),
        profit: Math.round(vals.revenue - vals.cost),
        consignments: vals.consignments,
        hours: Math.round(vals.hours * 10) / 10,
      }));
  }, [week]);

  if (!week) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-foreground">Weekly P&L</h1>
        <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200">
          <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
          <p className="text-sm text-blue-700">No data loaded. Upload HiTrak extracts via the Data Upload page.</p>
        </div>
      </div>
    );
  }

  const margin = week.totalRevenue > 0 ? (week.grossProfit / week.totalRevenue) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Weekly P&L</h1>
          <p className="text-sm text-muted-foreground mt-1">{week.dateRange}</p>
        </div>
        {weeks.length > 1 && (
          <select
            value={selectedWeekIndex}
            onChange={(e) => setSelectedWeekIndex(Number(e.target.value))}
            className="text-sm border border-border rounded-lg px-3 py-2 bg-card"
          >
            {weeks.map((w: WeeklySummary, i: number) => (
              <option key={i} value={i}>{w.dateRange}</option>
            ))}
          </select>
        )}
      </div>

      {/* P&L Summary */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Profit & Loss Statement</h3>
        <div className="space-y-3 max-w-lg">
          <PLRow label="Revenue" value={week.totalRevenue} bold color="text-foreground" />
          <div className="border-t border-border pt-3">
            <PLRow label="  Driver Wages" value={-costBreakdown.wages} color="text-orange-600" />
            <PLRow label="  Maintenance" value={-costBreakdown.maintenance} color="text-purple-600" />
            <PLRow label="  Fuel (Webfleet pending)" value={0} color="text-muted-foreground" italic />
            <PLRow label="  RUC (Webfleet pending)" value={0} color="text-muted-foreground" italic />
          </div>
          <div className="border-t-2 border-border pt-3">
            <PLRow label="Total COGS" value={-costBreakdown.total} bold color="text-orange-600" />
          </div>
          <div className="border-t-2 border-foreground pt-3">
            <PLRow label="Gross Profit" value={week.grossProfit} bold color={week.grossProfit >= 0 ? "text-emerald-600" : "text-red-600"} />
            <div className="flex justify-between items-center mt-1">
              <span className="text-sm text-muted-foreground">Gross Margin</span>
              <span className={`text-sm font-bold ${margin >= 30 ? "text-emerald-600" : margin >= 15 ? "text-amber-600" : "text-red-600"}`}>
                {formatPercent(margin)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Waterfall Chart */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Cost Waterfall</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={waterfallData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `$${Math.abs(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(value: number) => formatCurrency(Math.abs(value))} />
            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
              {waterfallData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Daily Breakdown */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Daily Breakdown</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-3 px-2 font-semibold text-muted-foreground">Date</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Drops</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Hours</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Revenue</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Cost</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Profit</th>
              </tr>
            </thead>
            <tbody>
              {dailyPL.map((d) => (
                <tr key={d.fullDate} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                  <td className="py-3 px-2 font-mono">{d.fullDate}</td>
                  <td className="py-3 px-2 text-right">{d.consignments}</td>
                  <td className="py-3 px-2 text-right">{d.hours}</td>
                  <td className="py-3 px-2 text-right font-semibold">{formatCurrency(d.revenue)}</td>
                  <td className="py-3 px-2 text-right text-orange-600">{formatCurrency(d.cost)}</td>
                  <td className={`py-3 px-2 text-right font-semibold ${d.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {formatCurrency(d.profit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Note */}
      <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200">
        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-700 leading-relaxed">
          Costs include <strong>Wages + Fixed Maintenance</strong> only. Fuel and RUC will be added once Webfleet GPS provides actual km data.
        </p>
      </div>
    </div>
  );
}

function PLRow({ label, value, bold, color, italic }: { label: string; value: number; bold?: boolean; color?: string; italic?: boolean }) {
  return (
    <div className="flex justify-between items-center py-0.5">
      <span className={`text-sm ${bold ? "font-bold" : ""} ${italic ? "italic" : ""} ${color || "text-foreground"}`}>{label}</span>
      <span className={`text-sm font-mono ${bold ? "font-bold" : ""} ${italic ? "italic" : ""} ${color || "text-foreground"}`}>
        {value === 0 && italic ? "—" : formatCurrency(Math.abs(value))}
      </span>
    </div>
  );
}
