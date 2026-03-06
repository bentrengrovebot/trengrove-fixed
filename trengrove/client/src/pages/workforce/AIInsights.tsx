/*
 * AI Insights — Weekly AI-generated workforce analysis
 * Design: EveryDollar-inspired — clean white, left-border severity, soft icons
 */
import {
  Brain,
  AlertTriangle,
  TrendingUp,
  Users,
  CheckCircle,
  Zap,
  Calendar,
} from "lucide-react";
import { aiInsights, getEmployeeById } from "@/lib/data";

const categoryConfig = {
  fatigue: { icon: AlertTriangle, color: "text-red-600", bg: "bg-red-50", label: "Fatigue Risk" },
  attendance: { icon: Calendar, color: "text-amber-600", bg: "bg-amber-50", label: "Attendance" },
  workload: { icon: Users, color: "text-blue-600", bg: "bg-blue-50", label: "Workload" },
  positive: { icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50", label: "Positive" },
  trend: { icon: TrendingUp, color: "text-blue-600", bg: "bg-blue-50", label: "Trend" },
};

const severityBorder = {
  high: "border-l-red-500",
  medium: "border-l-amber-500",
  low: "border-l-emerald-500",
};

export default function AIInsights() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="tile">
        <div className="flex items-start gap-5">
          <div className="w-14 h-14 rounded-2xl bg-violet-50 flex items-center justify-center shrink-0">
            <Brain className="w-7 h-7 text-violet-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">AI Weekly Analysis</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Generated for the week of <span className="font-semibold text-foreground">24 Feb — 28 Feb 2026</span>
            </p>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed max-w-2xl">
              This analysis reviews timesheet data, sick leave records, and historical trends across all employees.
              In production, this would be powered by Zapier + ChatGPT analysing your Google Sheets data every Monday morning.
            </p>
          </div>
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "Total Insights", value: aiInsights.length, color: "text-blue-600" },
          { label: "High Severity", value: aiInsights.filter(i => i.severity === "high").length, color: "text-red-600" },
          { label: "Medium", value: aiInsights.filter(i => i.severity === "medium").length, color: "text-amber-600" },
          { label: "Low / Positive", value: aiInsights.filter(i => i.severity === "low").length, color: "text-emerald-600" },
          { label: "Employees Flagged", value: new Set(aiInsights.flatMap(i => i.relatedEmployees)).size, color: "text-foreground" },
        ].map((stat, i) => (
          <div key={i} className="tile text-center py-4">
            <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">{stat.label}</p>
            <p className={`text-xl font-bold data-value mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Insight cards */}
      <div className="space-y-4">
        {aiInsights.map(insight => {
          const config = categoryConfig[insight.category];
          const Icon = config.icon;
          const relatedNames = insight.relatedEmployees
            .map(id => getEmployeeById(id)?.name)
            .filter(Boolean);

          return (
            <div
              key={insight.id}
              className={`tile border-l-4 ${severityBorder[insight.severity]}`}
            >
              <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-xl ${config.bg} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-5 h-5 ${config.color}`} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className={`status-pill text-[11px] border ${config.bg} ${config.color}`} style={{ borderColor: "transparent" }}>
                      {config.label}
                    </span>
                    <span className={`status-pill text-[11px] ${
                      insight.severity === "high" ? "severity-critical" :
                      insight.severity === "medium" ? "severity-warning" :
                      "severity-good"
                    }`}>
                      {insight.severity} severity
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">{insight.title}</h3>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{insight.body}</p>
                  {relatedNames.length > 0 && (
                    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                      <Users className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-[11px] text-muted-foreground">
                        Related: {relatedNames.join(", ")}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* How it works note */}
      <div className="tile bg-blue-50 border-blue-100">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">How This Works in Production</h3>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              A Zapier workflow runs every Monday at 7:00 AM. It reads your Google Sheets timesheet data
              (auto-populated from Connecteam), sends it to ChatGPT for analysis, and emails you a summary
              like the insights above. The dashboard would display the latest analysis automatically.
              Setup takes approximately 30–60 minutes with a Zapier paid plan (~$20/month).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
