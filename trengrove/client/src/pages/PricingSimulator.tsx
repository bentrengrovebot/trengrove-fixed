/**
 * Pricing Simulator — What-If tool for rate adjustments
 * Drag sliders per customer/zone to see instant profit impact
 * Uses real consignment data + pricing sheets
 */
import { useState, useMemo, useCallback } from "react";
import {
  CUSTOMER_PRICING,
  ZONE_COST_ESTIMATES,
  RUN_BASED_COSTS,
  type CustomerPricing,
} from "@/lib/pricing-data";
import { formatCurrency, isExcluded } from "@/lib/data";
import { useData } from "@/contexts/DataContext";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  SlidersHorizontal, TrendingUp, TrendingDown, DollarSign,
  RotateCcw, Download, AlertTriangle, CheckCircle, ArrowRight,
} from "lucide-react";

type ZoneKey = "metro" | "area1" | "area2" | "area3" | "area4";
const ZONES: ZoneKey[] = ["metro", "area1", "area2", "area3", "area4"];
const ZONE_LABELS: Record<ZoneKey, string> = {
  metro: "Metro", area1: "Area 1", area2: "Area 2", area3: "Area 3", area4: "Area 4",
};

interface RateOverride {
  [customerName: string]: {
    [zone: string]: number;
  };
}

function getBaseRate(c: CustomerPricing, zone: ZoneKey): number | null {
  if (c.model === "flat" && c.flatRate) return c.flatRate;
  if (c.model === "zone") {
    const val = c[zone];
    return typeof val === "number" ? val : null;
  }
  if ((c.model === "unit-tiered" || c.model === "per-item") && c.unitTiers?.length) {
    const firstTier = c.unitTiers[0];
    const val = firstTier[zone];
    return typeof val === "number" ? val : null;
  }
  return null;
}

// getWeeklyVolumes is now inside the component to access DataContext

// Map invoice customer names to pricing customer names
function matchCustomerName(invoiceName: string): string | null {
  const lower = invoiceName.toLowerCase();
  for (const cp of CUSTOMER_PRICING) {
    const cpLower = cp.name.toLowerCase();
    if (lower.includes(cpLower) || cpLower.includes(lower)) return cp.name;
    // Specific mappings
    if (lower.includes("hnhe") && cpLower.includes("hornby") && cpLower.includes("electrical")) return cp.name;
    if (lower.includes("hnhb") && cpLower.includes("hornby") && cpLower.includes("bedding")) return cp.name;
    if (lower.includes("hncc") && cpLower.includes("church") && cpLower.includes("corner")) return cp.name;
    if (lower.includes("hnpb") && cpLower.includes("papanui") && cpLower.includes("bedding")) return cp.name;
    if (lower.includes("hnpe") && cpLower.includes("papanui") && cpLower.includes("electrical")) return cp.name;
    if (lower.includes("hnmb") && cpLower.includes("moorhouse") || cpLower.includes("northwood")) return cp.name;
    if (lower.includes("hnne") && cpLower.includes("northwood") && cpLower.includes("electrical")) return cp.name;
    if (lower.includes("hner") && cpLower.includes("northwood") && cpLower.includes("bedding")) return cp.name;
    if (lower.includes("bigsave") && cpLower.includes("big save")) return cp.name;
    if (lower.includes("misco") && cpLower.includes("misco")) return cp.name;
    if (lower.includes("ezy") && cpLower.includes("ezy")) return cp.name;
    if (lower.includes("j&g") || lower.includes("jg")) {
      if (cpLower.includes("j&g")) return cp.name;
    }
  }
  return null;
}

export default function PricingSimulator() {
  const { consignments: consignmentsData } = useData();
  const [overrides, setOverrides] = useState<RateOverride>({});
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showOnlyChanged, setShowOnlyChanged] = useState(false);

  const weeklyVolumes = useMemo(() => {
    const volumes: Record<string, number> = {};
    consignmentsData.forEach((c) => {
      if (c.revenue > 0 && !isExcluded(c.driver, c.vehicle)) {
        const name = c.customer || "Unknown";
        volumes[name] = (volumes[name] || 0) + 1;
      }
    });
    return volumes;
  }, [consignmentsData]);

  // Zone-based customers only (can adjust rates)
  const adjustableCustomers = useMemo(() => {
    return CUSTOMER_PRICING.filter(
      (c) => c.model === "zone" || c.model === "flat"
    );
  }, []);

  const filteredCustomers = useMemo(() => {
    let list = adjustableCustomers;
    if (selectedCategory !== "all") {
      list = list.filter((c) => c.category === selectedCategory);
    }
    if (showOnlyChanged) {
      list = list.filter((c) => overrides[c.name] && Object.keys(overrides[c.name]).length > 0);
    }
    return list;
  }, [adjustableCustomers, selectedCategory, showOnlyChanged, overrides]);

  const getRate = useCallback(
    (customerName: string, zone: ZoneKey, baseRate: number): number => {
      return overrides[customerName]?.[zone] ?? baseRate;
    },
    [overrides]
  );

  const setRate = useCallback((customerName: string, zone: ZoneKey, value: number) => {
    setOverrides((prev) => ({
      ...prev,
      [customerName]: {
        ...(prev[customerName] || {}),
        [zone]: value,
      },
    }));
  }, []);

  const resetAll = useCallback(() => setOverrides({}), []);
  const resetCustomer = useCallback((name: string) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  // Calculate impact
  const impactAnalysis = useMemo(() => {
    let totalCurrentRevenue = 0;
    let totalNewRevenue = 0;
    let totalCost = 0;
    const customerImpacts: {
      name: string;
      category: string;
      currentRevenue: number;
      newRevenue: number;
      cost: number;
      volumePerWeek: number;
      changed: boolean;
    }[] = [];

    adjustableCustomers.forEach((c) => {
      // Estimate volume — try to match from real data
      let vol = 0;
      Object.entries(weeklyVolumes).forEach(([invName, count]) => {
        const matched = matchCustomerName(invName);
        if (matched === c.name) vol += count;
      });
      if (vol === 0) vol = 3; // default estimate

      // Assume even distribution across zones for simplicity
      // In reality, most deliveries are metro/area1
      const zoneDistribution: Record<ZoneKey, number> = {
        metro: 0.45, area1: 0.25, area2: 0.15, area3: 0.10, area4: 0.05,
      };

      let custCurrentRev = 0;
      let custNewRev = 0;
      let custCost = 0;
      let hasChange = false;

      ZONES.forEach((zone) => {
        const baseRate = getBaseRate(c, zone);
        if (baseRate === null) return;
        const zoneVol = Math.max(1, Math.round(vol * zoneDistribution[zone]));
        const newRate = getRate(c.name, zone, baseRate);
        const cost = ZONE_COST_ESTIMATES[zone].estimatedCost * zoneVol;

        custCurrentRev += baseRate * zoneVol;
        custNewRev += newRate * zoneVol;
        custCost += cost;

        if (newRate !== baseRate) hasChange = true;
      });

      totalCurrentRevenue += custCurrentRev;
      totalNewRevenue += custNewRev;
      totalCost += custCost;

      customerImpacts.push({
        name: c.name,
        category: c.category,
        currentRevenue: custCurrentRev,
        newRevenue: custNewRev,
        cost: custCost,
        volumePerWeek: vol,
        changed: hasChange,
      });
    });

    const revenueDelta = totalNewRevenue - totalCurrentRevenue;
    const currentMargin = totalCurrentRevenue > 0
      ? ((totalCurrentRevenue - totalCost) / totalCurrentRevenue) * 100
      : 0;
    const newMargin = totalNewRevenue > 0
      ? ((totalNewRevenue - totalCost) / totalNewRevenue) * 100
      : 0;

    return {
      totalCurrentRevenue,
      totalNewRevenue,
      totalCost,
      revenueDelta,
      currentMargin,
      newMargin,
      marginDelta: newMargin - currentMargin,
      customerImpacts: customerImpacts.sort((a, b) => (b.newRevenue - b.currentRevenue) - (a.newRevenue - a.currentRevenue)),
      changedCount: customerImpacts.filter((c) => c.changed).length,
    };
  }, [adjustableCustomers, overrides, weeklyVolumes, getRate]);

  // Chart data
  const impactChartData = useMemo(() => {
    return impactAnalysis.customerImpacts
      .filter((c) => c.changed)
      .map((c) => ({
        name: c.name.length > 12 ? c.name.slice(0, 12) + "…" : c.name,
        fullName: c.name,
        current: Math.round(c.currentRevenue),
        proposed: Math.round(c.newRevenue),
        delta: Math.round(c.newRevenue - c.currentRevenue),
      }));
  }, [impactAnalysis]);

  const marginPieData = useMemo(() => [
    { name: "Cost (Wages + Maint.)", value: Math.round(impactAnalysis.totalCost) },
    { name: "Gross Profit", value: Math.max(0, Math.round(impactAnalysis.totalNewRevenue - impactAnalysis.totalCost)) },
  ], [impactAnalysis]);

  const COLORS = ["#ef4444", "#22c55e"];

  const categories = useMemo(() => {
    const cats = new Set(adjustableCustomers.map((c) => c.category));
    return ["all", ...Array.from(cats)];
  }, [adjustableCustomers]);

  const hasChanges = impactAnalysis.changedCount > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-2">
            <SlidersHorizontal className="w-6 h-6 text-muted-foreground" />
            Pricing Simulator
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Adjust rates per customer and zone — see instant profit impact
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasChanges && (
            <button
              onClick={resetAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground border border-border rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All
            </button>
          )}
        </div>
      </div>

      {/* Impact Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="tile">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Current Revenue</p>
          <p className="text-xl font-bold text-foreground mt-1 data-value">
            {formatCurrency(impactAnalysis.totalCurrentRevenue)}
          </p>
          <p className="text-[10px] text-muted-foreground">per week (est.)</p>
        </div>
        <div className="tile">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Proposed Revenue</p>
          <p className={`text-xl font-bold mt-1 data-value ${hasChanges ? "text-blue-600" : "text-foreground"}`}>
            {formatCurrency(impactAnalysis.totalNewRevenue)}
          </p>
          <p className="text-[10px] text-muted-foreground">per week (est.)</p>
        </div>
        <div className="tile">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Revenue Change</p>
          <p className={`text-xl font-bold mt-1 data-value flex items-center gap-1 ${
            impactAnalysis.revenueDelta > 0 ? "text-emerald-600" : impactAnalysis.revenueDelta < 0 ? "text-red-600" : "text-foreground"
          }`}>
            {impactAnalysis.revenueDelta > 0 ? "+" : ""}{formatCurrency(impactAnalysis.revenueDelta)}
            {impactAnalysis.revenueDelta > 0 ? <TrendingUp className="w-4 h-4" /> : impactAnalysis.revenueDelta < 0 ? <TrendingDown className="w-4 h-4" /> : null}
          </p>
          <p className="text-[10px] text-muted-foreground">per week</p>
        </div>
        <div className="tile">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Current Margin</p>
          <p className="text-xl font-bold text-foreground mt-1 data-value">
            {impactAnalysis.currentMargin.toFixed(1)}%
          </p>
          <p className="text-[10px] text-muted-foreground">wages + maint. only</p>
        </div>
        <div className="tile">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Proposed Margin</p>
          <p className={`text-xl font-bold mt-1 data-value ${
            impactAnalysis.marginDelta > 0 ? "text-emerald-600" : impactAnalysis.marginDelta < 0 ? "text-red-600" : "text-foreground"
          }`}>
            {impactAnalysis.newMargin.toFixed(1)}%
            {impactAnalysis.marginDelta !== 0 && (
              <span className="text-sm font-medium ml-1">
                ({impactAnalysis.marginDelta > 0 ? "+" : ""}{impactAnalysis.marginDelta.toFixed(1)}%)
              </span>
            )}
          </p>
          <p className="text-[10px] text-muted-foreground">{impactAnalysis.changedCount} customers adjusted</p>
        </div>
      </div>

      {/* Charts row */}
      {hasChanges && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="tile">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Revenue Impact by Customer</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={impactChartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v: number) => `$${v}`} />
                <Tooltip
                  formatter={(value: number, name: string) => [`$${value}`, name === "current" ? "Current" : "Proposed"]}
                  labelFormatter={(label: string) => {
                    const item = impactChartData.find(d => d.name === label);
                    return item?.fullName || label;
                  }}
                />
                <Bar dataKey="current" fill="#94a3b8" name="Current" radius={[2, 2, 0, 0]} />
                <Bar dataKey="proposed" fill="#3b82f6" name="Proposed" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="tile">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Proposed Profit Split</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={marginPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  dataKey="value"
                  label={({ name, value }) => `${name}: $${value.toLocaleString()}`}
                >
                  {marginPieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat === "all" ? "All" : cat}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer ml-auto">
          <input
            type="checkbox"
            checked={showOnlyChanged}
            onChange={(e) => setShowOnlyChanged(e.target.checked)}
            className="rounded border-border"
          />
          Show changed only
        </label>
      </div>

      {/* Customer Rate Sliders */}
      <div className="space-y-3">
        {filteredCustomers.map((customer) => {
          const hasCustomerChanges = overrides[customer.name] && Object.keys(overrides[customer.name]).length > 0;
          return (
            <div key={customer.name} className={`tile transition-all ${hasCustomerChanges ? "ring-2 ring-blue-200" : ""}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-foreground">{customer.name}</h3>
                  <span className="status-pill text-[10px] bg-muted text-muted-foreground">{customer.category}</span>
                  <span className="status-pill text-[10px] bg-slate-50 text-slate-500 border border-slate-200">
                    {customer.model === "flat" ? "Flat Rate" : "Zone-Based"}
                  </span>
                  {hasCustomerChanges && (
                    <span className="status-pill text-[10px] bg-blue-50 text-blue-700 border border-blue-200">Modified</span>
                  )}
                </div>
                {hasCustomerChanges && (
                  <button
                    onClick={() => resetCustomer(customer.name)}
                    className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                )}
              </div>

              {customer.model === "flat" && customer.flatRate ? (
                <div className="grid grid-cols-1 gap-3">
                  <RateSlider
                    label="All Zones (Flat)"
                    baseRate={customer.flatRate}
                    currentRate={getRate(customer.name, "metro", customer.flatRate)}
                    cost={ZONE_COST_ESTIMATES.metro.estimatedCost}
                    onChange={(val) => {
                      ZONES.forEach((z) => setRate(customer.name, z, val));
                    }}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {ZONES.map((zone) => {
                    const baseRate = getBaseRate(customer, zone);
                    if (baseRate === null) return null;
                    return (
                      <RateSlider
                        key={zone}
                        label={ZONE_LABELS[zone]}
                        baseRate={baseRate}
                        currentRate={getRate(customer.name, zone, baseRate)}
                        cost={ZONE_COST_ESTIMATES[zone].estimatedCost}
                        onChange={(val) => setRate(customer.name, zone, val)}
                      />
                    );
                  })}
                </div>
              )}

              {customer.extras.length > 0 && (
                <div className="mt-3 pt-3 border-t border-border/50">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Extras / Add-ons</p>
                  <div className="flex flex-wrap gap-2">
                    {customer.extras.slice(0, 4).map((ex) => (
                      <span key={ex.desc} className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded">
                        {ex.desc}: {ex.price > 0 ? `$${ex.price}` : "Variable"}
                      </span>
                    ))}
                    {customer.extras.length > 4 && (
                      <span className="text-[10px] text-muted-foreground">+{customer.extras.length - 4} more</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Annualised Impact */}
      {hasChanges && (
        <div className="tile bg-gradient-to-r from-blue-50 to-emerald-50 border-blue-200">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3">
            <DollarSign className="w-4 h-4 text-blue-600" />
            Annualised Impact Projection
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Weekly Gain</p>
              <p className={`text-lg font-bold data-value ${impactAnalysis.revenueDelta >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                {impactAnalysis.revenueDelta >= 0 ? "+" : ""}{formatCurrency(impactAnalysis.revenueDelta)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Monthly Gain</p>
              <p className={`text-lg font-bold data-value ${impactAnalysis.revenueDelta >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                {impactAnalysis.revenueDelta >= 0 ? "+" : ""}{formatCurrency(impactAnalysis.revenueDelta * 4.33)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Annual Gain</p>
              <p className={`text-lg font-bold data-value ${impactAnalysis.revenueDelta >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                {impactAnalysis.revenueDelta >= 0 ? "+" : ""}{formatCurrency(impactAnalysis.revenueDelta * 52)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Margin Shift</p>
              <p className={`text-lg font-bold data-value ${impactAnalysis.marginDelta >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                {impactAnalysis.marginDelta >= 0 ? "+" : ""}{impactAnalysis.marginDelta.toFixed(1)}%
              </p>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-3">
            Based on current weekly volumes. Actual impact depends on delivery mix and seasonal variation.
            Costs shown are wages + maintenance only — fuel and RUC will be added once Webfleet GPS is connected.
          </p>
        </div>
      )}

      {!hasChanges && (
        <div className="tile text-center py-10">
          <SlidersHorizontal className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">
            Adjust the rate sliders above to see the profit impact of pricing changes.
          </p>
          <p className="text-xs text-muted-foreground/70 mt-1">
            Each slider shows the current rate, estimated cost per delivery, and margin.
          </p>
        </div>
      )}
    </div>
  );
}

// Rate Slider Component
function RateSlider({
  label,
  baseRate,
  currentRate,
  cost,
  onChange,
}: {
  label: string;
  baseRate: number;
  currentRate: number;
  cost: number;
  onChange: (val: number) => void;
}) {
  const margin = currentRate > 0 ? ((currentRate - cost) / currentRate) * 100 : 0;
  const isChanged = currentRate !== baseRate;
  const delta = currentRate - baseRate;

  return (
    <div className={`p-2.5 rounded-lg border transition-all ${
      isChanged ? "border-blue-300 bg-blue-50/50" : "border-border/50 bg-muted/30"
    }`}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</span>
        {isChanged && (
          <span className={`text-[10px] font-semibold ${delta > 0 ? "text-emerald-600" : "text-red-600"}`}>
            {delta > 0 ? "+" : ""}{delta.toFixed(0)}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-lg font-bold data-value text-foreground">${currentRate.toFixed(0)}</span>
        {isChanged && (
          <span className="text-[10px] text-muted-foreground line-through">${baseRate}</span>
        )}
      </div>
      <input
        type="range"
        min={Math.max(0, baseRate - 50)}
        max={baseRate + 80}
        step={5}
        value={currentRate}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-blue-500"
        style={{
          background: `linear-gradient(to right, ${margin >= 30 ? "#22c55e" : margin >= 15 ? "#eab308" : "#ef4444"} 0%, ${margin >= 30 ? "#22c55e" : margin >= 15 ? "#eab308" : "#ef4444"} ${((currentRate - (baseRate - 50)) / (baseRate + 80 - (baseRate - 50))) * 100}%, #e5e7eb ${((currentRate - (baseRate - 50)) / (baseRate + 80 - (baseRate - 50))) * 100}%, #e5e7eb 100%)`,
        }}
      />
      <div className="flex items-center justify-between mt-1">
        <span className="text-[10px] text-muted-foreground">Cost: ${cost}</span>
        <span className={`text-[10px] font-semibold ${
          margin >= 30 ? "text-emerald-600" : margin >= 15 ? "text-amber-600" : "text-red-600"
        }`}>
          {margin.toFixed(0)}% margin
        </span>
      </div>
    </div>
  );
}
