/*
  DESIGN: Industrial Command Centre
  Repricing Alerts: Cross-references actual delivery costs against PRICING.xlsx rates
  Flags customer/zone combinations where pricing doesn't cover costs
  Uses real consignment data + pricing models to identify margin leaks
*/
import { useMemo, useState } from 'react';
import { FLEET, COST_RATES, formatCurrency, formatPercent, isExcluded } from '@/lib/data';
import { useData } from '@/contexts/DataContext';
import { CUSTOMER_PRICING, ZONE_COST_ESTIMATES, RUN_BASED_COSTS, type CustomerPricing } from '@/lib/pricing-data';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, ScatterChart, Scatter, ZAxis, Legend
} from 'recharts';
import {
  AlertTriangle, TrendingDown, TrendingUp, ArrowUpRight, Shield,
  ChevronDown, ChevronUp, DollarSign, Target, Zap, Filter
} from 'lucide-react';

type Severity = 'critical' | 'warning' | 'watch' | 'healthy';

interface RepricingAlert {
  id: string;
  customer: string;
  pricingCustomer: string;
  zone: string;
  currentRate: number;
  estimatedCost: number;
  actualAvgCost: number | null; // from real data, null if no data
  actualAvgRevenue: number | null;
  suggestedRate: number;
  margin: number;
  severity: Severity;
  consignmentCount: number;
  totalRevenueLost: number;
  reasoning: string;
}

interface CustomerRepricingSummary {
  customer: string;
  category: string;
  model: string;
  alerts: RepricingAlert[];
  worstMargin: number;
  totalPotentialGain: number;
  consignmentsAffected: number;
}

// Map HiTrak customer names to pricing sheet names
const CUSTOMER_NAME_MAP: Record<string, string> = {
  'Harveys - Electrical Hornby': 'Hornby Electrical',
  'Harveys - Bedding Moorhouse': 'Hornby Bedding',
  'Harveys - Bedding Hornby': 'Hornby Bedding',
  'Harveys - Papanui Electrical': 'Papanui Electrical',
  'Harveys - Papanui Bedding': 'Papanui Bedding',
  'Harveys - Electrical Ravenswood': 'Ravenswood Electrical',
  'Harvey Norman - Northwood Electrical': 'Northwood Electrical',
  'Harvey Norman - Northwood Bedding': 'Ravenswood Furniture & Bedding',
  'Harveys - Commercial Christchurch': 'HN Commercial',
  'Big Save Commercial': 'Big Save Electrical',
  'Misco Joinery': 'Misco',
  'J&G Doors Limited': 'J&G',
  'Rylock Aluminum': 'Rylock',
  'GA Aluminium Limited': 'Aluminium',
  'Ezy Kitchens': 'Ezy Kitchens',
  'Alvista Windows and Doors Limited': 'Aluminium',
  'Fairview Concepts Limited': 'Aluminium',
  'Freeform Laminates Limited': 'Aluminium',
  'Nebulite': 'Aluminium',
  'MKS (KE)': 'Kitchen Express',
  'Out of Town - Electrical': 'Hornby Electrical',
};

// Estimate zone from delivery address (simplified Canterbury zones)
function estimateZone(address: string): string {
  const addr = address.toLowerCase();
  // Area 4: Far out - Ashburton, Timaru, Oamaru, Greymouth, etc.
  if (/ashburton|timaru|oamaru|greymouth|hokitika|westport|kaikoura|hanmer|cheviot/.test(addr)) return 'area4';
  // Area 3: Mid-range - Amberley, Culverden, Methven, Geraldine
  if (/amberley|culverden|methven|geraldine|pleasant point|waimate|fairlie/.test(addr)) return 'area3';
  // Area 2: Outer Canterbury - Darfield, Leeston, Rangiora outskirts, Woodend
  if (/darfield|leeston|woodend|oxford|springfield|sheffield|dunsandel|southbridge|akaroa/.test(addr)) return 'area2';
  // Area 1: Greater Chch - Rangiora, Kaiapoi, Lincoln, Rolleston, Prebbleton
  if (/rangiora|kaiapoi|lincoln|rolleston|prebbleton|west melton|templeton|burnham|tai tapu|pegasus|ravenswood|woodend/.test(addr)) return 'area1';
  // Metro: Central Christchurch
  return 'metro';
}

function getSeverity(margin: number): Severity {
  if (margin < 0) return 'critical';
  if (margin < 15) return 'warning';
  if (margin < 30) return 'watch';
  return 'healthy';
}

function getSeverityColor(severity: Severity): string {
  switch (severity) {
    case 'critical': return 'bg-red-100 text-red-800 border-red-300';
    case 'warning': return 'bg-amber-100 text-amber-800 border-amber-300';
    case 'watch': return 'bg-yellow-50 text-yellow-800 border-yellow-300';
    case 'healthy': return 'bg-green-50 text-green-800 border-green-300';
  }
}

function getSeverityBadge(severity: Severity): string {
  switch (severity) {
    case 'critical': return 'CRITICAL';
    case 'warning': return 'WARNING';
    case 'watch': return 'WATCH';
    case 'healthy': return 'OK';
  }
}

export default function RepricingAlerts() {
  const { consignments: consignmentsData, dailyRuns: runsData } = useData();
  const [severityFilter, setSeverityFilter] = useState<Severity | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [expandedCustomer, setExpandedCustomer] = useState<string | null>(null);
  const [sortField, setSortField] = useState<'worstMargin' | 'totalPotentialGain' | 'consignmentsAffected'>('totalPotentialGain');

  // Build repricing alerts by cross-referencing real data with pricing sheets
  const { alerts, summaries } = useMemo(() => {
    const allAlerts: RepricingAlert[] = [];

    // Get invoiced consignments grouped by customer
    const invoicedCons = consignmentsData.filter(c => c.revenue > 0 && !isExcluded(c.driver, c.vehicle));
    const customerCons = new Map<string, typeof invoicedCons>();
    invoicedCons.forEach(c => {
      if (!customerCons.has(c.customer)) customerCons.set(c.customer, []);
      customerCons.get(c.customer)!.push(c);
    });

    // For each pricing sheet customer, generate zone-level alerts
    CUSTOMER_PRICING.forEach(pricing => {
      const zones = ['metro', 'area1', 'area2', 'area3', 'area4'] as const;

      zones.forEach(zone => {
        let currentRate = 0;
        if (pricing.model === 'flat') {
          currentRate = pricing.flatRate || 0;
        } else if (pricing.model === 'zone') {
          currentRate = pricing[zone] || 0;
        } else if (pricing.model === 'unit-tiered' && pricing.unitTiers) {
          // Use first tier as base rate for comparison
          const tier = pricing.unitTiers[0];
          currentRate = tier ? tier[zone] : 0;
        } else if (pricing.model === 'per-item') {
          // Use minimum charge
          const minCharge = pricing.extras?.find(e => e.desc.toLowerCase().includes('minimum'));
          currentRate = minCharge?.price || 55;
        }

        if (currentRate === 0) return;

        const zoneCost = ZONE_COST_ESTIMATES[zone];
        const estimatedCost = zoneCost.estimatedCost;

        // Find matching real consignments
        let matchedCons: typeof invoicedCons = [];
        let matchedCustomerName = '';

        // Check all HiTrak customer names that map to this pricing sheet
        Object.entries(CUSTOMER_NAME_MAP).forEach(([hiTrakName, pricingName]) => {
          if (pricingName === pricing.name) {
            const cons = customerCons.get(hiTrakName);
            if (cons) {
              // Filter by estimated zone
              const zoneCons = cons.filter(c => estimateZone(c.deliveryAddress) === zone);
              matchedCons = [...matchedCons, ...zoneCons];
              if (zoneCons.length > 0) matchedCustomerName = hiTrakName;
            }
          }
        });

        const actualAvgRevenue = matchedCons.length > 0
          ? matchedCons.reduce((s, c) => s + c.revenue, 0) / matchedCons.length
          : null;

        // Calculate actual cost using SHARED DAILY TRUCK COST model
        // Trucks load all jobs at warehouse, then deliver in sequence.
        // Daily truck cost is shared across all consignments on that run.
        let actualAvgCost: number | null = null;
        if (matchedCons.length > 0) {
          // For each matched consignment, find its run and calculate its share of the daily cost
          let totalAllocatedCost = 0;
          matchedCons.forEach(c => {
            // Find the daily run this consignment belongs to
            const dailyRun = runsData.find((r: any) => r.runRefs.some((ref: string) => ref === c.runRef) && r.date === c.runDate);
            if (dailyRun && dailyRun.consignments > 0) {
              // This consignment's share = daily truck cost / consignments on that run
              totalAllocatedCost += dailyRun.totalCost / dailyRun.consignments;
            } else {
              // Fallback: use overall average cost per consignment
              totalAllocatedCost += RUN_BASED_COSTS.overall.avgCostPerCon;
            }
          });
          actualAvgCost = totalAllocatedCost / matchedCons.length;
        }

        const effectiveCost = actualAvgCost || estimatedCost;
        const margin = currentRate > 0 ? ((currentRate - effectiveCost) / currentRate) * 100 : 0;
        const severity = getSeverity(margin);

        // Calculate suggested rate (target 35% margin)
        const targetMargin = 0.35;
        const suggestedRate = Math.ceil(effectiveCost / (1 - targetMargin) / 5) * 5; // Round up to nearest $5

        // Revenue lost = (suggestedRate - currentRate) * consignment count
        const totalRevenueLost = matchedCons.length > 0 && suggestedRate > currentRate
          ? (suggestedRate - currentRate) * matchedCons.length
          : suggestedRate > currentRate ? (suggestedRate - currentRate) : 0;

        let reasoning = '';
        if (margin < 0) {
          reasoning = `Losing $${Math.abs(Math.round(currentRate - effectiveCost))} per delivery. Rate of $${currentRate} doesn't cover estimated cost of $${Math.round(effectiveCost)}.`;
        } else if (margin < 15) {
          reasoning = `Only $${Math.round(currentRate - effectiveCost)} margin per delivery. Vulnerable to any cost increase.`;
        } else if (margin < 30) {
          reasoning = `Thin margin of ${margin.toFixed(0)}%. Consider reviewing at next contract renewal.`;
        } else {
          reasoning = `Healthy margin. Rate covers costs with ${margin.toFixed(0)}% buffer.`;
        }

        allAlerts.push({
          id: `${pricing.name}-${zone}`,
          customer: matchedCustomerName || pricing.name,
          pricingCustomer: pricing.name,
          zone,
          currentRate,
          estimatedCost,
          actualAvgCost,
          actualAvgRevenue,
          suggestedRate: suggestedRate > currentRate ? suggestedRate : currentRate,
          margin: Math.round(margin * 10) / 10,
          severity,
          consignmentCount: matchedCons.length,
          totalRevenueLost: Math.round(totalRevenueLost),
          reasoning,
        });
      });
    });

    // Group alerts by pricing customer into summaries
    const summaryMap = new Map<string, CustomerRepricingSummary>();
    allAlerts.forEach(alert => {
      if (!summaryMap.has(alert.pricingCustomer)) {
        const pricing = CUSTOMER_PRICING.find(p => p.name === alert.pricingCustomer);
        summaryMap.set(alert.pricingCustomer, {
          customer: alert.pricingCustomer,
          category: pricing?.category || 'Other',
          model: pricing?.model || 'zone',
          alerts: [],
          worstMargin: 100,
          totalPotentialGain: 0,
          consignmentsAffected: 0,
        });
      }
      const summary = summaryMap.get(alert.pricingCustomer)!;
      summary.alerts.push(alert);
      if (alert.margin < summary.worstMargin) summary.worstMargin = alert.margin;
      summary.totalPotentialGain += alert.totalRevenueLost;
      summary.consignmentsAffected += alert.consignmentCount;
    });

    const summaries = Array.from(summaryMap.values());

    return { alerts: allAlerts, summaries };
  }, []);

  // Filter and sort summaries
  const filteredSummaries = useMemo(() => {
    let filtered = summaries;
    if (severityFilter !== 'all') {
      filtered = filtered.filter(s => s.alerts.some(a => a.severity === severityFilter));
    }
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(s => s.category === categoryFilter);
    }
    return [...filtered].sort((a, b) => {
      if (sortField === 'worstMargin') return a.worstMargin - b.worstMargin;
      if (sortField === 'totalPotentialGain') return b.totalPotentialGain - a.totalPotentialGain;
      return b.consignmentsAffected - a.consignmentsAffected;
    });
  }, [summaries, severityFilter, categoryFilter, sortField]);

  // Stats
  const stats = useMemo(() => {
    const critical = alerts.filter(a => a.severity === 'critical');
    const warning = alerts.filter(a => a.severity === 'warning');
    const withData = alerts.filter(a => a.consignmentCount > 0);
    const totalPotentialGain = summaries.reduce((s, c) => s + c.totalPotentialGain, 0);
    const avgMargin = alerts.length > 0 ? alerts.reduce((s, a) => s + a.margin, 0) / alerts.length : 0;
    return { critical: critical.length, warning: warning.length, withData: withData.length, totalPotentialGain, avgMargin };
  }, [alerts, summaries]);

  // Chart: Margin distribution by zone
  const zoneMarginData = useMemo(() => {
    const zones = ['metro', 'area1', 'area2', 'area3', 'area4'];
    return zones.map(zone => {
      const zoneAlerts = alerts.filter(a => a.zone === zone);
      const avgMargin = zoneAlerts.length > 0 ? zoneAlerts.reduce((s, a) => s + a.margin, 0) / zoneAlerts.length : 0;
      const minMargin = zoneAlerts.length > 0 ? Math.min(...zoneAlerts.map(a => a.margin)) : 0;
      const maxMargin = zoneAlerts.length > 0 ? Math.max(...zoneAlerts.map(a => a.margin)) : 0;
      return {
        zone: zone === 'metro' ? 'Metro' : zone.replace('area', 'Area '),
        avgMargin: Math.round(avgMargin * 10) / 10,
        minMargin: Math.round(minMargin * 10) / 10,
        maxMargin: Math.round(maxMargin * 10) / 10,
      };
    });
  }, [alerts]);

  // Chart: Scatter - Rate vs Cost by customer
  const scatterData = useMemo(() => {
    return alerts
      .filter(a => a.severity === 'critical' || a.severity === 'warning')
      .map(a => ({
        name: `${a.pricingCustomer} (${a.zone === 'metro' ? 'Metro' : a.zone.replace('area', 'A')})`,
        rate: a.currentRate,
        cost: a.actualAvgCost || a.estimatedCost,
        margin: a.margin,
        size: Math.max(a.consignmentCount * 20, 40),
      }));
  }, [alerts]);

  // Chart: Top repricing opportunities bar
  const topOpportunities = useMemo(() => {
    return [...summaries]
      .filter(s => s.totalPotentialGain > 0)
      .sort((a, b) => b.totalPotentialGain - a.totalPotentialGain)
      .slice(0, 10)
      .map(s => ({
        name: s.customer.length > 18 ? s.customer.slice(0, 16) + '...' : s.customer,
        gain: s.totalPotentialGain,
        margin: s.worstMargin,
      }));
  }, [summaries]);

  const categories = useMemo(() => {
    return Array.from(new Set(summaries.map(s => s.category))).sort();
  }, [summaries]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-red-900 via-red-800 to-amber-900 p-6 border-2 border-border">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-white/10 flex items-center justify-center border border-white/20">
            <AlertTriangle className="w-7 h-7 text-amber-300" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              Repricing Alerts
            </h2>
            <p className="text-white/70 text-sm mt-1">
              Cross-referencing {CUSTOMER_PRICING.length} pricing sheets against actual delivery costs — {alerts.length} zone-level checks
            </p>
          </div>
        </div>
      </div>

      {/* Alert summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-red-50 border-2 border-red-200 p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <span className="text-[10px] uppercase tracking-wider text-red-700 font-medium">Critical</span>
          </div>
          <div className="font-financial text-2xl font-bold text-red-700 mt-1">{stats.critical}</div>
          <div className="text-[10px] text-red-600 mt-0.5">Losing money per delivery</div>
        </div>
        <div className="bg-amber-50 border-2 border-amber-200 p-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-600" />
            <span className="text-[10px] uppercase tracking-wider text-amber-700 font-medium">Warning</span>
          </div>
          <div className="font-financial text-2xl font-bold text-amber-700 mt-1">{stats.warning}</div>
          <div className="text-[10px] text-amber-600 mt-0.5">Margin under 15%</div>
        </div>
        <div className="bg-card border-2 border-border p-4">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-muted-foreground" />
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Avg Margin</span>
          </div>
          <div className={`font-financial text-2xl font-bold mt-1 ${stats.avgMargin < 20 ? 'text-amber-700' : 'text-foreground'}`}>
            {formatPercent(stats.avgMargin)}
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Across all zones</div>
        </div>
        <div className="bg-card border-2 border-border p-4">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-green-600" />
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Potential Gain</span>
          </div>
          <div className="font-financial text-2xl font-bold text-green-700 mt-1">{formatCurrency(stats.totalPotentialGain)}</div>
          <div className="text-[10px] text-muted-foreground mt-0.5">If repriced to 35% target</div>
        </div>
        <div className="bg-card border-2 border-border p-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-600" />
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Real Data</span>
          </div>
          <div className="font-financial text-2xl font-bold text-foreground mt-1">{stats.withData}</div>
          <div className="text-[10px] text-muted-foreground mt-0.5">Alerts with actual delivery data</div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Margin by zone */}
        <div className="bg-card border-2 border-border p-5">
          <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-4">Average Margin by Zone (All Customers)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={zoneMarginData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.90 0.005 80)" />
              <XAxis dataKey="zone" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }} tickFormatter={v => `${v}%`} />
              <Tooltip
                contentStyle={{ border: '2px solid oklch(0.88 0.008 80)', fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}
                formatter={(value: number, name: string) => [`${value}%`, name === 'avgMargin' ? 'Avg Margin' : name === 'minMargin' ? 'Worst' : 'Best']}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="avgMargin" name="Avg Margin" fill="oklch(0.55 0.18 260)">
                {zoneMarginData.map((entry, i) => (
                  <Cell key={i} fill={entry.avgMargin < 15 ? 'oklch(0.55 0.22 25)' : entry.avgMargin < 30 ? 'oklch(0.65 0.18 80)' : 'oklch(0.55 0.18 155)'} />
                ))}
              </Bar>
              <Bar dataKey="minMargin" name="Worst" fill="oklch(0.65 0.15 25)" />
            </BarChart>
          </ResponsiveContainer>
          <p className="text-[10px] text-muted-foreground mt-2 italic">
            Note: Margins decrease with distance. Area 3-4 rates may need review for some customers.
          </p>
        </div>

        {/* Top repricing opportunities */}
        <div className="bg-card border-2 border-border p-5">
          <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-4">Top Repricing Opportunities (Weekly Gain if Repriced to 35%)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={topOpportunities} layout="vertical" barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.90 0.005 80)" />
              <XAxis type="number" tick={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }} tickFormatter={v => `$${v}`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={130} />
              <Tooltip
                contentStyle={{ border: '2px solid oklch(0.88 0.008 80)', fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}
                formatter={(value: number) => [formatCurrency(value), 'Potential Weekly Gain']}
              />
              <Bar dataKey="gain" name="Potential Gain" fill="oklch(0.55 0.18 155)">
                {topOpportunities.map((entry, i) => (
                  <Cell key={i} fill={entry.margin < 0 ? 'oklch(0.55 0.22 25)' : 'oklch(0.55 0.18 155)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Rate vs Cost scatter for problem areas */}
      {scatterData.length > 0 && (
        <div className="bg-card border-2 border-border p-5">
          <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-1">Rate vs Estimated Cost — Critical & Warning Zones</h3>
          <p className="text-[10px] text-muted-foreground mb-4">Points below the diagonal line are losing money. Size = consignment volume.</p>
          <ResponsiveContainer width="100%" height={280}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.90 0.005 80)" />
              <XAxis type="number" dataKey="cost" name="Cost" tick={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }} tickFormatter={v => `$${v}`} label={{ value: 'Estimated Cost ($)', position: 'bottom', fontSize: 10, offset: -5 }} />
              <YAxis type="number" dataKey="rate" name="Rate" tick={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }} tickFormatter={v => `$${v}`} label={{ value: 'Current Rate ($)', angle: -90, position: 'insideLeft', fontSize: 10 }} />
              <ZAxis type="number" dataKey="size" range={[40, 400]} />
              <Tooltip
                contentStyle={{ border: '2px solid oklch(0.88 0.008 80)', fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}
                formatter={(value: number, name: string) => [formatCurrency(value), String(name)]}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.name || ''}
              />
              <Scatter data={scatterData} fill="oklch(0.55 0.22 25)">
                {scatterData.map((entry, i) => (
                  <Cell key={i} fill={entry.margin < 0 ? 'oklch(0.55 0.22 25)' : 'oklch(0.65 0.18 80)'} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Severity:</span>
          <select
            value={severityFilter}
            onChange={e => setSeverityFilter(e.target.value as Severity | 'all')}
            className="bg-card border-2 border-border px-3 py-1.5 text-sm focus:outline-none focus:border-primary"
          >
            <option value="all">All</option>
            <option value="critical">Critical Only</option>
            <option value="warning">Warning Only</option>
            <option value="watch">Watch Only</option>
            <option value="healthy">Healthy Only</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Category:</span>
          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="bg-card border-2 border-border px-3 py-1.5 text-sm focus:outline-none focus:border-primary"
          >
            <option value="all">All Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Sort by:</span>
          <select
            value={sortField}
            onChange={e => setSortField(e.target.value as typeof sortField)}
            className="bg-card border-2 border-border px-3 py-1.5 text-sm focus:outline-none focus:border-primary"
          >
            <option value="totalPotentialGain">Potential Gain</option>
            <option value="worstMargin">Worst Margin</option>
            <option value="consignmentsAffected">Volume</option>
          </select>
        </div>
        <span className="text-xs text-muted-foreground ml-auto">
          {filteredSummaries.length} of {summaries.length} customers
        </span>
      </div>

      {/* Customer repricing cards */}
      <div className="space-y-3">
        {filteredSummaries.map(summary => {
          const isExpanded = expandedCustomer === summary.customer;
          const worstSeverity = summary.alerts.reduce<Severity>((worst, a) => {
            const order: Severity[] = ['critical', 'warning', 'watch', 'healthy'];
            return order.indexOf(a.severity) < order.indexOf(worst) ? a.severity : worst;
          }, 'healthy');

          return (
            <div key={summary.customer} className={`bg-card border-2 ${worstSeverity === 'critical' ? 'border-red-300' : worstSeverity === 'warning' ? 'border-amber-300' : 'border-border'}`}>
              {/* Summary row */}
              <div
                className="flex items-center gap-4 px-5 py-3 cursor-pointer hover:bg-muted/20 transition-colors"
                onClick={() => setExpandedCustomer(isExpanded ? null : summary.customer)}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-sm" style={{ fontFamily: "'DM Sans', sans-serif" }}>{summary.customer}</span>
                    <span className={`text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 border ${getSeverityColor(worstSeverity)}`}>
                      {getSeverityBadge(worstSeverity)}
                    </span>
                    <span className="text-[10px] text-muted-foreground bg-muted/30 px-2 py-0.5">{summary.category}</span>
                    <span className="text-[10px] text-muted-foreground">{summary.model} pricing</span>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-right">
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Worst Margin</div>
                    <div className={`font-financial text-sm font-bold ${summary.worstMargin < 0 ? 'text-red-600' : summary.worstMargin < 15 ? 'text-amber-700' : 'text-foreground'}`}>
                      {formatPercent(summary.worstMargin)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Potential Gain</div>
                    <div className="font-financial text-sm font-bold text-green-700">
                      {summary.totalPotentialGain > 0 ? `+${formatCurrency(summary.totalPotentialGain)}` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Jobs</div>
                    <div className="font-financial text-sm">{summary.consignmentsAffected}</div>
                  </div>
                  {isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                </div>
              </div>

              {/* Expanded zone detail */}
              {isExpanded && (
                <div className="border-t-2 border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/20 border-b border-border/50">
                        <th className="text-left px-4 py-2 text-[9px] uppercase tracking-wider text-muted-foreground font-medium">Zone</th>
                        <th className="text-center px-2 py-2 text-[9px] uppercase tracking-wider text-muted-foreground font-medium">Severity</th>
                        <th className="text-right px-3 py-2 text-[9px] uppercase tracking-wider text-muted-foreground font-medium">Current Rate</th>
                        <th className="text-right px-3 py-2 text-[9px] uppercase tracking-wider text-muted-foreground font-medium">Est. Cost</th>
                        <th className="text-right px-3 py-2 text-[9px] uppercase tracking-wider text-muted-foreground font-medium">Actual Avg Rev</th>
                        <th className="text-right px-3 py-2 text-[9px] uppercase tracking-wider text-muted-foreground font-medium">Margin</th>
                        <th className="text-right px-3 py-2 text-[9px] uppercase tracking-wider text-muted-foreground font-medium">Suggested Rate</th>
                        <th className="text-right px-3 py-2 text-[9px] uppercase tracking-wider text-muted-foreground font-medium">Jobs</th>
                        <th className="text-left px-3 py-2 text-[9px] uppercase tracking-wider text-muted-foreground font-medium">Assessment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.alerts.map(alert => (
                        <tr key={alert.id} className={`border-b border-border/30 ${alert.severity === 'critical' ? 'bg-red-50/50' : alert.severity === 'warning' ? 'bg-amber-50/30' : ''}`}>
                          <td className="px-4 py-2 text-xs font-medium">
                            {alert.zone === 'metro' ? 'Metro / Close' : alert.zone.replace('area', 'Area ')}
                          </td>
                          <td className="px-2 py-2 text-center">
                            <span className={`text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 border ${getSeverityColor(alert.severity)}`}>
                              {getSeverityBadge(alert.severity)}
                            </span>
                          </td>
                          <td className="px-3 py-2 font-financial text-xs text-right">{formatCurrency(alert.currentRate)}</td>
                          <td className="px-3 py-2 font-financial text-xs text-right text-muted-foreground">{formatCurrency(alert.estimatedCost)}</td>
                          <td className="px-3 py-2 font-financial text-xs text-right">
                            {alert.actualAvgRevenue !== null ? formatCurrency(alert.actualAvgRevenue) : <span className="text-muted-foreground/50 italic">no data</span>}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <span className={`font-financial text-xs font-bold ${
                              alert.margin < 0 ? 'text-red-600' :
                              alert.margin < 15 ? 'text-amber-700' :
                              alert.margin < 30 ? 'text-yellow-700' :
                              'text-green-700'
                            }`}>
                              {formatPercent(alert.margin)}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right">
                            {alert.suggestedRate > alert.currentRate ? (
                              <span className="font-financial text-xs font-bold text-green-700 inline-flex items-center gap-1">
                                <ArrowUpRight className="w-3 h-3" />
                                {formatCurrency(alert.suggestedRate)}
                              </span>
                            ) : (
                              <span className="font-financial text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-financial text-xs text-right">
                            {alert.consignmentCount > 0 ? alert.consignmentCount : <span className="text-muted-foreground/50">—</span>}
                          </td>
                          <td className="px-3 py-2 text-[10px] text-muted-foreground max-w-[250px]">{alert.reasoning}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Extras pricing */}
                  {(() => {
                    const pricing = CUSTOMER_PRICING.find(p => p.name === summary.customer);
                    if (!pricing || pricing.extras.length === 0) return null;
                    return (
                      <div className="px-5 py-3 border-t border-border/30 bg-muted/5">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-2">Add-On / Extras Pricing</div>
                        <div className="flex flex-wrap gap-3">
                          {pricing.extras.map((extra, i) => (
                            <div key={i} className="text-xs bg-muted/20 px-3 py-1.5 border border-border/50">
                              <span className="text-muted-foreground">{extra.desc}:</span>{' '}
                              <span className="font-financial font-medium">{extra.price > 0 ? formatCurrency(extra.price) : 'Base +50%'}</span>
                            </div>
                          ))}
                        </div>
                        {pricing.notes && (
                          <p className="text-[10px] text-muted-foreground mt-2 italic">{pricing.notes}</p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom note */}
      <div className="bg-muted/10 border-2 border-border p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />
          <div className="text-xs text-muted-foreground space-y-1">
            <p><strong>How to read this:</strong> Each customer is checked across all 5 delivery zones. The "Suggested Rate" targets a 35% gross margin (before fuel & RUC). Actual margins will be lower once Webfleet GPS data adds fuel and RUC costs.</p>
            <p><strong>Cost model:</strong> Uses shared daily truck cost — each truck loads all jobs at the warehouse, then delivers in sequence. Daily truck cost (wages + maintenance) is divided equally across all consignments on that run. Average cost per consignment: $23 (small runs ~$40, medium ~$27, large ~$19). Where real delivery data exists, actual run-based costs are used.</p>
            <p><strong>Important:</strong> These margins are BEFORE fuel and RUC costs. Once Webfleet GPS provides actual km data, fuel ($0.258/km) and RUC ($0.1745/km) will reduce margins. Monitor closely once those costs are added.</p>
            <p><strong>Action:</strong> All customers currently show healthy margins on wages + maintenance. Focus shifts to monitoring once fuel/RUC data is connected. Use the Pricing Analysis page for zone-by-zone rate comparisons.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
