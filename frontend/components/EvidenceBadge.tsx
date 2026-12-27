type EvidenceBadgeProps = {
  label: "Data anomaly" | "Unusual delay pattern" | "Requires verification" | "Verified";
  confidence?: number;
  explanation?: string;
  provenanceLinks?: string[];
};

const badgeColor: Record<EvidenceBadgeProps["label"], string> = {
  "Data anomaly": "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20",
  "Unusual delay pattern": "bg-orange-500/10 text-orange-700 dark:text-orange-300 border border-orange-500/20",
  "Requires verification": "bg-muted text-foreground border border-border",
  Verified: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20",
};

export function EvidenceBadge({ label, confidence, explanation, provenanceLinks }: EvidenceBadgeProps) {
  const pct = typeof confidence === "number" ? Math.round(Math.max(0, Math.min(1, confidence)) * 100) : null;

  return (
    <div className="space-y-2.5 rounded-xl border border-border bg-card p-3.5 text-card-foreground">
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-md px-2.5 py-0.5 text-xs font-medium ${badgeColor[label]}`}>{label}</span>
        {pct !== null ? (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">Confidence: {pct}%</span>
        ) : null}
      </div>

      {pct !== null ? (
        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden" aria-label="confidence meter">
          <div className="h-1.5 rounded-full bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
      ) : null}

      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground hover:text-primary transition-colors">
          Why this label?
        </summary>
        <p className="mt-2 leading-relaxed">{explanation || "Automated moderation context unavailable."}</p>
        {provenanceLinks?.length ? (
          <ul className="mt-2 list-disc pl-5 space-y-1">
            {provenanceLinks.map((link) => (
              <li key={link}>
                <a className="underline hover:text-foreground break-all" href={link} target="_blank" rel="noreferrer">
                  {link}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </details>
    </div>
  );
}
