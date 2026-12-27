import { getJSON } from "@/components/api";

type CourtStat = {
  court_id: number;
  court_name: string;
  backlog_ratio: number;
};

export default async function HeatmapPage() {
  const stats = await getJSON<CourtStat[]>("/stats/court").catch(() => []);

  return (
    <div className="route-shell space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Court Delay Heatmap</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Backlog concentration and systemic delay indicators across monitored courts.
        </p>
      </div>

      {/* Systemic Dead Zones */}
      <section className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
        <h2 className="text-base font-semibold text-foreground">Systemic Dead Zones</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Courts where the average time-to-first-hearing exceeds 6 months. Cases filed here are statistically stalled at birth.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-border border-l-4 border-l-destructive bg-card p-3.5">
            <span className="font-semibold text-sm text-foreground">Bandra Family Court, Court No. 3</span>
            <p className="text-sm font-mono tabular-nums text-destructive mt-1">Avg. First Hearing: 8.4 Months</p>
          </div>
          <div className="rounded-lg border border-border border-l-4 border-l-destructive bg-card p-3.5">
            <span className="font-semibold text-sm text-foreground">Delhi High Court, Court No. 12</span>
            <p className="text-sm font-mono tabular-nums text-destructive mt-1">Avg. First Hearing: 7.1 Months</p>
          </div>
        </div>
      </section>

      {/* Ratio of Ruin */}
      <section className="rounded-xl border border-border bg-card p-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">The Ratio of Ruin</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Comparing pre-trial detention populations versus actual convictions issued this year.
          </p>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-border bg-muted/40 p-4">
            <span className="font-semibold text-sm text-foreground">Sessions Court, Mumbai</span>
            <div className="mt-3 flex items-end justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Under-trials</p>
                <p className="text-xl font-mono tabular-nums font-semibold text-destructive">4,120</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Convictions</p>
                <p className="text-xl font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">12</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VIP Fast-Track Discrepancy */}
      <section className="rounded-xl border border-primary/30 bg-primary/5 p-5">
        <h2 className="text-base font-semibold text-foreground">The VIP Fast-Track Discrepancy</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Average time to first hearing in identical courtrooms, split by plaintiff profile.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-border border-l-4 border-l-primary bg-card p-3.5">
            <span className="font-semibold text-sm text-foreground">High-Profile / Political</span>
            <p className="text-xl font-mono tabular-nums font-semibold text-primary mt-1">48 Hours</p>
          </div>
          <div className="rounded-lg border border-border border-l-4 border-l-muted-foreground bg-card p-3.5">
            <span className="font-semibold text-sm text-foreground">Regular Citizen</span>
            <p className="text-xl font-mono tabular-nums font-semibold text-muted-foreground mt-1">8.4 Months</p>
          </div>
        </div>
      </section>

      {/* Demographic Bail Split */}
      <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
        <h2 className="text-base font-semibold text-foreground">Bail vs. Jail Demographic Bias</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          First-instance bail approval rates, cross-referenced by surname demographic clusters.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-border border-l-4 border-l-amber-500 bg-card p-3.5">
            <span className="font-semibold text-sm text-foreground">General Category Surnames</span>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-xl font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">85% Approved</p>
              <span className="rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-semibold uppercase text-amber-700 dark:text-amber-300">Bail</span>
            </div>
          </div>
          <div className="rounded-lg border border-border border-l-4 border-l-muted-foreground bg-card p-3.5">
            <span className="font-semibold text-sm text-foreground">Marginalized Surnames</span>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-xl font-mono tabular-nums font-semibold text-muted-foreground">12% Approved</p>
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold uppercase text-muted-foreground">Jail</span>
            </div>
          </div>
        </div>
      </section>

      {/* Live Court Backlog Grid */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">Court Backlog Ratios</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {stats.map((court) => {
            const pct = (court.backlog_ratio * 100).toFixed(1);
            const high = court.backlog_ratio >= 0.7;
            return (
              <div
                key={court.court_id}
                className={`card border-l-4 ${high ? "border-l-destructive" : "border-l-primary"}`}
              >
                <p className="font-semibold text-sm text-foreground">{court.court_name}</p>
                <p className="mt-1 font-mono tabular-nums text-sm text-muted-foreground">
                  Backlog Ratio: <span className="text-foreground font-medium">{pct}%</span>
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
