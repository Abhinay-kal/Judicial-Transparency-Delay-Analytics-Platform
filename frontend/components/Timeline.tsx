type Hearing = {
  id: number;
  date: string;
  outcome_text?: string;
  source: string;
};

export function Timeline({ hearings }: { hearings: Hearing[] }) {
  return (
    <ol className="space-y-3">
      {hearings.map((h) => (
        <li key={h.id} className="card border-l-4 border-l-primary">
          <p className="font-mono text-sm font-semibold text-foreground tabular-nums">{h.date}</p>
          <p className="mt-1 text-sm text-muted-foreground">{h.outcome_text ?? "No outcome text"}</p>
          <a href={h.source} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-primary hover:underline">
            Source
          </a>
        </li>
      ))}
    </ol>
  );
}
