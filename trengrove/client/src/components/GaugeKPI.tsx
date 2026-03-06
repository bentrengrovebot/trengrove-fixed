/*
 * GaugeKPI — Clean circular gauge with EveryDollar-inspired styling
 * Rounded stroke caps, softer colors, generous spacing
 */
interface GaugeKPIProps {
  label: string;
  value: number;
  max: number;
  format: (v: number) => string;
  color?: string;
  size?: number;
  sub?: string;
}

export default function GaugeKPI({ label, value, max, format, color = '#3b82f6', size = 100, sub }: GaugeKPIProps) {
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = max > 0 ? Math.min((value / max) * 100, 100) : 0;
  const offset = circumference - (percentage / 100) * circumference;
  const displayValue = format(value);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {/* Background ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
          />
          {/* Value ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="gauge-ring"
            strokeLinecap="round"
          />
        </svg>
        {/* Center value */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="data-value text-base font-bold leading-none" style={{ color }}>
            {displayValue}
          </span>
        </div>
      </div>
      <div className="text-center">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
        {sub && <div className="text-[10px] text-muted-foreground/70">{sub}</div>}
      </div>
    </div>
  );
}
