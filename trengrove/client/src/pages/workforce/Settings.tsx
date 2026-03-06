/**
 * Settings — Configuration and data management
 * Simplified version for static project (no tRPC/auth)
 */
import { useState } from "react";
import {
  Settings as SettingsIcon,
  Link2,
  CheckCircle,
  AlertTriangle,
  Truck,
  Users,
  Database,
  Globe,
} from "lucide-react";

const integrations = [
  {
    name: "HiTrak TMS",
    description: "Delivery runs, consignments, invoices, and customer data",
    status: "connected" as const,
    icon: Truck,
    details: "Data imported via CSV export. API access pending (awaiting credentials from Elaine).",
  },
  {
    name: "Webfleet GPS",
    description: "Real-time vehicle tracking, trip reports, standstill data",
    status: "pending" as const,
    icon: Globe,
    details: "API key requested. Once connected, enables km-based fuel/RUC cost allocation.",
  },
  {
    name: "Workforce Hub",
    description: "Driver hours, timesheets, leave management, payroll export",
    status: "connected" as const,
    icon: Users,
    details: "Using embedded team data from spreadsheet import.",
  },
  {
    name: "iPayroll",
    description: "Payroll integration for automated wage data sync",
    status: "planned" as const,
    icon: Database,
    details: "Future integration — will automate wage cost data into the profitability model.",
  },
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState<"integrations" | "costs" | "about">("integrations");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-muted-foreground" />
          Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage integrations, cost configuration, and system settings
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 border-b border-border">
        {(["integrations", "costs", "about"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
              activeTab === tab
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "integrations" && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Data integrations powering the Trengrove Transport Operations Hub.
          </p>
          {integrations.map((integration) => {
            const Icon = integration.icon;
            return (
              <div key={integration.name} className="tile flex items-start gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  integration.status === "connected" ? "bg-emerald-50" :
                  integration.status === "pending" ? "bg-amber-50" : "bg-slate-50"
                }`}>
                  <Icon className={`w-5 h-5 ${
                    integration.status === "connected" ? "text-emerald-600" :
                    integration.status === "pending" ? "text-amber-600" : "text-slate-400"
                  }`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">{integration.name}</h3>
                    <span className={`status-pill text-[10px] ${
                      integration.status === "connected" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                      integration.status === "pending" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                      "bg-slate-50 text-slate-500 border border-slate-200"
                    }`}>
                      {integration.status === "connected" ? "Connected" :
                       integration.status === "pending" ? "Pending" : "Planned"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{integration.description}</p>
                  <p className="text-xs text-muted-foreground/70 mt-1">{integration.details}</p>
                </div>
                {integration.status === "connected" ? (
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                ) : integration.status === "pending" ? (
                  <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                ) : (
                  <Link2 className="w-5 h-5 text-slate-300 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === "costs" && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Cost rates used in profitability calculations. Edit these in the Cost Manager page.
          </p>
          <div className="tile">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Cost Category</th>
                  <th className="text-right py-2 text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Rate</th>
                  <th className="text-right py-2 text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Source</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border/50">
                  <td className="py-2.5">Driver Wages</td>
                  <td className="py-2.5 text-right data-value">$27 - $30/hr</td>
                  <td className="py-2.5 text-right text-xs text-muted-foreground">Manual input</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2.5">Fuel</td>
                  <td className="py-2.5 text-right data-value text-amber-600">Pending Webfleet</td>
                  <td className="py-2.5 text-right text-xs text-muted-foreground">NPD Fuel Card</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2.5">RUC</td>
                  <td className="py-2.5 text-right data-value text-amber-600">Pending Webfleet</td>
                  <td className="py-2.5 text-right text-xs text-muted-foreground">$0.1745/km (Class 2)</td>
                </tr>
                <tr>
                  <td className="py-2.5">Maintenance</td>
                  <td className="py-2.5 text-right data-value">$626/truck/month</td>
                  <td className="py-2.5 text-right text-xs text-muted-foreground">Hornby Mechanical</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "about" && (
        <div className="tile space-y-3">
          <h3 className="text-sm font-semibold text-foreground">Trengrove Transport Operations Hub</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            A unified platform combining fleet profitability analysis with workforce management.
            Built to give Trengrove Transport real-time visibility into truck-level P&L, customer
            profitability, driver efficiency, and team operations.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Version</p>
              <p className="text-sm text-foreground">1.0.0</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Data Period</p>
              <p className="text-sm text-foreground">26 Feb — 04 Mar 2026</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Fleet Size</p>
              <p className="text-sm text-foreground">9 Trucks</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Team Size</p>
              <p className="text-sm text-foreground">10 Drivers + Office Staff</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
