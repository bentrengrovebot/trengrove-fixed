/*
  DESIGN: Industrial Command Centre
  Pricing Analysis page: Cross-reference 29 customer pricing sheets against cost structure
  Identify profitable/unprofitable customer-zone combos, flag repricing candidates
*/
import { useState, useMemo } from 'react';
import {
  CUSTOMER_PRICING,
  ZONE_COST_ESTIMATES,
  getZoneMargin,
  getCustomersByCategory,
  getRepricingCandidates,
  type CustomerPricing,
  type CustomerCategory,
} from '@/lib/pricing-data';
import { formatCurrency, formatPercent } from '@/lib/data';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ScatterChart, Scatter, ZAxis, Cell, Legend,
} from 'recharts';
import { AlertTriangle, TrendingUp, DollarSign, Tag, ChevronDown, ChevronRight } from 'lucide-react';

const ZONE_LABELS: Record<string, string> = {
  metro: 'Metro',
  area1: 'Area 1',
  area2: 'Area 2',
  area3: 'Area 3',
  area4: 'Area 4',
};

const CATEGORY_COLORS: Record<CustomerCategory, string> = {
  'Harvey Norman': 'oklch(0.55 0.18 260)',
  'Joinery': 'oklch(0.55 0.18 155)',
  'Kitchen': 'oklch(0.60 0.20 25)',
  'Electrical': 'oklch(0.65 0.18 80)',
  'Other': 'oklch(0.55 0.15 300)',
};

export default function PricingAnalysis() {
  const [selectedCategory, setSelectedCategory] = useState<CustomerCategory | 'All'>('All');
  const [expandedCustomer, setExpandedCustomer] = useState<string | null>(null);

  const byCategory = useMemo(() => getCustomersByCategory(), []);
  const repricingCandidates = useMemo(() => getRepricingCandidates(), []);

  const filteredCustomers = useMemo(() => {
    if (selectedCategory === 'All') return CUSTOMER_PRICING;
    return CUSTOMER_PRICING.filter(c => c.category === selectedCategory);
  }, [selectedCategory]);

  // Danger zone: customers losing money
  const dangerZones = repricingCandidates.filter(c => c.margin < 10);
  const warningZones = repricingCandidates.filter(c => c.margin >= 10 && c.margin < 20);

  // Metro comparison chart data
  const metroComparison = CUSTOMER_PRICING
    .filter(c => (c.model === 'zone' || c.model === 'flat') && (c.metro || c.flatRate))
    .map(c => {
      const price = c.flatRate || c.metro || 0;
      const { profit, margin } = getZoneMargin(price, 'metro');
      return { name: c.name.length > 18 ? c.name.slice(0, 16) + '...' : c.name, price, cost: ZONE_COST_ESTIMATES.metro.estimatedCost, profit, margin, category: c.category };
    })
    .sort((a, b) => a.margin - b.margin);

  // Scatter data: price vs margin across all zones
  const scatterData = repricingCandidates.map(c => ({
    x: c.price,
    y: c.margin,
    z: 80,
    name: `${c.customer} (${ZONE_LABELS[c.zone]})`,
    category: CUSTOMER_PRICING.find(p => p.name === c.customer)?.category || 'Other',
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-card border-2 border-border p-5">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h2 className="text-xl font-bold" style={{ fontFamily: "'DM Sans', sans-serif" }}>
              Pricing Profitability Analysis
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {CUSTOMER_PRICING.length} customer pricing sheets analysed against estimated delivery costs
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Filter</span>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value as CustomerCategory | 'All')}
              className="bg-card border-2 border-border px-3 py-1.5 text-sm focus:outline-none focus:border-primary"
            >
              <option value="All">All Customers ({CUSTOMER_PRICING.length})</option>
              {Object.entries(byCategory).map(([cat, custs]) => (
                <option key={cat} value={cat}>{cat} ({custs.length})</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Alert banners */}
      {dangerZones.length > 0 && (
        <div className="bg-red-50 border-2 border-red-300 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-900">
              {dangerZones.length} customer-zone combinations with margins below 10%
            </p>
            <p className="text-xs text-red-700 mt-1">
              These deliveries may be costing you more than you're earning. Top concerns:
              {' '}{dangerZones.slice(0, 3).map(d => `${d.customer} ${ZONE_LABELS[d.zone]} (${formatPercent(d.margin)})`).join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border-2 border-border p-4">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-1">Customers</div>
          <div className="font-financial text-xl font-bold text-foreground">{CUSTOMER_PRICING.length}</div>
          <div className="text-xs text-muted-foreground mt-1">Across {Object.keys(byCategory).filter(k => byCategory[k as CustomerCategory].length > 0).length} categories</div>
        </div>
        <div className="bg-card border-2 border-border p-4">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-1">Avg Metro Rate</div>
          <div className="font-financial text-xl font-bold text-foreground">
            ${Math.round(metroComparison.reduce((s, c) => s + c.price, 0) / metroComparison.length)}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Est. cost: ${ZONE_COST_ESTIMATES.metro.estimatedCost}</div>
        </div>
        <div className="bg-red-50 border-2 border-red-200 p-4">
          <div className="text-[10px] uppercase tracking-wider text-red-600 font-medium mb-1">At Risk</div>
          <div className="font-financial text-xl font-bold text-red-700">{dangerZones.length}</div>
          <div className="text-xs text-red-600 mt-1">Margin below 10%</div>
        </div>
        <div className="bg-amber-50 border-2 border-amber-200 p-4">
          <div className="text-[10px] uppercase tracking-wider text-amber-600 font-medium mb-1">Watch List</div>
          <div className="font-financial text-xl font-bold text-amber-700">{warningZones.length}</div>
          <div className="text-xs text-amber-600 mt-1">Margin 10-20%</div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Metro rate comparison */}
        <div className="bg-card border-2 border-border p-5">
          <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-4">Metro Rate Comparison (Margin %)</h3>
          <ResponsiveContainer width="100%" height={360}>
            <BarChart data={metroComparison} layout="vertical" barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.90 0.005 80)" />
              <XAxis type="number" tick={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }} tickFormatter={v => `${v}%`} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={120} />
              <Tooltip
                contentStyle={{ border: '2px solid oklch(0.88 0.008 80)', fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}
                formatter={(value: number, name: string) => {
                  if (name === 'margin') return [`${value.toFixed(1)}%`, 'Margin'];
                  return [`$${value}`, name];
                }}
              />
              <Bar dataKey="margin" name="Margin %">
                {metroComparison.map((entry, index) => (
                  <Cell
                    key={index}
                    fill={entry.margin >= 30 ? 'oklch(0.55 0.18 155)' : entry.margin >= 15 ? 'oklch(0.65 0.18 80)' : 'oklch(0.55 0.22 25)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Price vs Margin scatter */}
        <div className="bg-card border-2 border-border p-5">
          <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-4">Price vs Margin (All Zones)</h3>
          <ResponsiveContainer width="100%" height={360}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.90 0.005 80)" />
              <XAxis type="number" dataKey="x" name="Price" tick={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }} tickFormatter={v => `$${v}`} label={{ value: 'Price (excl GST)', position: 'bottom', fontSize: 10, offset: -5 }} />
              <YAxis type="number" dataKey="y" name="Margin" tick={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }} tickFormatter={v => `${v}%`} label={{ value: 'Margin %', angle: -90, position: 'insideLeft', fontSize: 10 }} />
              <ZAxis type="number" dataKey="z" range={[40, 120]} />
              <Tooltip
                contentStyle={{ border: '2px solid oklch(0.88 0.008 80)', fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}
                formatter={(value: number, name: string) => {
                  if (name === 'Price') return [`$${value}`, 'Price'];
                  if (name === 'Margin') return [`${value.toFixed(1)}%`, 'Margin'];
                  return [value, name];
                }}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.name || ''}
              />
              <Scatter data={scatterData} name="Customer-Zone">
                {scatterData.map((entry, index) => (
                  <Cell
                    key={index}
                    fill={CATEGORY_COLORS[entry.category as CustomerCategory] || 'oklch(0.55 0.15 300)'}
                    fillOpacity={0.7}
                  />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-2 justify-center flex-wrap">
            {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
              <div key={cat} className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <div className="w-2.5 h-2.5" style={{ backgroundColor: color }} />
                {cat}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Zone cost assumptions */}
      <div className="bg-card border-2 border-border p-5">
        <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-3">Estimated Delivery Cost by Zone</h3>
        <p className="text-xs text-muted-foreground mb-3">
          These estimates include driver wages, fuel, RUC, and maintenance based on your actual cost rates. They assume a single-drop delivery with one driver.
          Actual costs will vary — once real data flows from HiTrak and Webfleet, these will be replaced with actuals.
        </p>
        <div className="grid grid-cols-5 gap-3">
          {Object.entries(ZONE_COST_ESTIMATES).map(([zone, data]) => (
            <div key={zone} className="border-2 border-border/50 p-3 text-center">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{ZONE_LABELS[zone]}</div>
              <div className="font-financial text-lg font-bold mt-1">${data.estimatedCost}</div>
              <div className="text-[10px] text-muted-foreground mt-1">{data.avgKm}km · {data.avgHours}hr</div>
            </div>
          ))}
        </div>
      </div>

      {/* Repricing candidates table */}
      <div className="bg-card border-2 border-border">
        <div className="px-5 py-3 border-b-2 border-border flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Repricing Candidates — Lowest Margin First</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-border bg-muted/30">
                <th className="text-left px-4 py-2.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Customer</th>
                <th className="text-left px-4 py-2.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Zone</th>
                <th className="text-right px-4 py-2.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Price</th>
                <th className="text-right px-4 py-2.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Est. Cost</th>
                <th className="text-right px-4 py-2.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Profit</th>
                <th className="text-right px-4 py-2.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Margin</th>
                <th className="text-right px-4 py-2.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Suggested Price</th>
              </tr>
            </thead>
            <tbody>
              {repricingCandidates.slice(0, 25).map((c, i) => {
                const suggestedPrice = Math.ceil(c.cost / 0.7); // Target 30% margin
                const needsIncrease = c.margin < 25;
                return (
                  <tr key={`${c.customer}-${c.zone}-${i}`} className={`border-b border-border/50 hover:bg-muted/20 transition-colors ${i % 2 === 0 ? '' : 'bg-muted/10'}`}>
                    <td className="px-4 py-2 text-xs font-medium">{c.customer}</td>
                    <td className="px-4 py-2 text-xs text-muted-foreground">{ZONE_LABELS[c.zone]}</td>
                    <td className="px-4 py-2 font-financial text-xs text-right">${c.price}</td>
                    <td className="px-4 py-2 font-financial text-xs text-right text-muted-foreground">${c.cost}</td>
                    <td className={`px-4 py-2 font-financial text-xs text-right font-bold ${c.margin >= 0 ? (c.margin < 10 ? 'text-red-600' : 'text-foreground') : 'text-red-600'}`}>
                      ${c.price - c.cost}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <span className={`font-financial text-xs font-bold px-2 py-0.5 ${
                        c.margin >= 30 ? 'bg-green-100 text-green-800' :
                        c.margin >= 15 ? 'bg-amber-100 text-amber-800' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {formatPercent(c.margin)}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      {needsIncrease ? (
                        <span className="font-financial text-xs text-blue-700 font-bold">${suggestedPrice}</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">OK</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer detail cards */}
      <div className="space-y-2">
        <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-medium px-1">Customer Pricing Detail</h3>
        {filteredCustomers.map(customer => (
          <CustomerCard
            key={customer.name}
            customer={customer}
            expanded={expandedCustomer === customer.name}
            onToggle={() => setExpandedCustomer(expandedCustomer === customer.name ? null : customer.name)}
          />
        ))}
      </div>
    </div>
  );
}

function CustomerCard({ customer, expanded, onToggle }: { customer: CustomerPricing; expanded: boolean; onToggle: () => void }) {
  const zones = ['metro', 'area1', 'area2', 'area3', 'area4'] as const;

  // Calculate average margin for this customer
  let avgMargin = 0;
  let count = 0;
  if (customer.model === 'zone' || customer.model === 'flat') {
    zones.forEach(z => {
      const price = customer.flatRate || customer[z];
      if (price) {
        avgMargin += getZoneMargin(price, z).margin;
        count++;
      }
    });
    avgMargin = count > 0 ? Math.round((avgMargin / count) * 10) / 10 : 0;
  }

  return (
    <div className="bg-card border-2 border-border">
      <button onClick={onToggle} className="w-full px-5 py-3 flex items-center justify-between hover:bg-muted/10 transition-colors">
        <div className="flex items-center gap-3">
          {expanded ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
          <div className="text-left">
            <span className="text-sm font-medium">{customer.name}</span>
            <span className="ml-2 text-[10px] px-2 py-0.5 bg-muted text-muted-foreground">{customer.category}</span>
            <span className="ml-2 text-[10px] text-muted-foreground">{customer.model}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {customer.model === 'flat' && customer.flatRate && (
            <span className="font-financial text-xs">Flat ${customer.flatRate}</span>
          )}
          {customer.metro && (
            <span className="font-financial text-xs">Metro ${customer.metro}</span>
          )}
          {(customer.model === 'zone' || customer.model === 'flat') && (
            <span className={`font-financial text-xs font-bold px-2 py-0.5 ${
              avgMargin >= 30 ? 'bg-green-100 text-green-800' :
              avgMargin >= 15 ? 'bg-amber-100 text-amber-800' :
              'bg-red-100 text-red-700'
            }`}>
              Avg {formatPercent(avgMargin)}
            </span>
          )}
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-4 border-t border-border/50">
          {/* Zone pricing table */}
          {(customer.model === 'zone' || customer.model === 'flat') && (
            <div className="mt-3">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Zone</th>
                    <th className="text-right py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Your Price</th>
                    <th className="text-right py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Est. Cost</th>
                    <th className="text-right py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Profit</th>
                    <th className="text-right py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {zones.map(z => {
                    const price = customer.flatRate || customer[z];
                    if (!price) return null;
                    const { profit, margin } = getZoneMargin(price, z);
                    return (
                      <tr key={z} className="border-b border-border/30">
                        <td className="py-1.5 text-xs">{ZONE_LABELS[z]}</td>
                        <td className="py-1.5 font-financial text-xs text-right font-semibold">${price}</td>
                        <td className="py-1.5 font-financial text-xs text-right text-muted-foreground">${ZONE_COST_ESTIMATES[z].estimatedCost}</td>
                        <td className={`py-1.5 font-financial text-xs text-right font-bold ${profit >= 0 ? 'text-green-700' : 'text-red-600'}`}>${profit}</td>
                        <td className="py-1.5 text-right">
                          <span className={`font-financial text-xs font-bold px-2 py-0.5 ${
                            margin >= 30 ? 'bg-green-100 text-green-800' :
                            margin >= 15 ? 'bg-amber-100 text-amber-800' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {formatPercent(margin)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Unit-tiered pricing */}
          {customer.model === 'unit-tiered' && customer.unitTiers && (
            <div className="mt-3">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Units</th>
                    <th className="text-right py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Metro</th>
                    <th className="text-right py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Area 1</th>
                    <th className="text-right py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Area 2</th>
                    <th className="text-right py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Area 3</th>
                    <th className="text-right py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Area 4</th>
                  </tr>
                </thead>
                <tbody>
                  {customer.unitTiers.map(tier => (
                    <tr key={tier.range} className="border-b border-border/30">
                      <td className="py-1.5 text-xs font-medium">{tier.range}</td>
                      <td className="py-1.5 font-financial text-xs text-right">${tier.metro}</td>
                      <td className="py-1.5 font-financial text-xs text-right">${tier.area1}</td>
                      <td className="py-1.5 font-financial text-xs text-right">${tier.area2}</td>
                      <td className="py-1.5 font-financial text-xs text-right">${tier.area3}</td>
                      <td className="py-1.5 font-financial text-xs text-right">${tier.area4}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Per-item pricing */}
          {customer.model === 'per-item' && customer.extras.length > 0 && (
            <div className="mt-3">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Item</th>
                    <th className="text-right py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {customer.extras.map((e, i) => (
                    <tr key={i} className="border-b border-border/30">
                      <td className="py-1.5 text-xs">{e.desc}</td>
                      <td className="py-1.5 font-financial text-xs text-right font-semibold">${e.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Extras for zone-based */}
          {customer.extras.length > 0 && customer.model !== 'per-item' && (
            <div className="mt-3">
              <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-1">Add-On Services</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {customer.extras.map((e, i) => (
                  <div key={i} className="flex justify-between text-xs border border-border/30 px-2 py-1">
                    <span className="text-muted-foreground">{e.desc}</span>
                    <span className="font-financial font-semibold ml-2">${e.price}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {customer.notes && (
            <p className="text-[10px] text-muted-foreground mt-2 italic">{customer.notes}</p>
          )}
          <p className="text-[10px] text-muted-foreground mt-1">Effective: {customer.effectiveDate}</p>
        </div>
      )}
    </div>
  );
}
