/**
 * DriverProgressionView — Driver-facing progression page.
 * Shows current level, progress toward next level, metric breakdowns, and history.
 * Mobile-first design with gamification elements.
 */
import { trpc } from "@/lib/trpc";
import {
  Shield,
  ThumbsUp,
  Star,
  Award,
  Crown,
  Clock,
  ClipboardCheck,
  CalendarCheck,
  BookOpen,
  AlertTriangle,
  Heart,
  ChevronRight,
  TrendingUp,
  Loader2,
  Lock,
  CheckCircle2,
} from "lucide-react";

interface Props {
  driverId: number;
  driverName: string;
}

const LEVEL_ICONS: Record<string, React.ElementType> = {
  shield: Shield,
  "thumbs-up": ThumbsUp,
  star: Star,
  award: Award,
  crown: Crown,
};

function LevelIcon({ icon, color, size = 24 }: { icon: string; color: string; size?: number }) {
  const Icon = LEVEL_ICONS[icon] || Shield;
  return <Icon style={{ color, width: size, height: size }} />;
}

export default function DriverProgressionView({ driverId, driverName }: Props) {
  const { data, isLoading } = trpc.progression.getDriverProgression.useQuery(
    { driverId },
    { refetchInterval: 60000 }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
      </div>
    );
  }

  const { progression, currentLevel, nextLevel, levels } = data ?? {};

  return (
    <div className="px-4 py-5 space-y-5 driver-page-enter">
      {/* Current Level Hero */}
      <div
        className="rounded-2xl p-6 text-center relative overflow-hidden"
        style={{
          background: currentLevel
            ? `linear-gradient(135deg, ${currentLevel.color}22, ${currentLevel.color}08)`
            : "linear-gradient(135deg, #f1f5f9, #e2e8f0)",
        }}
      >
        {/* Level Badge */}
        <div
          className="w-20 h-20 rounded-full mx-auto flex items-center justify-center shadow-lg mb-3"
          style={{
            backgroundColor: currentLevel?.color ?? "#94a3b8",
            boxShadow: `0 8px 24px ${currentLevel?.color ?? "#94a3b8"}40`,
          }}
        >
          <LevelIcon
            icon={currentLevel?.icon ?? "shield"}
            color="#ffffff"
            size={36}
          />
        </div>

        <h2 className="text-xl font-bold text-slate-900">
          {currentLevel?.name ?? "Getting Started"}
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          {currentLevel?.description ?? "Complete your first metrics to earn a level"}
        </p>

        {/* Overall Score */}
        {progression && (
          <div className="mt-4">
            <div className="inline-flex items-center gap-2 bg-white/80 rounded-full px-4 py-2 shadow-sm">
              <TrendingUp className="w-4 h-4 text-blue-500" />
              <span className="text-2xl font-bold text-slate-900">
                {progression.overallScore}
              </span>
              <span className="text-sm text-slate-400">/100</span>
            </div>
          </div>
        )}
      </div>

      {/* Next Level Progress */}
      {nextLevel && progression && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Next Level
            </p>
            <div className="flex items-center gap-1.5">
              <LevelIcon icon={nextLevel.icon} color={nextLevel.color} size={16} />
              <span className="text-sm font-bold" style={{ color: nextLevel.color }}>
                {nextLevel.name}
              </span>
            </div>
          </div>

          {/* Requirements checklist */}
          <div className="space-y-2.5">
            <RequirementRow
              icon={Clock}
              label="Tenure"
              current={progression.tenureMonths}
              required={nextLevel.minTenureMonths}
              suffix=" months"
              color="#6366f1"
            />
            <RequirementRow
              icon={ClipboardCheck}
              label="Truck Checks"
              current={progression.truckCheckPct}
              required={nextLevel.minTruckCheckPct}
              suffix="%"
              color="#10b981"
            />
            <RequirementRow
              icon={CalendarCheck}
              label="Attendance"
              current={progression.attendancePct}
              required={nextLevel.minAttendancePct}
              suffix="%"
              color="#3b82f6"
            />
            <RequirementRow
              icon={BookOpen}
              label="Training"
              current={progression.trainingCount}
              required={nextLevel.minTrainingCount}
              suffix=""
              color="#8b5cf6"
            />
            <RequirementRow
              icon={Heart}
              label="Commendations"
              current={progression.commendationCount}
              required={nextLevel.minCommendations}
              suffix=""
              color="#ec4899"
            />
            <RequirementRow
              icon={AlertTriangle}
              label="Warnings"
              current={progression.warningCount}
              required={nextLevel.maxWarnings}
              suffix=""
              color="#f59e0b"
              inverse
            />
          </div>
        </div>
      )}

      {/* Metrics Breakdown */}
      {progression && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Your Metrics
          </p>
          <div className="grid grid-cols-2 gap-3">
            <MetricCard
              icon={Clock}
              label="Tenure"
              value={`${progression.tenureMonths}`}
              unit="months"
              color="#6366f1"
            />
            <MetricCard
              icon={ClipboardCheck}
              label="Truck Checks"
              value={`${progression.truckCheckPct}`}
              unit="%"
              color="#10b981"
            />
            <MetricCard
              icon={CalendarCheck}
              label="Attendance"
              value={`${progression.attendancePct}`}
              unit="%"
              color="#3b82f6"
            />
            <MetricCard
              icon={BookOpen}
              label="Training"
              value={`${progression.trainingCount}`}
              unit="completed"
              color="#8b5cf6"
            />
            <MetricCard
              icon={Heart}
              label="Commendations"
              value={`${progression.commendationCount}`}
              unit=""
              color="#ec4899"
            />
            <MetricCard
              icon={AlertTriangle}
              label="Warnings"
              value={`${progression.warningCount}`}
              unit="active"
              color={progression.warningCount > 0 ? "#ef4444" : "#10b981"}
            />
          </div>
        </div>
      )}

      {/* Level Roadmap */}
      {levels && levels.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Level Roadmap
          </p>
          <div className="space-y-0">
            {levels.map((level, idx) => {
              const isCurrent = currentLevel?.id === level.id;
              const isAchieved = currentLevel
                ? level.levelNumber <= currentLevel.levelNumber
                : false;
              const isNext = nextLevel?.id === level.id;

              return (
                <div key={level.id} className="flex items-stretch gap-3">
                  {/* Timeline line */}
                  <div className="flex flex-col items-center w-8 shrink-0">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? "ring-2 ring-offset-2"
                          : ""
                      }`}
                      style={{
                        backgroundColor: isAchieved ? level.color : "#e2e8f0",
                        "--tw-ring-color": isCurrent ? level.color : undefined,
                      } as React.CSSProperties}
                    >
                      {isAchieved ? (
                        isCurrent ? (
                          <LevelIcon icon={level.icon} color="#ffffff" size={16} />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-white" />
                        )
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </div>
                    {idx < levels.length - 1 && (
                      <div
                        className="w-0.5 flex-1 min-h-[20px]"
                        style={{
                          backgroundColor: isAchieved && levels[idx + 1] && (currentLevel ? levels[idx + 1].levelNumber <= currentLevel.levelNumber : false)
                            ? level.color
                            : "#e2e8f0",
                        }}
                      />
                    )}
                  </div>

                  {/* Level info */}
                  <div className={`pb-4 flex-1 ${isCurrent ? "" : "opacity-60"}`}>
                    <div className="flex items-center gap-2">
                      <span
                        className="text-sm font-bold"
                        style={{ color: isAchieved ? level.color : "#94a3b8" }}
                      >
                        {level.name}
                      </span>
                      {isCurrent && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: level.color }}>
                          Current
                        </span>
                      )}
                      {isNext && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
                          Next
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{level.description}</p>
                    {level.suggestedRate && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        ${level.suggestedRate.toFixed(2)}/hr
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* No progression data */}
      {!progression && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 text-center">
          <Shield className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-sm text-slate-500">
            Your progression hasn't been calculated yet. Ask your manager to run a metrics update.
          </p>
        </div>
      )}
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────

function RequirementRow({ icon: Icon, label, current, required, suffix, color, inverse }: {
  icon: React.ElementType;
  label: string;
  current: number;
  required: number;
  suffix: string;
  color: string;
  inverse?: boolean;
}) {
  const met = inverse ? current <= required : current >= required;
  const pct = inverse
    ? (required > 0 ? Math.max(0, 100 - ((current / required) * 100 - 100)) : 100)
    : (required > 0 ? Math.min((current / required) * 100, 100) : 100);

  return (
    <div className="flex items-center gap-3">
      <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${met ? "bg-green-100" : "bg-slate-100"}`}>
        {met ? (
          <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
        ) : (
          <Icon className="w-3.5 h-3.5" style={{ color }} />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between text-xs mb-0.5">
          <span className="text-slate-500">{label}</span>
          <span className={`font-semibold ${met ? "text-green-600" : "text-slate-700"}`}>
            {current}{suffix} / {inverse ? "≤" : ""}{required}{suffix}
          </span>
        </div>
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(pct, 100)}%`,
              backgroundColor: met ? "#10b981" : color,
            }}
          />
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, unit, color }: {
  icon: React.ElementType;
  label: string;
  value: string;
  unit: string;
  color: string;
}) {
  return (
    <div className="bg-slate-50 rounded-xl p-3 text-center">
      <Icon className="w-5 h-5 mx-auto mb-1" style={{ color }} />
      <p className="text-xl font-bold text-slate-900">{value}</p>
      <p className="text-[10px] text-slate-400 uppercase tracking-wider">{unit || label}</p>
    </div>
  );
}
