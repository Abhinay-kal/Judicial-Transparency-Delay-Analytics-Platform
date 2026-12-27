type Props = {
  label: string;
  value: string | number;
  delta?: string;
};

export function StatCard({ label, value, delta }: Props) {
  return (
    <article className="card">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-foreground">{value}</p>
      {delta ? <p className="mt-1.5 text-xs text-muted-foreground">{delta}</p> : null}
    </article>
  );
}
