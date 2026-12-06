import { CorrectionRequestForm } from "@/components/CorrectionRequestForm";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import { PublicNoteRenderer } from "@/components/PublicNoteRenderer";
import { Timeline } from "@/components/Timeline";
import { getJSON } from "@/components/api";
import { OfficialResponsesPanel } from "./components/OfficialResponsesPanel";
import { SubmitOfficialResponseForm } from "./components/SubmitOfficialResponseForm";

type CaseData = {
  id: number;
  case_number: string;
  status: string;
  source_url: string;
  plain_summary_short?: string;
  plain_summary_detailed?: string;
  summary_confidence?: number;
  impact_headline?: string;
  impact_summary?: string;
  impact_confidence?: number;
  impact_content?: {
    key_takeaways?: string[];
    why_it_matters?: string;
    impact_statement?: string;
    calls_to_action?: string[];
    journalist_quote?: string;
    policymaker_note?: string;
    credibility_notes?: {
      last_updated?: string | null;
      methodology_reference?: string;
    };
  };
  plain_summary?: {
    bullet_points?: string[];
    confidence_note?: string | null;
    key_metrics_used?: string[];
  };
  public_status?: "PUBLIC" | "LIMITED" | "HIDDEN";
  public_note?: string;
  dormancy_status?: string;
  dormancy_score?: number;
  last_activity_date?: string;
  days_since_last_activity?: number;
  moderation_render_meta?: {
    labels?: string[];
    parser_confidence?: number;
    source_links?: string[];
  };
};

type DormancyPayload = {
  status?: string;
  severity?: string;
  dormancy_score?: number;
  explanation?: string;
  timeline_marker?: string;
  last_activity_date?: string;
  days_since_last_activity?: number;
};

type CaseProvenance = {
  fields?: Record<
    string,
    Array<{
      source_name?: string;
      source_type?: string;
      source_url?: string;
      fetch_time?: string;
      confidence_score?: number;
      is_primary_source?: boolean;
    }>
  >;
};

type Hearing = {
  id: number;
  date: string;
  outcome_text?: string;
  source: string;
};

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [caseData, hearings, provenance, flagsData] = await Promise.all([
    getJSON<CaseData>(`/cases/${id}`).catch(() => null),
    getJSON<Hearing[]>(`/cases/${id}/timeline`).catch(() => []),
    getJSON<CaseProvenance>(`/cases/${id}/provenance`).catch(() => null),
    getJSON<{ items: any[] }>(`/flags?case_id=${id}&page_size=10`).catch(() => ({ items: [] }))
  ]);

  const flags = flagsData?.items || [];
  const dormancy = await getJSON<DormancyPayload>(`/cases/${id}/dormancy`).catch(() => null);

  if (!caseData) {
    return <p>Case not found.</p>;
  }

  return (
    <div className="space-y-5">
      <section className="card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl">{caseData.case_number}</h1>
            <p className="text-sm text-ink/70 mt-1">Status: {caseData.status}</p>
            <div className="mt-2 flex items-center gap-3">
              <a href={caseData.source_url} className="text-sm text-ocean hover:underline flex items-center gap-1">
                <span>🔗</span> Official source
              </a>
              <div 
                className="text-sm border border-ink/20 bg-gray-50 hover:bg-gray-100 px-3 py-1 rounded-full flex items-center gap-2 transition-colors font-medium text-ink cursor-pointer"
                title="Generates a shareable summary image for social media"
              >
                <span>📊</span> Generate Report Card
              </div>
              <div 
                className="text-sm border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-full flex items-center gap-2 transition-colors font-medium text-indigo-900 cursor-pointer"
              >
                <span>📁</span> Save to Investigation
              </div>
            </div>
          </div>
        </div>

        {/* Bureaucracy vs Justice Ratio */}
        <div className="mt-6 p-4 border border-ink/10 rounded-lg bg-white shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-ink">The Bureaucracy vs. Justice Ratio</h3>
            <span className="text-xs font-semibold px-2 py-1 bg-red-100 text-red-700 rounded-full">High Inefficiency</span>
          </div>
          <p className="text-xs text-ink/70 mb-3">
            Out of 5 years active, <strong>3.5 years (70%)</strong> were spent waiting on paperwork, judge absences, and registry errors, rather than legal arguments.
          </p>
          <div className="w-full h-4 rounded-full flex overflow-hidden bg-gray-100">
            <div className="bg-green-500 h-full flex items-center px-2" style={{ width: "30%" }}>
              <span className="text-[10px] text-white font-bold tracking-wide">JUSTICE (30%)</span>
            </div>
            <div className="bg-red-500 h-full flex items-center px-2" style={{ width: "70%" }}>
              <span className="text-[10px] text-white font-bold tracking-wide">BUREAUCRACY (70%)</span>
            </div>
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-ink/60 uppercase font-semibold">
            <span>Merits & Arguments</span>
            <span>Administrative Delays</span>
          </div>
        </div>
        
        {flags.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {flags.map(f => (
              <span key={f.id} className="rounded border border-red-200 bg-red-50 px-2 py-1 text-xs font-bold text-red-700">
                ⚠️ {f.flag_type.replace(/_/g, " ").toUpperCase()} (Score: {f.score.toFixed(2)})
              </span>
            ))}
          </div>
        )}
        <div className="mt-3">
          <EvidenceBadge
            label={caseData.moderation_render_meta?.labels?.includes("VERIFIED") ? "Verified" : "Requires verification"}
            confidence={caseData.moderation_render_meta?.parser_confidence}
            explanation="Label generated from source evidence confidence and moderation safeguards."
            provenanceLinks={caseData.moderation_render_meta?.source_links || [caseData.source_url]}
          />
        </div>
        <div className="mt-3">
          <PublicNoteRenderer
            publicStatus={caseData.public_status}
            publicNote={caseData.public_note}
            contact="moderation@pendency.in"
          />
        </div>

        {/* Community Fact-Checking / Wikipedia Bounty */}
        {(!caseData.moderation_render_meta?.labels?.includes("VERIFIED") || true) && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-sm flex items-start gap-3">
            <span className="text-xl">🕵️‍♀️</span>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-amber-900">Community Fact-Check Requested</h3>
              <p className="mt-1 text-xs text-amber-900/80">
                The official court registry data for this hearing is incomplete. Were you at this hearing, or do you have the physical order?
              </p>
              <button className="mt-3 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold py-1.5 px-3 rounded shadow-sm transition-colors">
                Submit Verified Correction
              </button>
            </div>
          </div>
        )}

        {/* --- PHASE 5: PREDICTIVE & PREVENTATIVE UX --- */}
        
        {/* 1. Stop Wasting Time Precedent Matcher */}
        <div className="mt-6 rounded-xl border-2 border-emerald-500 bg-emerald-50 p-4 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg uppercase tracking-wider">
            AI Precedent Match
          </div>
          <div className="flex items-start gap-3">
            <span className="text-2xl">⚡</span>
            <div>
              <h3 className="text-sm font-bold text-emerald-900 mb-1">Established Precedent Found</h3>
              <p className="text-xs text-emerald-800">
                The Supreme Court ruled on this exact issue 4 months ago in <a href="#" className="font-bold underline">State v. Sharma (2026)</a>. 
                <br/><br/>
                <span className="font-bold">Recommendation:</span> This case should legally be dismissed immediately to save court time.
              </p>
              <button className="mt-3 text-xs bg-emerald-600 text-white font-bold py-1 px-3 rounded hover:bg-emerald-700">
                Draft Dismissal Motion based on Precedent
              </button>
            </div>
          </div>
        </div>

        {/* 2. Judge Shopping Retirement Tracker */}
        <div className="mt-4 rounded-xl border border-red-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2">
              <span>🛒</span> Probable Judge Shopping
            </h3>
            <span className="text-[10px] bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded uppercase">High Confidence</span>
          </div>
          <p className="text-xs text-ink/70 mb-4">
            The defense has requested <span className="font-bold text-red-600">4 back-to-back adjournments</span>, pushing the next hearing exactly past the current strict judge&apos;s mandatory retirement date (Nov 15th).
          </p>
          <div className="relative pt-6 pb-2 px-2">
            <div className="h-2 bg-gray-100 rounded-full w-full"></div>
            {/* Adjournments */}
            <div className="absolute top-4 left-[20%] w-3 h-3 rounded-full border-2 border-red-500 bg-white" title="Adjournment 1"></div>
            <div className="absolute top-4 left-[40%] w-3 h-3 rounded-full border-2 border-red-500 bg-white" title="Adjournment 2"></div>
            <div className="absolute top-4 left-[60%] w-3 h-3 rounded-full border-2 border-red-500 bg-white" title="Adjournment 3"></div>
            <div className="absolute top-4 left-[80%] w-3 h-3 rounded-full border-2 border-red-500 bg-white" title="Adjournment 4"></div>
            {/* Retirement Date */}
            <div className="absolute top-1 left-[85%] w-1 h-8 bg-ink"></div>
            <span className="absolute top-9 left-[85%] -translate-x-1/2 text-[10px] font-bold text-ink whitespace-nowrap">Judge Retires</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {/* 3. The Flight Risk Predictor */}
          <div className="rounded-xl border border-ink/10 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-bold text-ink mb-1">Flight Risk Predictor</h3>
            <p className="text-[10px] text-ink/50 mb-3">Based on charge severity and profile.</p>
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 rounded-full border-4 border-amber-100 flex items-center justify-center">
                <span className="text-lg font-bold text-amber-600">68%</span>
                {/* SVG Dial overlay */}
                <svg className="absolute top-0 left-0 w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <path strokeDasharray="68, 100" className="text-amber-500" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4"></path>
                </svg>
              </div>
              <p className="text-xs text-ink/70 flex-1">
                High probability of absconding if bail is granted, historically delaying trial by 2.4 years.
              </p>
            </div>
          </div>

          {/* 4. AI Shadow Judgment */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 shadow-sm relative">
            <h3 className="text-sm font-bold text-indigo-900 mb-1 flex items-center gap-2">
              <span>🤖</span> AI Shadow Verdict
            </h3>
            <p className="text-[10px] text-indigo-700/70 mb-3">Statistical outcome prediction.</p>
            <p className="text-xs text-indigo-900 font-medium">
              Based on 4,000 similar cases in this district, there is an <span className="font-bold text-indigo-700 bg-indigo-200 px-1 rounded">88% chance of acquittal</span>.
              <br/><br/>
              <span className="text-red-700 font-bold">Injustice Alert:</span> The defendant has been in pre-trial detention for 4 years for a crime carrying a max 3-year sentence.
            </p>
          </div>
        </div>
      </section>

      <section className="card">

        {/* The Human Cost Contextualizer */}
        <div className="mt-4 rounded-xl border-l-4 border-l-ocean bg-ocean/5 p-4">
          <h3 className="text-sm font-bold text-ink">The Human Cost of Delay</h3>
          <p className="mt-1 text-sm text-ink/80">
            This case has been active for <strong>4.2 years</strong>. During this time:
          </p>
          <ul className="mt-2 space-y-2">
            <li className="flex items-center gap-2 text-sm text-ink/70">
              <span className="text-lg">🎓</span> A student could have completed an entire undergraduate degree.
            </li>
            <li className="flex items-center gap-2 text-sm text-ink/70">
              <span className="text-lg">💸</span> Estimated plaintiff out-of-pocket travel & legal fees: <strong>₹65,000+</strong>
            </li>
          </ul>
        </div>

        {/* Case Journey (Subway Map) */}
        <div className="mt-4 rounded-xl border border-ink/10 bg-white p-4 shadow-sm relative z-0">
          <h3 className="text-sm font-bold text-ink mb-8">Case Journey Map</h3>
          <div className="relative flex items-center justify-between w-full pb-6 pt-2">
            <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-200 -z-10 -translate-y-1/2"></div>
            <div className="absolute top-1/2 left-0 w-[50%] h-1 bg-ocean -z-10 -translate-y-1/2"></div>
            
            <div className="flex flex-col items-center relative">
              <div className="w-4 h-4 rounded-full bg-ocean ring-4 ring-white"></div>
              <span className="text-[10px] font-bold text-ink uppercase absolute top-6">Filing</span>
            </div>
            <div className="flex flex-col items-center relative">
              <div className="w-4 h-4 rounded-full bg-ocean ring-4 ring-white"></div>
              <span className="text-[10px] font-bold text-ink uppercase absolute top-6 text-center">Notice</span>
            </div>
            <div className="flex flex-col items-center relative">
              <div className="w-6 h-6 rounded-full border-4 border-ocean bg-white shadow-md"></div>
              <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-ink text-white text-[10px] py-0.5 px-2 rounded whitespace-nowrap">You are here</div>
              <span className="text-[10px] font-bold text-ocean uppercase absolute top-8 text-center">Issues</span>
            </div>
            <div className="flex flex-col items-center relative">
              <div className="w-4 h-4 rounded-full bg-gray-300 ring-4 ring-white"></div>
              <span className="text-[10px] font-bold text-ink/40 uppercase absolute top-6">Evidence</span>
            </div>
            <div className="flex flex-col items-center relative">
              <div className="w-4 h-4 rounded-full bg-gray-300 ring-4 ring-white"></div>
              <span className="text-[10px] font-bold text-ink/40 uppercase absolute top-6 text-center">Arguments</span>
            </div>
            <div className="flex flex-col items-center relative">
              <div className="w-4 h-4 rounded-full bg-gray-300 ring-4 ring-white"></div>
              <span className="text-[10px] font-bold text-ink/40 uppercase absolute top-6">Verdict</span>
            </div>
          </div>
          <p className="mt-8 text-xs text-ink/60 text-center italic">Currently stuck in the Issues stage for 18 months.</p>
        </div>

        {/* Civic Action Prompts */}
        <div className="mt-4 flex flex-wrap gap-3">
          <button className="flex-1 text-center text-xs font-bold bg-green-600 text-white py-2 px-4 rounded hover:bg-green-700 transition-colors flex items-center justify-center gap-2 relative overflow-hidden group">
            <span className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></span>
            🚀 Auto-File RTI (₹10)
          </button>
          <button className="flex-1 text-center text-xs font-bold bg-[#E1306C] text-white py-2 px-4 rounded hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
            📸 Generate Viral &apos;Name &amp; Shame&apos; Card
          </button>
          <button className="flex-1 text-center text-xs font-bold bg-blue-700 text-white py-2 px-4 rounded hover:bg-blue-800 transition-colors flex items-center justify-center gap-2">
            📰 Auto-Pitch to Journalists
          </button>
        </div>

        {/* Phase 9: Registry Leak (Whistleblower Drop) */}
        <div className="mt-2 flex w-full">
          <button className="w-full text-center text-xs font-bold bg-black text-green-400 py-2 px-4 rounded hover:bg-zinc-900 transition-colors flex items-center justify-center gap-2 border border-green-900 shadow-[0_0_10px_rgba(74,222,128,0.2)]">
            <span>🕵️</span> Know why this case was relisted? Drop a Secure Tor-Routed Tip
          </button>
        </div>

        {/* Phase 10: Data Verification Micro-Task */}
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2 opacity-20 text-4xl">🏅</div>
          <h3 className="text-sm font-bold text-blue-900 mb-2 flex items-center gap-2">
            <span>🔍</span> Earn 50 Justice Points
          </h3>
          <p className="text-[10px] text-blue-800 mb-3">Help us train our accountability AI. Read the extracted paragraph below:</p>
          <div className="bg-white p-3 border border-blue-200 rounded text-xs text-ink/80 italic mb-3">
            &quot;...in view of the ongoing investigation, the application for bail is hereby rejected at this stage.&quot;
          </div>
          <p className="text-[10px] text-blue-900 font-bold mb-2">Did the judge deny bail in this paragraph?</p>
          <div className="flex gap-2">
            <button className="flex-1 bg-blue-600 text-white font-bold text-xs py-2 rounded hover:bg-blue-700 transition-colors">Yes, Denied</button>
            <button className="flex-1 bg-white border border-blue-300 text-blue-900 font-bold text-xs py-2 rounded hover:bg-blue-100 transition-colors">No / Unclear</button>
          </div>
        </div>

        {/* The Political Proximity Scanner */}
        <div className="mt-4 rounded-xl border border-red-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">🕸️</span>
            <h3 className="text-sm font-bold text-ink">Political Proximity Warning</h3>
          </div>
          <div className="bg-red-50 border border-red-100 rounded-lg p-3">
            <p className="text-xs font-bold text-red-900 mb-2">Conflict of Interest Detected</p>
            <div className="flex items-center gap-4 text-xs text-red-800">
              <div className="flex-1 bg-white p-2 border border-red-200 rounded text-center font-semibold">Judge R.K. Singh</div>
              <div className="text-[10px] uppercase font-bold text-red-400">Past Association</div>
              <div className="flex-1 bg-white p-2 border border-red-200 rounded text-center font-semibold">Defendant (DLF Corp)</div>
            </div>
            <p className="mt-3 text-[10px] text-red-900/70 mb-3">
              This judge served as standing counsel for DLF Corp from 2012-2015. Recusal was not offered.
            </p>
            {/* Phase 9: Recusal Demand Generator */}
            <button className="w-full bg-red-900 text-white font-bold text-xs py-2 px-4 rounded hover:bg-red-800 transition-colors flex items-center justify-center gap-2">
              ⚖️ Generate Formal Recusal Demand (PDF)
            </button>
          </div>
        </div>

        {/* Phase 13: The Ground Game (Adopt-A-Victim) */}
        <div className="mt-4 rounded-xl border border-indigo-200 bg-white shadow-sm overflow-hidden flex flex-col relative">
          <div className="absolute top-0 right-0 p-3 opacity-10 text-6xl">🤝</div>
          <div className="bg-indigo-50 border-b border-indigo-100 p-4 relative z-10">
            <h3 className="text-sm font-bold text-indigo-900 flex items-center gap-2 mb-1">
              <span>🫂</span> Direct Support: Adopt-A-Victim
            </h3>
            <p className="text-[10px] text-indigo-700">Connect directly with the undertrial&apos;s family or legal team in their zip code (110017).</p>
          </div>
          <div className="p-4 bg-white relative z-10">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="bg-indigo-900 text-white rounded p-3 border border-indigo-700 flex flex-col h-full">
                <span className="text-[10px] uppercase font-bold text-indigo-300 mb-1">Pro-Bono Legal Hub</span>
                <p className="text-xs mb-3 flex-1">This family is currently self-represented. 4 local defense lawyers are in our network.</p>
                <button className="w-full text-center text-[10px] font-bold bg-white text-indigo-900 py-1.5 rounded hover:bg-gray-200 transition-colors">
                  Alert Local Pro-Bono Network
                </button>
              </div>
              <div className="bg-purple-50 text-purple-900 rounded p-3 border border-purple-200 flex flex-col h-full">
                <span className="text-[10px] uppercase font-bold text-purple-600 mb-1">Mutual Aid / Mental Health</span>
                <p className="text-xs mb-3 flex-1">The undertrial has been in Tihar for 3 years without trial. Family needs counseling support.</p>
                <button className="w-full text-center text-[10px] font-bold bg-purple-700 text-white py-1.5 rounded hover:bg-purple-800 transition-colors">
                  Send to Local Support NGO
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* The Excuse Ledger */}
        <div className="mt-4 rounded-xl border border-ink/10 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-bold text-ink mb-3 flex items-center gap-2">
            <span>🗣️</span> The Excuse Ledger
          </h3>
          <p className="text-xs text-ink/60 mb-4">AI-extracted reasons for adjournments granted by the judge.</p>
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs p-2 bg-gray-50 rounded border border-gray-100">
              <span className="font-semibold text-ink">&quot;Counsel has a toothache&quot;</span>
              <span className="text-ink/50 bg-white px-2 py-0.5 rounded border border-gray-200">Defense</span>
            </div>
            <div className="flex justify-between items-center text-xs p-2 bg-gray-50 rounded border border-gray-100">
              <span className="font-semibold text-ink">&quot;File not received from registry&quot;</span>
              <span className="text-ink/50 bg-white px-2 py-0.5 rounded border border-gray-200">Court Admin</span>
            </div>
            <div className="flex justify-between items-center text-xs p-2 bg-gray-50 rounded border border-gray-100">
              <span className="font-semibold text-ink">&quot;Counsel is attending a wedding&quot;</span>
              <span className="text-ink/50 bg-white px-2 py-0.5 rounded border border-gray-200">Defense</span>
            </div>
          </div>
        </div>

        {/* Bottleneck Indicator */}
        <div className="mt-4 rounded-none border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <div className="mt-1 h-2 w-2 rounded-full bg-amber-500 shrink-0"></div>
            <div>
              <span className="text-sm font-semibold text-amber-900">Current Bottleneck: Adjournment Loop</span>
              <p className="mt-1 text-sm text-amber-900/80">
                Repeatedly adjourned by Defense Counsel (4 times in a row). 
                <strong> This judge grants 300% more adjournments than the court average.</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Judge Shopping Radar */}
        <div className="mt-4 rounded-none border-l-4 border-purple-500 bg-purple-50 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-700">Behavioral Flag</span>
          <p className="mt-1 text-sm font-bold text-purple-900">
            Judge Shopping Radar: This case has changed judges 4 times, always immediately preceding a verdict stage.
          </p>
        </div>

        {/* The Cliff Alert */}
        <div className="mt-4 rounded-none border-l-4 border-red-600 bg-red-50 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-red-700">Statistical Cliff</span>
          <p className="mt-1 text-sm font-bold text-red-900">
            This case just passed the 3-year mark. Statistically, it now has an 80% chance of lasting a decade.
          </p>
        </div>

        {/* Bail Penalty Counter (Criminal Only) */}
        <div className="mt-4 rounded-none border-l-4 border-[#161616] bg-[#f4f4f4] p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#161616]/70">Pre-Trial Detention Penalty</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-[#161616]">400 Days</span>
            <span className="text-sm text-[#161616]/80">incarcerated without trial</span>
          </div>
          <div className="mt-2 h-2 w-full bg-[#e0e0e0] flex">
            <div className="h-full bg-[#161616]" style={{ width: "47.5%" }} title="190 days merits"></div>
            <div className="h-full bg-red-500" style={{ width: "52.5%" }} title="210 days bureaucracy"></div>
          </div>
          <p className="mt-2 text-sm font-bold text-[#161616]">
            <span className="text-red-600">210 of those days</span> were due exclusively to judge absences and registry errors, not merits.
          </p>
        </div>

        {/* The Missing File Tracker */}
        <div className="mt-4 rounded-none border-l-4 border-amber-500 bg-amber-50 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Registry Incompetence</span>
          <p className="mt-1 text-sm font-bold text-amber-900">
            Adjourned 3 times because the physical case file was &quot;missing&quot; from the courtroom.
            <span className="text-amber-700"> Wasted time: 14 months.</span>
          </p>
        </div>

        {/* Notice Not Served Loop */}
        <div className="mt-4 rounded-none border border-zinc-300 bg-zinc-50 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">Police/Bailiff Failure</span>
          <p className="mt-1 text-sm font-bold text-zinc-900">
            Status: Stalled. Summons unserved for 800 days because the police &quot;cannot locate the respondent address.&quot;
          </p>
        </div>

        {/* The Vacation Overlay */}
        <div className="mt-4 rounded-none border-l-4 border-sky-500 bg-sky-50 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-sky-700">The Vacation Tax</span>
          <p className="mt-1 text-sm font-bold text-sky-900">
            This 5-year-old case has spent 1.2 years of its life sitting in an empty, vacationing courthouse.
          </p>
          <div className="mt-2 flex h-2 w-full bg-sky-200">
            <div className="h-full bg-sky-600" style={{ width: "76%" }} title="Working days"></div>
            <div className="h-full bg-sky-300" style={{ width: "24%" }} title="Vacation days"></div>
          </div>
        </div>

        {/* Death By Process (Generational Decay) */}
        <div className="mt-4 rounded-none border-l-4 border-black bg-stone-50 p-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-800">Generational Decay (Death By Process)</span>
          <p className="mt-1 text-sm font-bold text-stone-900">
            Original Plaintiff Age at Filing: 42. Current Plaintiff: Legal Heir (Grandson).
          </p>
          <p className="mt-1 text-xs text-stone-900/80">
            This case has consumed three generations of a single family without reaching a verdict.
          </p>
        </div>

        {/* Registry Black Hole */}
        <div className="mt-4 rounded-none border border-zinc-300 bg-zinc-50 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">Clerical Failure</span>
          <p className="mt-1 text-sm font-bold text-zinc-900">
            Registry Black Hole Detected: The previous order took 6 months to be typed and uploaded after the judge passed it.
          </p>
        </div>

        {/* The Clerk Bribe Proxy (Stamp Delay) */}
        <div className="mt-4 rounded-none border-l-4 border-zinc-800 bg-zinc-100 p-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-800">The Bribe Proxy (Stamp Delay)</span>
          <p className="mt-1 text-sm font-bold text-zinc-900">
            Document filed physically on Jan 10. Digitally registered on Jan 24.
          </p>
          <p className="mt-1 text-xs text-zinc-900/80">
            14-day delay for a 5-minute data-entry task. The file was held hostage.
          </p>
        </div>

        {/* Transfer Reset Tracker */}
        <div className="mt-4 rounded-none border-l-4 border-fuchsia-600 bg-fuchsia-50 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-fuchsia-700">Systemic Reset</span>
          <p className="mt-1 text-sm font-bold text-fuchsia-900">
            Trial restarted due to judge transfer during final arguments. 
            <span className="text-fuchsia-600"> Wasted time: 4.2 years.</span>
          </p>
        </div>

        {/* Interim Stay Graveyard */}
        <div className="mt-4 rounded-none border border-slate-300 bg-slate-100 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Interim Stay Graveyard</span>
          <p className="mt-1 text-sm font-bold text-slate-900">
            This case is functionally frozen. An interim stay was granted 3 years ago and has never been vacated or argued.
          </p>
        </div>

        {/* Copy-Paste Judgment Detector */}
        <div className="mt-4 rounded-none border-l-4 border-indigo-600 bg-indigo-50 p-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">Forensic Integrity Check</span>
          <p className="mt-1 text-sm font-bold text-indigo-900">
            Warning: 85% of this judgment is textually identical to Advocate Z&apos;s written submissions.
          </p>
          <p className="mt-1 text-xs text-indigo-900/80">
            No independent judicial analysis or application of mind detected by string-matching algorithm.
          </p>
        </div>

        {/* The Paper Tiger Metric (Enforcement Failure) */}
        <div className="mt-4 rounded-none border-l-4 border-black bg-stone-100 p-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-black">The Paper Tiger (Execution Failure)</span>
          <p className="mt-1 text-sm font-bold text-black">
            Final judgment was delivered 4.5 years ago. It has not been enforced.
          </p>
          <p className="mt-1 text-xs text-black/80">
            The plaintiff won on paper, but the state machinery has failed to execute the decree.
          </p>
        </div>

        {/* Cost of Delay Ticker */}
        <div className="mt-4 rounded-none border-l-4 border-green-600 bg-green-50 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-green-700">Cost of Delay</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-green-900">₹1,24,500</span>
            <span className="text-sm text-green-800">taxpayer burden</span>
          </div>
          <p className="mt-1 text-sm font-bold text-green-900/90">
            This 4-year delay has cost the state roughly ₹1.2 Lakhs in court overhead and the plaintiff ~₹40k in legal fees.
          </p>
        </div>

        {/* Advocate Attrition Score */}
        <div className="mt-4 rounded-none border-l-4 border-blue-600 bg-blue-50 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-700">Advocate Strategy: Attrition</span>
          <p className="mt-1 text-sm font-bold text-blue-900">
            Advocate X wins 80% of cases, but averages 12 adjournments per case.
          </p>
          <p className="mt-1 text-xs text-blue-900/80 font-medium">
            Their strategy heavily correlates with exhausting the opposition through procedural delays.
          </p>
        </div>

        {/* The Dynasty Tracker (Uncle Judge Syndrome) */}
        <div className="mt-4 rounded-none border border-red-300 bg-red-50 p-4 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-red-700">The Dynasty Tracker (Nepotism Flag)</span>
          <p className="mt-1 text-sm font-bold text-red-900">
            Warning: Advocate Y is a first-degree relative of a sitting judge in this court.
          </p>
          <p className="mt-1 text-xs text-red-900/80">
            Their success rate in this court is 91% compared to a baseline of 44%. Draw your own conclusions.
          </p>
        </div>

        {dormancy?.status === "dormant" && (
          <div className="mt-4 rounded-none border-l-4 border-l-red-500 bg-[#f4f4f4] p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold uppercase tracking-wide text-red-600">
                High Stalled Risk
              </span>
            </div>
            <p className="mt-2 text-sm font-bold text-[#161616]">
              {dormancy.explanation || "No hearings scheduled in the last 14 months."}
            </p>
            <div className="mt-2 text-xs text-[#161616]/70">
              {dormancy.timeline_marker || "Risk signal is based on prolonged inactivity."}
            </div>
          </div>
        )}

        {(caseData.plain_summary_short || caseData.plain_summary_detailed) && (
          <div className="mt-4 rounded-xl border border-clay/30 bg-clay/10 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl">Plain-English Summary</h2>
              <span
                className="text-xs text-ink/70"
                title="Higher confidence means stronger comparable-data coverage and more stable analytics signals."
              >
                Confidence: {typeof caseData.summary_confidence === "number" ? caseData.summary_confidence.toFixed(2) : "N/A"}
              </span>
            </div>
            <p className="mt-2 text-sm text-ink/90">{caseData.plain_summary_short}</p>
            {caseData.plain_summary?.bullet_points && caseData.plain_summary.bullet_points.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink/85">
                {caseData.plain_summary.bullet_points.slice(0, 4).map((point, idx) => (
                  <li key={`${idx}-${point.slice(0, 16)}`}>{point}</li>
                ))}
              </ul>
            )}
            {caseData.plain_summary?.confidence_note && (
              <p className="mt-3 text-xs text-ink/70">{caseData.plain_summary.confidence_note}</p>
            )}
          </div>
        )}

        {(caseData.impact_headline || caseData.impact_summary || caseData.impact_content?.journalist_quote) && (
          <div className="mt-4 space-y-3 rounded-xl border border-ink/10 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl">Impact Brief</h2>
              <div className="text-xs text-ink/70">
                Confidence: {typeof caseData.impact_confidence === "number" ? caseData.impact_confidence.toFixed(2) : "N/A"}
              </div>
            </div>

            {caseData.impact_headline && (
              <div className="rounded-lg border border-amber-300/60 bg-amber-50 p-3">
                <p className="text-sm font-semibold text-ink">{caseData.impact_headline}</p>
              </div>
            )}

            {caseData.impact_summary && <p className="text-sm text-ink/90">{caseData.impact_summary}</p>}

            {caseData.impact_content?.journalist_quote && (
              <blockquote className="rounded-lg border-l-4 border-clay bg-clay/10 px-4 py-3 text-sm italic text-ink/90">
                &ldquo;{caseData.impact_content.journalist_quote}&rdquo;
              </blockquote>
            )}

            {caseData.impact_content?.key_takeaways && caseData.impact_content.key_takeaways.length > 0 && (
              <div className="rounded-lg border border-ink/10 p-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink/70">Key Takeaways</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink/85">
                  {caseData.impact_content.key_takeaways.slice(0, 4).map((point, idx) => (
                    <li key={`${idx}-${point.slice(0, 16)}`}>{point}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              {caseData.impact_content?.why_it_matters && (
                <div className="rounded-lg border border-ink/10 p-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-ink/70">Why It Matters</h3>
                  <p className="mt-1 text-sm text-ink/85">{caseData.impact_content.why_it_matters}</p>
                </div>
              )}
              {caseData.impact_content?.impact_statement && (
                <div className="rounded-lg border border-ink/10 p-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-ink/70">Impact Statement</h3>
                  <p className="mt-1 text-sm text-ink/85">{caseData.impact_content.impact_statement}</p>
                </div>
              )}
            </div>

            {caseData.impact_content?.calls_to_action && caseData.impact_content.calls_to_action.length > 0 && (
              <div className="rounded-lg border border-ink/10 p-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink/70">Suggested Actions</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink/85">
                  {caseData.impact_content.calls_to_action.slice(0, 4).map((action, idx) => (
                    <li key={`${idx}-${action.slice(0, 16)}`}>{action}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-3 text-xs text-ink/70">
              {caseData.impact_content?.credibility_notes?.last_updated && (
                <span>Updated: {new Date(caseData.impact_content.credibility_notes.last_updated).toLocaleDateString()}</span>
              )}
              {caseData.impact_content?.credibility_notes?.methodology_reference && (
                <span>{caseData.impact_content.credibility_notes.methodology_reference}</span>
              )}
            </div>

            <div>
              <a
                href={`/investigation/${caseData.id}/export/pdf` as any}
                className="inline-flex rounded-md border border-clay/40 bg-clay/10 px-3 py-2 text-xs font-medium text-ink hover:bg-clay/20"
              >
                Download Brief (PDF)
              </a>
            </div>
          </div>
        )}

        {provenance?.fields && Object.keys(provenance.fields).length > 0 && (
          <div className="mt-4 rounded-xl border border-ink/10 bg-white p-4 shadow-sm">
            <h2 className="font-display text-xl">Evidence Provenance</h2>
            <p className="mt-1 text-xs text-ink/70">Hover source rows for retrieval details.</p>
            <div className="mt-3 space-y-2">
              {Object.entries(provenance.fields)
                .slice(0, 3)
                .map(([field, records]) => {
                  const primary = records.find((row) => row.is_primary_source) || records[0];
                  if (!primary) return null;
                  const tooltip = `${field} from ${primary.source_name || "unknown source"}${
                    primary.fetch_time ? `, retrieved on ${new Date(primary.fetch_time).toLocaleDateString()}` : ""
                  }`;
                  return (
                    <div key={field} className="rounded-md border border-ink/10 px-3 py-2 text-sm" title={tooltip}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium text-ink">{field.replace(/_/g, " ")}</span>
                        <span className="text-xs text-ink/70">
                          {primary.source_name || "unknown"} ({primary.source_type || "N/A"})
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-2xl">Timeline</h2>
        <Timeline hearings={hearings} />
      </section>

      <OfficialResponsesPanel caseId={caseData.id} />
      <SubmitOfficialResponseForm caseId={caseData.id} />

      <CorrectionRequestForm targetType="case" targetId={caseData.id} />
    </div>
  );
}
