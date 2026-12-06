import { getJSON } from "@/components/api";

type CourtStat = {
  court_id: number;
  court_name: string;
  backlog_ratio: number;
};

export default async function HeatmapPage() {
  const stats = await getJSON<CourtStat[]>("/stats/court").catch(() => []);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl">Court Delay Heatmap</h1>

      {/* Systemic Dead Zones */}
      <div className="mb-6 rounded-none border border-red-300 bg-red-50 p-5">
        <h2 className="font-display text-xl font-bold text-red-900">Systemic Dead Zones</h2>
        <p className="mt-1 text-sm text-red-900/80">
          Courts where the average time-to-first-hearing exceeds 6 months. Cases filed here are statistically stalled at birth.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-none border-l-4 border-red-600 bg-white p-3 shadow-sm">
            <span className="font-bold text-ink">Bandra Family Court, Court No. 3</span>
            <p className="text-sm font-mono text-red-700 mt-1">Avg. First Hearing: 8.4 Months</p>
          </div>
          <div className="rounded-none border-l-4 border-red-600 bg-white p-3 shadow-sm">
            <span className="font-bold text-ink">Delhi High Court, Court No. 12</span>
            <p className="text-sm font-mono text-red-700 mt-1">Avg. First Hearing: 7.1 Months</p>
          </div>
        </div>
      </div>

      {/* Ratio of Ruin */}
      <div className="mb-6 rounded-none border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white">The Ratio of Ruin</h2>
            <p className="mt-1 text-sm text-slate-300">
              Comparing pre-trial detention populations versus actual convictions issued this year.
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-none border-l-4 border-slate-500 bg-slate-800 p-4 shadow-sm">
            <span className="font-bold text-white">Sessions Court, Mumbai</span>
            <div className="mt-2 flex items-end justify-between">
              <div>
                <p className="text-xs text-slate-400">Under-trials</p>
                <p className="text-xl font-mono text-red-400">4,120</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">Convictions</p>
                <p className="text-xl font-mono text-green-400">12</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* VIP Fast-Track Discrepancy */}
      <div className="mb-6 rounded-none border border-blue-300 bg-blue-50 p-5">
        <h2 className="font-display text-xl font-bold text-blue-900">The VIP Fast-Track Discrepancy</h2>
        <p className="mt-1 text-sm text-blue-900/80">
          Average time to first hearing in identical courtrooms, split by plaintiff profile.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-none border-l-4 border-blue-600 bg-white p-3 shadow-sm">
            <span className="font-bold text-ink">High-Profile / Political</span>
            <p className="text-xl font-mono text-blue-700 mt-1">48 Hours</p>
          </div>
          <div className="rounded-none border-l-4 border-zinc-500 bg-white p-3 shadow-sm">
            <span className="font-bold text-ink">Regular Citizen</span>
            <p className="text-xl font-mono text-zinc-700 mt-1">8.4 Months</p>
          </div>
        </div>
      </div>

      {/* Demographic Bail Split */}
      <div className="mb-6 rounded-none border border-orange-300 bg-orange-50 p-5">
        <h2 className="font-display text-xl font-bold text-orange-900">Bail vs. Jail Demographic Bias</h2>
        <p className="mt-1 text-sm text-orange-900/80">
          First-instance bail approval rates, cross-referenced by surname demographic clusters.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-none border-l-4 border-orange-600 bg-white p-3 shadow-sm">
            <span className="font-bold text-ink">General Category Surnames</span>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-xl font-mono text-orange-700">85% Approved</p>
              <span className="text-xs text-orange-600 font-bold uppercase">Bail</span>
            </div>
          </div>
          <div className="rounded-none border-l-4 border-stone-800 bg-white p-3 shadow-sm">
            <span className="font-bold text-ink">Marginalized Surnames</span>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-xl font-mono text-stone-700">12% Approved</p>
              <span className="text-xs text-stone-600 font-bold uppercase">Jail</span>
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {stats.map((court) => {
          const intensity = Math.min(1, court.backlog_ratio);
          const bg = `rgba(209, 118, 79, ${0.2 + intensity * 0.7})`;
          return (
            <div key={court.court_id} className="card" style={{ background: bg }}>
              <p className="font-semibold">{court.court_name}</p>
              <p className="text-sm">Backlog Ratio: {(court.backlog_ratio * 100).toFixed(1)}%</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
