/*
 * Alerts — Full alerts view with filtering and acknowledgement
 * Design: EveryDollar-inspired — clean white cards, soft severity colors
 */
import { useState } from "react";
import {
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle,
  Clock,
  User,
} from "lucide-react";
import { alerts, getEmployeeById, type Alert } from "@/lib/data";

function AlertCard({ alert, onAcknowledge }: { alert: Alert; onAcknowledge: (id: string) => void }) {
  const employee = alert.employeeId ? getEmployeeById(alert.employeeId) : null;

  const severityConfig = {
    critical: {
      icon: AlertCircle,
      border: "border-red-200",
      bg: "bg-red-50",
      label: "Critical",
      labelCls: "bg-red-100 text-red-700 border-red-200",
      iconColor: "text-red-600",
    },
    warning: {
      icon: AlertTriangle,
      border: "border-amber-200",
      bg: "bg-amber-50",
      label: "Warning",
      labelCls: "bg-amber-100 text-amber-700 border-amber-200",
      iconColor: "text-amber-600",
    },
    info: {
      icon: Info,
      border: "border-border",
      bg: "bg-blue-50",
      label: "Info",
      labelCls: "bg-blue-100 text-blue-700 border-blue-200",
      iconColor: "text-blue-600",
    },
  };

  const config = severityConfig[alert.type];
  const Icon = config.icon;

  return (
    <div className={`tile ${config.border} ${alert.acknowledged ? "opacity-50" : ""}`}>
      <div className="flex items-start gap-4">
        <div className={`w-10 h-10 rounded-xl ${config.bg} flex items-center justify-center shrink-0`}>
          <Icon className={`w-5 h-5 ${config.iconColor}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className={`status-pill text-[11px] border ${config.labelCls}`}>
              {config.label}
            </span>
            <span className="text-[11px] text-muted-foreground px-2 py-0.5 rounded-full bg-gray-100 border border-gray-200">
              {alert.category}
            </span>
            {employee && (
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <User className="w-3 h-3" />
                {employee.name}
              </span>
            )}
          </div>
          <h3 className="text-sm font-semibold text-foreground">{alert.title}</h3>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{alert.description}</p>
          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-3">
              {alert.metric && (
                <span className="text-[11px] data-value px-2.5 py-1 rounded-md bg-gray-50 text-foreground border border-gray-200 font-medium">
                  {alert.metric}
                </span>
              )}
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(alert.timestamp).toLocaleDateString("en-NZ", { day: "numeric", month: "short", year: "numeric" })}
              </span>
            </div>
            {!alert.acknowledged && (
              <button
                onClick={() => onAcknowledge(alert.id)}
                className="text-xs text-primary hover:text-primary/80 font-semibold flex items-center gap-1 transition-colors"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Acknowledge
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Alerts() {
  const [acknowledged, setAcknowledged] = useState<Set<string>>(
    new Set(alerts.filter(a => a.acknowledged).map(a => a.id))
  );
  const [filter, setFilter] = useState<"active" | "all" | "critical" | "warning">("active");

  const handleAcknowledge = (id: string) => {
    setAcknowledged(prev => { const next = new Set(Array.from(prev)); next.add(id); return next; });
  };

  const filteredAlerts = alerts
    .map(a => ({ ...a, acknowledged: acknowledged.has(a.id) }))
    .filter(a => {
      if (filter === "active") return !a.acknowledged;
      if (filter === "critical") return a.type === "critical";
      if (filter === "warning") return a.type === "warning";
      return true;
    })
    .sort((a, b) => {
      const priority = { critical: 0, warning: 1, info: 2 };
      return priority[a.type] - priority[b.type];
    });

  const activeCount = alerts.filter(a => !acknowledged.has(a.id)).length;
  const criticalCount = alerts.filter(a => a.type === "critical" && !acknowledged.has(a.id)).length;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Alerts</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {activeCount} active alert{activeCount !== 1 ? "s" : ""}
            {criticalCount > 0 && (
              <span className="text-red-600 font-medium"> — {criticalCount} critical</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
          {(["active", "critical", "warning", "all"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-all capitalize ${
                filter === f
                  ? "bg-white text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="tile text-center py-16">
            <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
            <p className="text-sm text-foreground font-semibold">All clear</p>
            <p className="text-xs text-muted-foreground mt-1">No alerts matching this filter</p>
          </div>
        ) : (
          filteredAlerts.map(alert => (
            <AlertCard key={alert.id} alert={alert} onAcknowledge={handleAcknowledge} />
          ))
        )}
      </div>
    </div>
  );
}
