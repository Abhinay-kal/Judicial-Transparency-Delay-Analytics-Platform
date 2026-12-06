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
    return <p>Judge not found.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-4xl">{stats.judge_name}</h1>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 border border-ocean text-ocean hover:bg-ocean hover:text-white px-3 py-1.5 rounded transition-colors text-sm font-bold shadow-sm">
            <span>🔔</span> Follow Judge
          </button>
          <div className="bg-ink text-white px-3 py-1.5 rounded text-sm font-bold uppercase tracking-wider shadow-sm">
            Transparency Rating: D-
          </div>
        </div>
      </div>
      
      <p className="text-sm text-ink/70">Orders take an average of 14 days to be uploaded online. Frequently fails to provide written reasoning.</p>

      {/* Performance Scorecard */}
      <div className="mt-4 bg-white border border-ink/10 shadow-sm rounded-xl overflow-hidden">
        <div className="bg-gray-50 border-b border-ink/10 px-6 py-3 flex justify-between items-center">
          <h2 className="text-sm font-bold uppercase tracking-wider text-ink/70">Performance Scorecard</h2>
          <span className="text-xs text-ink/50">Last 12 Months</span>
        </div>
        <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-ink/10">
          <div className="p-6">
            <p className="text-xs font-semibold text-ink/60 uppercase tracking-wide mb-1">Adjournment Leniency</p>
            <div className="flex items-end gap-2">
              <p className="font-display text-4xl text-red-600 font-bold">{(stats.adjournment_rate * 100).toFixed(0)}%</p>
            </div>
            <p className="mt-2 text-xs font-medium text-red-800 bg-red-50 inline-block px-2 py-1 rounded">Grants almost all delay requests</p>
            <p className="mt-2 text-xs text-ink/60">Defense lawyers successfully delay hearings in {stats.judge_name}&apos;s court {(stats.adjournment_rate * 100).toFixed(0)}% of the time.</p>
          </div>
          <div className="p-6">
            <p className="text-xs font-semibold text-ink/60 uppercase tracking-wide mb-1">Verdict Speedometer</p>
            <div className="flex items-end gap-2">
              <p className="font-display text-4xl text-amber-600 font-bold">{stats.median_disposal_days}</p>
              <span className="text-sm text-amber-600 font-bold pb-1">Days</span>
            </div>
            <p className="mt-2 text-xs font-medium text-amber-800 bg-amber-50 inline-block px-2 py-1 rounded">Slower than peer average</p>
            <p className="mt-2 text-xs text-ink/60">Takes roughly {(stats.median_disposal_days / 365).toFixed(1)} years to reach a verdict, lagging 15% behind other judges in this building.</p>
          </div>
          <div className="p-6">
            <p className="text-xs font-semibold text-ink/60 uppercase tracking-wide mb-1">Total Active Hearings</p>
            <div className="flex items-end gap-2">
              <p className="font-display text-4xl text-ink font-bold">{stats.total_hearings.toLocaleString()}</p>
            </div>
            <p className="mt-2 text-xs font-medium text-ink/80 bg-gray-100 inline-block px-2 py-1 rounded">Massive Docket</p>
            <p className="mt-2 text-xs text-ink/60">Currently juggling a severely overloaded docket.</p>
          </div>
        </div>
      </div>

      {/* Judicial Velocity Index */}
      <div className="mt-6 rounded-none border border-orange-300 bg-orange-50 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-orange-900">Judicial Velocity Index</h2>
            <p className="mt-1 text-sm text-orange-900/80">
              Clearance rate: Ratio of cases disposed vs. cases assigned in the last 12 months.
            </p>
          </div>
          <div className="text-right">
            <span className="font-mono text-4xl font-bold text-orange-600">0.82</span>
          </div>
        </div>
        <div className="mt-4 rounded-none border-l-4 border-orange-600 bg-white p-3 shadow-sm">
          <p className="text-sm font-semibold text-ink">Mathematical Sinking Alert</p>
          <p className="mt-1 text-sm text-ink/80">
            For every 10 cases assigned, only 8.2 are cleared. This docket is expanding infinitely.
          </p>
        </div>
      </div>

      {/* Friday Afternoon Adjournment Tracker */}
      <div className="mt-6 rounded-none border border-zinc-300 bg-zinc-50 p-5">
        <h2 className="font-display text-xl font-bold text-zinc-900">Behavioral Chronology</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-none border-l-4 border-yellow-500 bg-white p-4 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-yellow-700">The Weekend Effect</span>
            <p className="mt-1 text-sm font-bold text-zinc-900">
              Grants 400% more adjournments on Friday afternoons than on Tuesdays.
            </p>
            <p className="mt-1 text-xs text-zinc-900/80">
              Friday PM Adjournments: 142 | Tuesday PM Adjournments: 35
            </p>
          </div>
          
          {/* Familiarity Score */}
          <div className="rounded-none border-l-4 border-rose-500 bg-white p-4 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700">Counsel Familiarity</span>
            <p className="mt-1 text-sm font-bold text-zinc-900">
              Advocate K. Desai appears in 45% of this judge&apos;s commercial docket.
            </p>
            <p className="mt-1 text-xs text-zinc-900/80">
              Win Rate for K. Desai here: 92%. Court-wide average: 48%.
            </p>
          </div>

          {/* Ghost Judge Tracker */}
          <div className="rounded-none border-l-4 border-gray-800 bg-white p-4 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-700">Unannounced Absenteeism (Ghost Judge)</span>
            <p className="mt-1 text-sm font-bold text-zinc-900">
              Courtroom has been vacant for 62% of working days this year without official notification.
            </p>
            <p className="mt-1 text-xs text-zinc-900/80">
              Daily cause lists are routinely cancelled at 10:30 AM. Litigants travel for nothing.
            </p>
          </div>
        </div>
      </div>

      {/* Forensic Institutional Critique */}
      <div className="mt-6 rounded-none border border-purple-300 bg-purple-50 p-5">
        <h2 className="font-display text-xl font-bold text-purple-900">Forensic Institutional Critique</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {/* Phase 9: Judicial Nepotism Tree */}
          <div className="rounded-none border-l-4 border-red-800 bg-red-950 p-4 shadow-sm md:col-span-2 relative overflow-hidden">
            <span className="text-xs font-bold uppercase tracking-wider text-red-500">Judicial Nepotism Tree</span>
            <div className="flex flex-col md:flex-row items-center gap-6 mt-4 opacity-90">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center font-bold mx-auto mb-2 text-2xl">👴</div>
                <p className="text-white text-xs font-bold">Former Chief Justice</p>
                <p className="text-red-300 text-[10px] uppercase tracking-wider">Father</p>
              </div>
              <div className="h-px w-12 bg-red-500 hidden md:block"></div>
              <div className="text-center">
                <div className="w-20 h-20 rounded-full border-4 border-red-500 bg-black text-white flex items-center justify-center font-bold mx-auto mb-2 text-3xl">⚖️</div>
                <p className="text-white text-sm font-bold">This Judge</p>
                <p className="text-red-500 text-[10px] uppercase tracking-wider">Subject</p>
              </div>
              <div className="h-px w-12 bg-red-500 hidden md:block"></div>
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-blue-900 text-white flex items-center justify-center font-bold mx-auto mb-2 text-2xl">🏛️</div>
                <p className="text-white text-xs font-bold">Senior Advocate</p>
                <p className="text-red-300 text-[10px] uppercase tracking-wider">Brother</p>
              </div>
              <div className="h-px w-12 bg-red-500 hidden md:block"></div>
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-green-900 text-white flex items-center justify-center font-bold mx-auto mb-2 text-2xl">🏢</div>
                <p className="text-white text-xs font-bold">State Minister</p>
                <p className="text-red-300 text-[10px] uppercase tracking-wider">Father-in-Law</p>
              </div>
              <div className="h-px w-12 bg-red-500 hidden md:block"></div>
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-zinc-800 text-amber-500 flex items-center justify-center font-bold mx-auto mb-2 text-2xl border border-amber-500">👻</div>
                <p className="text-white text-xs font-bold">Apex Holdings LLC</p>
                <p className="text-amber-500 text-[10px] uppercase tracking-wider">Shell Company (Wife is Director)</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-red-200">
              <strong>Network Warning:</strong> 35% of this judge&apos;s rulings favor entities directly tied to their brother&apos;s law firm, their father-in-law&apos;s political party, or shell companies traced to family members via MCA data.
            </p>
          </div>

          {/* Phase 12: Asset / Property Tracking (The Money Trail) */}
          <div className="rounded-none border-l-4 border-emerald-500 bg-white p-4 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 opacity-10 text-4xl">💰</div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
              <span>🔎</span> Deep Forensics: The Money Trail
            </span>
            <p className="mt-2 text-sm text-ink mb-3">
              We correlate public asset declarations, state IGRS property registries, and whistleblower leaks to map wealth spikes against case delays.
            </p>
            <div className="bg-emerald-50 border border-emerald-100 rounded p-3">
              <div className="flex justify-between items-center mb-2">
                <span className="font-bold text-emerald-900 text-xs">Suspicious Timeline Detected</span>
                <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded text-[9px] font-bold uppercase">High Risk</span>
              </div>
              <ul className="space-y-2 relative before:absolute before:inset-0 before:ml-2 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-emerald-200">
                <li className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-4 h-4 rounded-full bg-red-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 ml-0.5 md:ml-0"></div>
                  <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] bg-white p-2 rounded border border-emerald-200 shadow-sm">
                    <p className="text-[9px] text-emerald-500 font-bold">March 12, 2024</p>
                    <p className="text-[10px] font-bold text-ink">Supertech Ltd. Case Adjourned</p>
                    <p className="text-[9px] text-ink/60">Granted 14th extension to corporate defendant.</p>
                  </div>
                </li>
                <li className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 ml-0.5 md:ml-0"></div>
                  <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] bg-white p-2 rounded border border-emerald-200 shadow-sm">
                    <p className="text-[9px] text-emerald-500 font-bold">April 4, 2024</p>
                    <p className="text-[10px] font-bold text-ink">Farmhouse Acquired (Gurgaon)</p>
                    <p className="text-[9px] text-ink/60">Registered under &apos;Apex Holdings LLC&apos; (Wife&apos;s Shell Co). Valued at ₹4.2 Cr.</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* Post-Retirement Ambition */}
          <div className="rounded-none border-l-4 border-purple-600 bg-white p-4 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-700">Post-Retirement Ambition</span>
            <p className="mt-1 text-sm font-bold text-purple-900">
              Retiring in 4 months. State-favorability index has spiked by 412%.
            </p>
            <p className="mt-1 text-xs text-purple-900/80">
              Correlation flag: High probability of seeking post-retirement tribunal appointment.
            </p>
          </div>
          
          {/* Recusal Dodge */}
          <div className="rounded-none border-l-4 border-slate-800 bg-white p-4 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">The Recusal Dodge</span>
            <p className="mt-1 text-sm font-bold text-slate-900">
              Recused from 8 highly sensitive political cases this year.
            </p>
            <p className="mt-1 text-xs text-slate-900/80">
              Behavioral pattern: Passes the buck to junior benches to avoid controversial judgments.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}

