"use client";

interface RiskBadgeProps {
  riskLevel: "low" | "moderate" | "high" | "extreme";
  probability: number; // 0-100
}

const riskConfig = {
  low: {
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
    text: "text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
    label: "Low Risk",
  },
  moderate: {
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
    text: "text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
    label: "Moderate Risk",
  },
  high: {
    bg: "bg-orange-500/10",
    border: "border-orange-500/30",
    text: "text-orange-700 dark:text-orange-400",
    dot: "bg-orange-500",
    label: "High Risk",
  },
  extreme: {
    bg: "bg-rose-500/10",
    border: "border-rose-500/30",
    text: "text-rose-700 dark:text-rose-400",
    dot: "bg-rose-500",
    label: "Extreme Risk",
  },
};

export function RiskBadge({ riskLevel, probability }: Readonly<RiskBadgeProps>) {
  const config = riskConfig[riskLevel];

  return (
    <div className={`inline-flex items-center gap-2.5 rounded-full border px-3 py-1.5 ${config.bg} ${config.border}`}>
      <span className={`${config.dot} h-2 w-2 rounded-full`} />
      <div>
        <p className={`text-xs font-semibold ${config.text}`}>{config.label}</p>
        <p className={`font-mono text-[11px] tabular-nums ${config.text} opacity-80`}>
          {probability.toFixed(1)}% probability
        </p>
      </div>
    </div>
  );
}
