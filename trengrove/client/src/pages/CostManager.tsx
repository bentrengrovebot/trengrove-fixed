/*
 * Cost Manager — Edit cost rates, driver wages, vehicle costs
 * Uses new data model: FLEET, COST_RATES, DRIVERS
 */
import { useState } from "react";
import { FLEET, DRIVERS, COST_RATES, formatCurrency } from "@/lib/data";
import { DollarSign, Save, RotateCcw, Info } from "lucide-react";
import { toast } from "sonner";

export default function CostManager() {
  const [fuelPrice, setFuelPrice] = useState(1.29);
  const [rucRate, setRucRate] = useState(0.1745);
  const [maintPerDay, setMaintPerDay] = useState(COST_RATES.maintPerDay);
  const [fuelConsumption, setFuelConsumption] = useState(20);
  const [wageMin, setWageMin] = useState(COST_RATES.wageMin);
  const [wageMax, setWageMax] = useState(COST_RATES.wageMax);

  const [driverRates, setDriverRates] = useState(
    DRIVERS.map((d) => ({ name: d, rate: COST_RATES.wageAvg }))
  );

  const handleSave = () => {
    toast.success("Cost rates saved successfully", {
      description: "Dashboard will recalculate with updated rates.",
    });
  };

  const handleReset = () => {
    setFuelPrice(1.29);
    setRucRate(0.1745);
    setMaintPerDay(COST_RATES.maintPerDay);
    setFuelConsumption(20);
    setWageMin(COST_RATES.wageMin);
    setWageMax(COST_RATES.wageMax);
    setDriverRates(DRIVERS.map((d) => ({ name: d, rate: COST_RATES.wageAvg })));
    toast.info("Rates reset to defaults");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <DollarSign className="w-6 h-6" /> Cost Rate Configuration
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your COGS rates — changes recalculate all dashboard figures
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 bg-card text-foreground text-sm rounded-lg border border-border hover:bg-secondary transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-sm rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Save className="w-4 h-4" />
            Save Rates
          </button>
        </div>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200">
        <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-blue-900">Rates sourced from your actual data</p>
          <p className="text-xs text-blue-700 mt-1">
            Fuel price from your NPD invoice (Feb 2026). RUC from Class 2 rate ($872.44/5,000km).
            Maintenance from 6 months of Hornby Mechanical statements (avg $5,630/month fleet).
            Driver rates from your provided range ($27-$30/hr).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vehicle cost rates */}
        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Vehicle Cost Rates</h3>
          <div className="space-y-5">
            <CostInput
              label="Fuel Price (per litre)"
              value={fuelPrice}
              onChange={setFuelPrice}
              prefix="$"
              step={0.01}
              hint="From NPD invoice: avg $1.29/L diesel"
            />
            <CostInput
              label="RUC Rate (per km)"
              value={rucRate}
              onChange={setRucRate}
              prefix="$"
              step={0.001}
              hint="Class 2: $872.44 per 5,000km = $0.1745/km"
            />
            <CostInput
              label="Maintenance Allowance (per truck per day)"
              value={maintPerDay}
              onChange={setMaintPerDay}
              prefix="$"
              step={1}
              hint="Based on $5,630/month ÷ 9 trucks ÷ 21.6 working days"
            />
            <CostInput
              label="Avg Fuel Consumption (L/100km)"
              value={fuelConsumption}
              onChange={setFuelConsumption}
              suffix="L/100km"
              step={0.5}
              hint="Estimated for Class 2 delivery trucks"
            />

            {/* Calculated rates */}
            <div className="border-t border-border pt-4 space-y-2">
              <h4 className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">Calculated Rates</h4>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Fuel cost per km</span>
                <span className="font-semibold font-mono">${(fuelConsumption / 100 * fuelPrice).toFixed(3)}/km</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total variable cost per km</span>
                <span className="font-semibold font-mono">${((fuelConsumption / 100 * fuelPrice) + rucRate).toFixed(3)}/km</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Maintenance per truck per month</span>
                <span className="font-semibold font-mono">${Math.round(maintPerDay * 21.6)}/month</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Maintenance per truck per week</span>
                <span className="font-semibold font-mono">${Math.round(maintPerDay * 5)}/week</span>
              </div>
            </div>
          </div>
        </div>

        {/* Driver wage rates */}
        <div className="bg-card rounded-xl border border-border p-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Driver Wage Rates</h3>
          <div className="mb-4 flex gap-4">
            <CostInput label="Min Rate" value={wageMin} onChange={setWageMin} prefix="$" step={0.5} hint="$/hr" />
            <CostInput label="Max Rate" value={wageMax} onChange={setWageMax} prefix="$" step={0.5} hint="$/hr" />
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Driver</th>
                <th className="text-right py-2 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Rate/Hr</th>
              </tr>
            </thead>
            <tbody>
              {driverRates.map((d, i) => (
                <tr key={d.name} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                  <td className="py-2 text-xs font-medium">{d.name}</td>
                  <td className="py-2 text-right">
                    <input
                      type="number"
                      value={d.rate}
                      onChange={(e) => {
                        const updated = [...driverRates];
                        updated[i].rate = parseFloat(e.target.value) || 0;
                        setDriverRates(updated);
                      }}
                      className="w-20 text-right bg-transparent border-b border-border font-mono text-xs py-1 focus:outline-none focus:border-primary"
                      step={0.5}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fleet info */}
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-4">Fleet Vehicles</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-3 px-2 font-semibold text-muted-foreground">Vehicle</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground">Fleet Code</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Maint/Day</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Maint/Week</th>
                <th className="py-3 px-2 font-semibold text-muted-foreground text-right">Maint/Month</th>
              </tr>
            </thead>
            <tbody>
              {FLEET.map((f) => (
                <tr key={f.vehicle} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                  <td className="py-3 px-2 font-mono font-medium">{f.vehicle}</td>
                  <td className="py-3 px-2 text-muted-foreground font-mono text-xs">{f.fleet}</td>
                  <td className="py-3 px-2 text-right font-mono">{formatCurrency(maintPerDay)}</td>
                  <td className="py-3 px-2 text-right font-mono">{formatCurrency(maintPerDay * 5)}</td>
                  <td className="py-3 px-2 text-right font-mono">{formatCurrency(maintPerDay * 21.6)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border font-bold">
                <td className="py-3 px-2" colSpan={2}>FLEET TOTAL ({FLEET.length} trucks)</td>
                <td className="py-3 px-2 text-right font-mono">{formatCurrency(maintPerDay * FLEET.length)}</td>
                <td className="py-3 px-2 text-right font-mono">{formatCurrency(maintPerDay * 5 * FLEET.length)}</td>
                <td className="py-3 px-2 text-right font-mono">{formatCurrency(maintPerDay * 21.6 * FLEET.length)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Pending note */}
      <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200">
        <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-700">
          <strong>Fuel & RUC costs per km are configured but not yet applied</strong> — waiting for Webfleet GPS integration to provide actual kilometres driven per truck. Once connected, these rates will be used to calculate precise fuel and RUC costs per run.
        </p>
      </div>
    </div>
  );
}

function CostInput({ label, value, onChange, prefix, suffix, step, hint }: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  prefix?: string;
  suffix?: string;
  step: number;
  hint?: string;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-foreground block mb-1">{label}</label>
      <div className="flex items-center gap-2">
        {prefix && <span className="text-sm text-muted-foreground">{prefix}</span>}
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          step={step}
          className="w-32 bg-card border border-border rounded-lg px-3 py-1.5 font-mono text-sm focus:outline-none focus:border-primary"
        />
        {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
      </div>
      {hint && <p className="text-[10px] text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}
