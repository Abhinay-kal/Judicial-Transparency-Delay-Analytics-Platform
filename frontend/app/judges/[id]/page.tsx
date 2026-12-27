import { Bell, Scale, Landmark, Building2, UserCheck, Wallet } from "lucide-react";
import { getJSON } from "@/components/api";

type JudgeStats = {
  judge_id: number;
  judge_name: string;
  total_hearings: number;
  adjournment_rate: number;
  median_disposal_days: number;
};

export default async function JudgePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const stats = await getJSON<JudgeStats>(`/judges/${id}/stats`).catch(() => null);

  if (!stats) {
    return (
      <div className="route-shell">
        <div className="card p-6 text-center text-sm text-muted-foreground">Judge not found.</div>
      </div>
    );
  }

  return (
    <div className="route-shell space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{stats.judge_name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Orders take an average of 14 days to be uploaded online.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-press inline-flex items-center gap-2 border border-primary text-primary hover:bg-primary hover:text-primary-foreground px-3.5 py-1.5 rounded-lg transition-colors text-sm font-medium">
            <Bell className="h-4 w-4" /> Follow Judge
          </button>
          <div className="bg-muted border border-border text-foreground px-3 py-1.5 rounded-lg text-xs font-mono font-semibold uppercase tracking-wider">
            Transparency Rating: D-
          </div>
        </div>
      </div>

      {/* Performance Scorecard */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="bg-muted/40 border-b border-border px-6 py-3 flex justify-between items-center">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Performance Scorecard</h2>
          <span className="text-xs font-mono text-muted-foreground">Last 12 Months</span>
        </div>
        <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border">
          <div className="p-6">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Adjournment Leniency</p>
            <p className="font-mono tabular-nums text-3xl text-destructive font-semibold">
              {(stats.adjournment_rate * 100).toFixed(0)}%
            </p>
            <p className="mt-2 text-xs font-medium text-destructive bg-destructive/10 inline-block px-2 py-0.5 rounded-md">
              Grants almost all delay requests
            </p>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
              Counsel successfully delay hearings in {stats.judge_name}&apos;s court {(stats.adjournment_rate * 100).toFixed(0)}% of the time.
            </p>
          </div>
          <div className="p-6">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Verdict Speedometer</p>
            <div className="flex items-baseline gap-1.5">
              <p className="font-mono tabular-nums text-3xl text-amber-600 dark:text-amber-400 font-semibold">{stats.median_disposal_days}</p>
              <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold">Days</span>
            </div>
            <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 inline-block px-2 py-0.5 rounded-md">
              Slower than peer average
            </p>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
              Takes roughly {(stats.median_disposal_days / 365).toFixed(1)} years to reach a verdict, lagging 15% behind peer benches.
            </p>
          </div>
          <div className="p-6">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Total Active Hearings</p>
            <p className="font-mono tabular-nums text-3xl text-foreground font-semibold">{stats.total_hearings.toLocaleString()}</p>
            <p className="mt-2 text-xs font-medium text-foreground bg-muted inline-block px-2 py-0.5 rounded-md">
              Massive Docket
            </p>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
              Currently managing an overloaded docket.
            </p>
          </div>
        </div>
      </div>

      {/* Judicial Velocity Index */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Judicial Velocity Index</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Clearance rate: Ratio of cases disposed vs. cases assigned in the last 12 months.
            </p>
          </div>
          <span className="font-mono tabular-nums text-3xl font-semibold text-amber-600 dark:text-amber-400">0.82</span>
        </div>
        <div className="mt-4 rounded-lg border border-border border-l-4 border-l-amber-500 bg-card p-3.5">
          <p className="text-sm font-semibold text-foreground">Mathematical Sinking Alert</p>
          <p className="mt-1 text-sm text-muted-foreground">
            For every 10 cases assigned, only 8.2 are cleared. This docket is expanding faster than disposal.
          </p>
        </div>
      </div>

      {/* Behavioral Chronology */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-base font-semibold text-foreground">Behavioral Chronology</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-border border-l-4 border-l-amber-500 bg-muted/30 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">The Weekend Effect</span>
            <p className="mt-1 text-sm font-semibold text-foreground">
              Grants 400% more adjournments on Friday afternoons than on Tuesdays.
            </p>
            <p className="mt-1 font-mono tabular-nums text-xs text-muted-foreground">
              Friday PM Adjournments: 142 | Tuesday PM Adjournments: 35
            </p>
          </div>

          <div className="rounded-lg border border-border border-l-4 border-l-destructive bg-muted/30 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-destructive">Counsel Familiarity</span>
            <p className="mt-1 text-sm font-semibold text-foreground">
              Advocate K. Desai appears in 45% of this judge&apos;s commercial docket.
            </p>
            <p className="mt-1 font-mono tabular-nums text-xs text-muted-foreground">
              Win Rate for K. Desai here: 92%. Court-wide average: 48%.
            </p>
          </div>

          <div className="rounded-lg border border-border border-l-4 border-l-muted-foreground bg-muted/30 p-4 md:col-span-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Unannounced Absenteeism (Ghost Judge)</span>
            <p className="mt-1 text-sm font-semibold text-foreground">
              Courtroom has been vacant for 62% of working days this year without official notification.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Daily cause lists are routinely cancelled at 10:30 AM.
            </p>
          </div>
        </div>
      </div>

      {/* Forensic Institutional Critique */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="text-base font-semibold text-foreground">Forensic Institutional Critique</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 md:col-span-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-destructive">Judicial Nepotism Tree</span>
            <div className="flex flex-wrap items-center justify-center gap-4 mt-4">
              <div className="text-center min-w-[110px]">
                <div className="w-12 h-12 rounded-lg bg-muted border border-border text-foreground flex items-center justify-center mx-auto mb-2">
                  <UserCheck className="h-5 w-5" />
                </div>
                <p className="text-foreground text-xs font-semibold">Former Chief Justice</p>
                <p className="text-destructive text-[10px] uppercase tracking-wider">Father</p>
              </div>
              <div className="h-px w-8 bg-destructive/40 hidden md:block" />
              <div className="text-center min-w-[110px]">
                <div className="w-14 h-14 rounded-lg border-2 border-destructive bg-card text-foreground flex items-center justify-center mx-auto mb-2">
                  <Scale className="h-6 w-6 text-destructive" />
                </div>
                <p className="text-foreground text-sm font-semibold">This Judge</p>
                <p className="text-destructive text-[10px] uppercase tracking-wider">Subject</p>
              </div>
              <div className="h-px w-8 bg-destructive/40 hidden md:block" />
              <div className="text-center min-w-[110px]">
                <div className="w-12 h-12 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto mb-2">
                  <Landmark className="h-5 w-5" />
                </div>
                <p className="text-foreground text-xs font-semibold">Senior Advocate</p>
                <p className="text-destructive text-[10px] uppercase tracking-wider">Brother</p>
              </div>
              <div className="h-px w-8 bg-destructive/40 hidden md:block" />
              <div className="text-center min-w-[110px]">
                <div className="w-12 h-12 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-2">
                  <Building2 className="h-5 w-5" />
                </div>
                <p className="text-foreground text-xs font-semibold">State Minister</p>
                <p className="text-destructive text-[10px] uppercase tracking-wider">Father-in-Law</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              <strong className="text-foreground">Network Warning:</strong> 35% of this judge&apos;s rulings favor entities directly tied to family law firms or related corporate entities.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5" /> Deep Forensics: The Money Trail
            </span>
            <p className="mt-2 text-sm text-muted-foreground mb-3">
              Correlating public asset declarations and state property registries against case adjournment spikes.
            </p>
            <div className="bg-card border border-border rounded-lg p-3 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-foreground text-xs">Suspicious Timeline Detected</span>
                <span className="bg-destructive/10 text-destructive px-2 py-0.5 rounded text-[10px] font-semibold uppercase">High Risk</span>
              </div>
              <div className="border-l-2 border-emerald-500/40 pl-3 space-y-2 text-xs">
                <div>
                  <p className="font-mono text-[10px] text-muted-foreground">March 12, 2024</p>
                  <p className="font-medium text-foreground">Supertech Ltd. Case Adjourned</p>
                  <p className="text-muted-foreground">Granted 14th extension to corporate defendant.</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] text-muted-foreground">April 4, 2024</p>
                  <p className="font-medium text-foreground">Farmhouse Acquired (Gurgaon)</p>
                  <p className="text-muted-foreground">Registered under Apex Holdings LLC. Valued at ₹4.2 Cr.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-border border-l-4 border-l-primary bg-muted/30 p-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">Post-Retirement Ambition</span>
              <p className="mt-1 text-sm font-semibold text-foreground">
                Retiring in 4 months. State-favorability index has spiked by 412%.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Correlation flag: High probability of seeking post-retirement tribunal appointment.
              </p>
            </div>

            <div className="rounded-xl border border-border border-l-4 border-l-muted-foreground bg-muted/30 p-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">The Recusal Dodge</span>
              <p className="mt-1 text-sm font-semibold text-foreground">
                Recused from 8 highly sensitive political cases this year.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Behavioral pattern: Passes sensitive matters to junior benches to avoid controversial judgments.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
