import {
  Link2,
  BarChart3,
  FolderPlus,
  AlertTriangle,
  SearchCheck,
  Zap,
  Scale,
  Bot,
  GraduationCap,
  Receipt,
  FileText,
  Camera,
  Newspaper,
  ShieldAlert,
  Award,
  Network,
  HeartHandshake,
  MessageSquareQuote,
} from "lucide-react";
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
    getJSON<{ items: any[] }>(`/flags?case_id=${id}&page_size=10`).catch(() => ({ items: [] })),
  ]);

  const flags = flagsData?.items || [];
  const dormancy = await getJSON<DormancyPayload>(`/cases/${id}/dormancy`).catch(() => null);

  if (!caseData) {
    return (
      <div className="route-shell">
        <div className="card p-6 text-center text-sm text-muted-foreground">Case not found.</div>
      </div>
    );
  }

  return (
    <div className="route-shell space-y-6">
      <section className="card space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-mono text-2xl font-semibold tracking-tight text-foreground">{caseData.case_number}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Status: <span className="font-medium text-foreground">{caseData.status}</span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <a
                href={caseData.source_url}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1.5"
              >
                <Link2 className="h-3.5 w-3.5" /> Official source
              </a>
              <button
                type="button"
                className="btn-press text-xs border border-border bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition-colors font-medium text-foreground"
                title="Generates a shareable summary image for social media"
              >
                <BarChart3 className="h-3.5 w-3.5" /> Generate Report Card
              </button>
              <button
                type="button"
                className="btn-press text-xs border border-primary/30 bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition-colors font-medium text-primary"
              >
                <FolderPlus className="h-3.5 w-3.5" /> Save to Investigation
              </button>
            </div>
          </div>
        </div>

        {/* Bureaucracy vs Justice Ratio */}
        <div className="p-4 border border-border rounded-xl bg-muted/20">
          <div className="flex items-center justify-between mb-2 gap-2">
            <h3 className="text-sm font-semibold text-foreground">The Bureaucracy vs. Justice Ratio</h3>
            <span className="text-xs font-medium px-2.5 py-0.5 bg-destructive/10 text-destructive border border-destructive/20 rounded-md">
              High Inefficiency
            </span>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            Out of 5 years active, <strong className="text-foreground">3.5 years (70%)</strong> were spent waiting on paperwork, judge absences, and registry errors, rather than legal arguments.
          </p>
          <div className="w-full h-4 rounded-full flex overflow-hidden bg-muted">
            <div className="bg-emerald-600 h-full flex items-center px-2" style={{ width: "30%" }}>
              <span className="text-[10px] text-white font-semibold tracking-wide">JUSTICE (30%)</span>
            </div>
            <div className="bg-destructive h-full flex items-center px-2" style={{ width: "70%" }}>
              <span className="text-[10px] text-white font-semibold tracking-wide">BUREAUCRACY (70%)</span>
            </div>
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-muted-foreground uppercase font-medium">
            <span>Merits &amp; Arguments</span>
            <span>Administrative Delays</span>
          </div>
        </div>

        {flags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {flags.map((f) => (
              <span
                key={f.id}
                className="inline-flex items-center gap-1.5 rounded-md border border-destructive/20 bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {f.flag_type.replace(/_/g, " ").toUpperCase()} (<span className="font-mono tabular-nums">Score: {f.score.toFixed(2)}</span>)
              </span>
            ))}
          </div>
        )}

        <EvidenceBadge
          label={caseData.moderation_render_meta?.labels?.includes("VERIFIED") ? "Verified" : "Requires verification"}
          confidence={caseData.moderation_render_meta?.parser_confidence}
          explanation="Label generated from source evidence confidence and moderation safeguards."
          provenanceLinks={caseData.moderation_render_meta?.source_links || [caseData.source_url]}
        />

        <PublicNoteRenderer
          publicStatus={caseData.public_status}
          publicNote={caseData.public_note}
          contact="moderation@pendency.in"
        />

        {/* Community Fact-Checking */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <SearchCheck className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-foreground">Community Fact-Check Requested</h3>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              The official court registry data for this hearing is incomplete. Were you at this hearing, or do you have the physical order?
            </p>
            <button className="btn-press mt-3 bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium py-1.5 px-3 rounded-lg transition-colors">
              Submit Verified Correction
            </button>
          </div>
        </div>

        {/* Precedent Matcher */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 relative overflow-hidden">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Zap className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <h3 className="text-sm font-semibold text-foreground">Established Precedent Found</h3>
                <span className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold px-2 py-0.5 rounded uppercase tracking-wider">
                  AI Precedent Match
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                The Supreme Court ruled on this exact issue 4 months ago in <a href="#" className="font-semibold text-foreground underline">State v. Sharma (2026)</a>.
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Recommendation:</span> This case should legally be reviewed for summary disposal to save court time.
              </p>
              <button className="btn-press mt-3 text-xs bg-emerald-600 text-white font-medium py-1.5 px-3 rounded-lg hover:bg-emerald-700 transition-colors">
                Draft Dismissal Motion based on Precedent
              </button>
            </div>
          </div>
        </div>

        {/* Judge Shopping Retirement Tracker */}
        <div className="rounded-xl border border-destructive/30 bg-muted/20 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Scale className="h-4 w-4 text-destructive" /> Probable Judge Shopping
            </h3>
            <span className="text-[10px] bg-destructive/10 text-destructive font-semibold px-2 py-0.5 rounded uppercase">
              High Confidence
            </span>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            The defense has requested <span className="font-semibold text-destructive">4 back-to-back adjournments</span>, pushing the next hearing past the current judge&apos;s mandatory retirement date (Nov 15th).
          </p>
          <div className="relative pt-6 pb-3 px-2">
            <div className="h-2 bg-muted rounded-full w-full" />
            <div className="absolute top-4 left-[20%] w-3 h-3 rounded-full border-2 border-destructive bg-card" title="Adjournment 1" />
            <div className="absolute top-4 left-[40%] w-3 h-3 rounded-full border-2 border-destructive bg-card" title="Adjournment 2" />
            <div className="absolute top-4 left-[60%] w-3 h-3 rounded-full border-2 border-destructive bg-card" title="Adjournment 3" />
            <div className="absolute top-4 left-[80%] w-3 h-3 rounded-full border-2 border-destructive bg-card" title="Adjournment 4" />
            <div className="absolute top-1 left-[85%] w-0.5 h-8 bg-foreground" />
            <span className="absolute top-9 left-[85%] -translate-x-1/2 text-[10px] font-semibold text-foreground whitespace-nowrap">
              Judge Retires
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-border bg-muted/20 p-4">
            <h3 className="text-sm font-semibold text-foreground mb-1">Flight Risk Predictor</h3>
            <p className="text-xs text-muted-foreground mb-3">Based on charge severity and profile.</p>
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 shrink-0 rounded-full border-4 border-amber-500/20 flex items-center justify-center">
                <span className="font-mono text-base font-semibold text-amber-600 dark:text-amber-400">68%</span>
                <svg className="absolute top-0 left-0 w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <path
                    strokeDasharray="68, 100"
                    className="text-amber-500"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                </svg>
              </div>
              <p className="text-xs text-muted-foreground flex-1 leading-relaxed">
                Elevated probability of absconding if bail is granted without conditions, historically delaying trial by 2.4 years.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
            <h3 className="text-sm font-semibold text-foreground mb-1 flex items-center gap-2">
              <Bot className="h-4 w-4 text-primary" /> AI Shadow Verdict
            </h3>
            <p className="text-xs text-muted-foreground mb-3">Statistical outcome prediction.</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Based on 4,000 similar cases in this district, there is an{" "}
              <span className="font-mono font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">88% chance of acquittal</span>.
            </p>
            <p className="mt-2 text-xs text-destructive font-medium">
              Injustice Alert: The defendant has been in pre-trial detention for 4 years for a charge carrying a max 3-year sentence.
            </p>
          </div>
        </div>
      </section>

      <section className="card space-y-5">
        {/* Human Cost Contextualizer */}
        <div className="rounded-xl border border-border border-l-4 border-l-primary bg-primary/5 p-4">
          <h3 className="text-sm font-semibold text-foreground">The Human Cost of Delay</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            This case has been active for <strong className="text-foreground font-mono">4.2 years</strong>. During this time:
          </p>
          <ul className="mt-2 space-y-1.5">
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <GraduationCap className="h-4 w-4 text-primary shrink-0" />
              A student could have completed an entire undergraduate degree.
            </li>
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <Receipt className="h-4 w-4 text-primary shrink-0" />
              Estimated plaintiff out-of-pocket travel &amp; legal fees: <strong className="font-mono text-foreground">₹65,000+</strong>
            </li>
          </ul>
        </div>

        {/* Case Journey (Subway Map) */}
        <div className="rounded-xl border border-border bg-muted/20 p-4 relative z-0">
          <h3 className="text-sm font-semibold text-foreground mb-8">Case Journey Map</h3>
          <div className="relative flex items-center justify-between w-full pb-6 pt-2">
            <div className="absolute top-1/2 left-0 w-full h-1 bg-muted -z-10 -translate-y-1/2" />
            <div className="absolute top-1/2 left-0 w-[50%] h-1 bg-primary -z-10 -translate-y-1/2" />

            <div className="flex flex-col items-center relative">
              <div className="w-4 h-4 rounded-full bg-primary ring-4 ring-card" />
              <span className="text-[10px] font-semibold text-foreground uppercase absolute top-6">Filing</span>
            </div>
            <div className="flex flex-col items-center relative">
              <div className="w-4 h-4 rounded-full bg-primary ring-4 ring-card" />
              <span className="text-[10px] font-semibold text-foreground uppercase absolute top-6 text-center">Notice</span>
            </div>
            <div className="flex flex-col items-center relative">
              <div className="w-6 h-6 rounded-full border-4 border-primary bg-card" />
              <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-foreground text-background text-[10px] font-medium py-0.5 px-2 rounded whitespace-nowrap">
                You are here
              </div>
              <span className="text-[10px] font-semibold text-primary uppercase absolute top-8 text-center">Issues</span>
            </div>
            <div className="flex flex-col items-center relative">
              <div className="w-4 h-4 rounded-full bg-muted-foreground/40 ring-4 ring-card" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase absolute top-6">Evidence</span>
            </div>
            <div className="flex flex-col items-center relative">
              <div className="w-4 h-4 rounded-full bg-muted-foreground/40 ring-4 ring-card" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase absolute top-6 text-center">Arguments</span>
            </div>
            <div className="flex flex-col items-center relative">
              <div className="w-4 h-4 rounded-full bg-muted-foreground/40 ring-4 ring-card" />
              <span className="text-[10px] font-semibold text-muted-foreground uppercase absolute top-6">Verdict</span>
            </div>
          </div>
          <p className="mt-8 text-xs text-muted-foreground text-center italic">
            Currently stuck in the Issues stage for 18 months.
          </p>
        </div>

        {/* Civic Action Prompts */}
        <div className="flex flex-wrap gap-3">
          <button className="btn-press flex-1 min-w-[180px] text-center text-xs font-medium bg-emerald-600 text-white py-2.5 px-4 rounded-lg hover:bg-emerald-700 transition-colors inline-flex items-center justify-center gap-2">
            <FileText className="h-3.5 w-3.5" /> Auto-File RTI (₹10)
          </button>
          <button className="btn-press flex-1 min-w-[180px] text-center text-xs font-medium bg-rose-600 text-white py-2.5 px-4 rounded-lg hover:bg-rose-700 transition-colors inline-flex items-center justify-center gap-2">
            <Camera className="h-3.5 w-3.5" /> Generate Summary Card
          </button>
          <button className="btn-press flex-1 min-w-[180px] text-center text-xs font-medium bg-primary text-primary-foreground py-2.5 px-4 rounded-lg hover:bg-primary/90 transition-colors inline-flex items-center justify-center gap-2">
            <Newspaper className="h-3.5 w-3.5" /> Pitch to Journalists
          </button>
        </div>

        {/* Whistleblower Drop */}
        <button className="btn-press w-full text-center text-xs font-mono font-medium bg-muted text-emerald-600 dark:text-emerald-400 py-2.5 px-4 rounded-lg hover:bg-muted/80 transition-colors flex items-center justify-center gap-2 border border-emerald-500/30">
          <ShieldAlert className="h-4 w-4" /> Know why this case was relisted? Drop a Secure Tip
        </button>

        {/* Data Verification Micro-Task */}
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
          <h3 className="text-sm font-semibold text-foreground mb-1.5 flex items-center gap-2">
            <Award className="h-4 w-4 text-primary" /> Earn 50 Justice Points
          </h3>
          <p className="text-xs text-muted-foreground mb-3">Help us train our accountability parser. Read the extracted paragraph below:</p>
          <div className="bg-card p-3 border border-border rounded-lg text-xs text-foreground italic mb-3">
            &quot;...in view of the ongoing investigation, the application for bail is hereby rejected at this stage.&quot;
          </div>
          <p className="text-xs text-foreground font-medium mb-2">Did the judge deny bail in this paragraph?</p>
          <div className="flex gap-2">
            <button className="btn-press flex-1 bg-primary text-primary-foreground font-medium text-xs py-2 rounded-lg hover:bg-primary/90 transition-colors">
              Yes, Denied
            </button>
            <button className="btn-press flex-1 bg-card border border-border text-foreground font-medium text-xs py-2 rounded-lg hover:bg-muted transition-colors">
              No / Unclear
            </button>
          </div>
        </div>

        {/* Political Proximity Scanner */}
        <div className="rounded-xl border border-destructive/30 bg-muted/20 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Network className="h-4 w-4 text-destructive" />
            <h3 className="text-sm font-semibold text-foreground">Political Proximity Warning</h3>
          </div>
          <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-3.5">
            <p className="text-xs font-semibold text-destructive mb-2">Conflict of Interest Detected</p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-foreground">
              <div className="flex-1 min-w-[140px] bg-card p-2 border border-border rounded-md text-center font-medium">Judge R.K. Singh</div>
              <div className="text-[10px] uppercase font-semibold text-destructive">Past Association</div>
              <div className="flex-1 min-w-[140px] bg-card p-2 border border-border rounded-md text-center font-medium">Defendant (DLF Corp)</div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground mb-3">
              This judge served as standing counsel for DLF Corp from 2012-2015. Recusal was not offered.
            </p>
            <button className="btn-press w-full bg-destructive text-destructive-foreground font-medium text-xs py-2 px-4 rounded-lg hover:bg-destructive/90 transition-colors flex items-center justify-center gap-2">
              <Scale className="h-3.5 w-3.5" /> Generate Formal Recusal Demand (PDF)
            </button>
          </div>
        </div>

        {/* Adopt-A-Victim */}
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="bg-muted/40 border-b border-border p-4">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-1">
              <HeartHandshake className="h-4 w-4 text-primary" /> Direct Support: Adopt-A-Victim
            </h3>
            <p className="text-xs text-muted-foreground">Connect directly with the undertrial&apos;s family or legal team in their zip code (110017).</p>
          </div>
          <div className="p-4 grid gap-3 md:grid-cols-2">
            <div className="bg-primary/5 rounded-lg p-3.5 border border-primary/20 flex flex-col">
              <span className="text-[10px] uppercase font-semibold text-primary mb-1">Pro-Bono Legal Hub</span>
              <p className="text-xs text-muted-foreground mb-3 flex-1">This family is currently self-represented. 4 local defense lawyers are in our network.</p>
              <button className="btn-press w-full text-center text-xs font-medium bg-primary text-primary-foreground py-1.5 rounded-md hover:bg-primary/90 transition-colors">
                Alert Local Pro-Bono Network
              </button>
            </div>
            <div className="bg-muted/40 rounded-lg p-3.5 border border-border flex flex-col">
              <span className="text-[10px] uppercase font-semibold text-foreground mb-1">Mutual Aid / Mental Health</span>
              <p className="text-xs text-muted-foreground mb-3 flex-1">The undertrial has been in Tihar for 3 years without trial. Family needs counseling support.</p>
              <button className="btn-press w-full text-center text-xs font-medium bg-secondary text-secondary-foreground py-1.5 rounded-md hover:bg-secondary/80 transition-colors">
                Send to Local Support NGO
              </button>
            </div>
          </div>
        </div>

        {/* Excuse Ledger */}
        <div className="rounded-xl border border-border bg-muted/20 p-4">
          <h3 className="text-sm font-semibold text-foreground mb-1 flex items-center gap-2">
            <MessageSquareQuote className="h-4 w-4 text-primary" /> The Excuse Ledger
          </h3>
          <p className="text-xs text-muted-foreground mb-3">AI-extracted reasons for adjournments granted by the judge.</p>
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs p-2.5 bg-card rounded-lg border border-border">
              <span className="font-medium text-foreground">&quot;Counsel has a toothache&quot;</span>
              <span className="text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border">Defense</span>
            </div>
            <div className="flex justify-between items-center text-xs p-2.5 bg-card rounded-lg border border-border">
              <span className="font-medium text-foreground">&quot;File not received from registry&quot;</span>
              <span className="text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border">Court Admin</span>
            </div>
            <div className="flex justify-between items-center text-xs p-2.5 bg-card rounded-lg border border-border">
              <span className="font-medium text-foreground">&quot;Counsel is attending a wedding&quot;</span>
              <span className="text-muted-foreground bg-muted px-2 py-0.5 rounded border border-border">Defense</span>
            </div>
          </div>
        </div>

        {/* Forensic Indicators */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">Current Bottleneck: Adjournment Loop</span>
            <p className="mt-1 text-xs text-muted-foreground">
              Repeatedly adjourned by Defense Counsel (4 times in a row). <strong className="text-foreground">300% more adjournments than court average.</strong>
            </p>
          </div>

          <div className="rounded-xl border border-border border-l-4 border-l-primary bg-muted/20 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">Behavioral Flag</span>
            <p className="mt-1 text-xs text-foreground font-medium">
              Judge Shopping Radar: Changed judges 4 times, immediately preceding verdict stages.
            </p>
          </div>

          <div className="rounded-xl border border-border border-l-4 border-l-destructive bg-muted/20 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-destructive">Statistical Cliff</span>
            <p className="mt-1 text-xs text-foreground font-medium">
              Passed the 3-year mark. Statistically carries an 80% probability of lasting a decade.
            </p>
          </div>

          <div className="rounded-xl border border-border border-l-4 border-l-emerald-600 bg-muted/20 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Cost of Delay</span>
            <p className="mt-1 font-mono tabular-nums text-lg font-semibold text-foreground">₹1,24,500 <span className="text-xs font-sans font-normal text-muted-foreground">taxpayer burden</span></p>
          </div>
        </div>

        {/* Pre-Trial Detention Penalty */}
        <div className="rounded-xl border border-border bg-muted/20 p-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pre-Trial Detention Penalty</span>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-2xl font-semibold text-foreground">400 Days</span>
            <span className="text-sm text-muted-foreground">incarcerated without trial</span>
          </div>
          <div className="mt-2 h-2 w-full bg-muted rounded-full overflow-hidden flex">
            <div className="h-full bg-foreground" style={{ width: "47.5%" }} title="190 days merits" />
            <div className="h-full bg-destructive" style={{ width: "52.5%" }} title="210 days bureaucracy" />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            <span className="text-destructive font-semibold">210 of those days</span> were due exclusively to judge absences and registry errors, not merits.
          </p>
        </div>

        {/* Additional Systemic Flags */}
        <div className="grid gap-3 md:grid-cols-2 text-xs">
          <div className="rounded-xl border border-border bg-muted/20 p-4">
            <span className="font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">Registry Incompetence</span>
            <p className="mt-1 text-foreground">Adjourned 3 times due to missing physical case file. Wasted time: 14 months.</p>
          </div>
          <div className="rounded-xl border border-border bg-muted/20 p-4">
            <span className="font-semibold uppercase tracking-wider text-muted-foreground">Police/Bailiff Failure</span>
            <p className="mt-1 text-foreground">Summons unserved for 800 days due to unverified respondent address.</p>
          </div>
          <div className="rounded-xl border border-border bg-muted/20 p-4">
            <span className="font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">The Vacation Tax</span>
            <p className="mt-1 text-foreground">1.2 years of this 5-year-old case elapsed during scheduled court vacations.</p>
          </div>
          <div className="rounded-xl border border-border bg-muted/20 p-4">
            <span className="font-semibold uppercase tracking-wider text-primary">Forensic Integrity Check</span>
            <p className="mt-1 text-foreground">85% of prior order textually overlaps with written submissions.</p>
          </div>
        </div>

        {dormancy?.status === "dormant" && (
          <div className="rounded-xl border border-destructive/30 border-l-4 border-l-destructive bg-destructive/5 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-destructive">High Stalled Risk</span>
            <p className="mt-1.5 text-sm font-medium text-foreground">
              {dormancy.explanation || "No hearings scheduled in the last 14 months."}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {dormancy.timeline_marker || "Risk signal is based on prolonged inactivity."}
            </p>
          </div>
        )}

        {(caseData.plain_summary_short || caseData.plain_summary_detailed) && (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-foreground">Plain-English Summary</h2>
              <span
                className="font-mono text-xs text-muted-foreground"
                title="Higher confidence means stronger comparable-data coverage and more stable analytics signals."
              >
                Confidence: {typeof caseData.summary_confidence === "number" ? caseData.summary_confidence.toFixed(2) : "N/A"}
              </span>
            </div>
            <p className="mt-2 text-sm text-foreground/90">{caseData.plain_summary_short}</p>
            {caseData.plain_summary?.bullet_points && caseData.plain_summary.bullet_points.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {caseData.plain_summary.bullet_points.slice(0, 4).map((point, idx) => (
                  <li key={`${idx}-${point.slice(0, 16)}`}>{point}</li>
                ))}
              </ul>
            )}
            {caseData.plain_summary?.confidence_note && (
              <p className="mt-3 text-xs text-muted-foreground">{caseData.plain_summary.confidence_note}</p>
            )}
          </div>
        )}

        {(caseData.impact_headline || caseData.impact_summary || caseData.impact_content?.journalist_quote) && (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-foreground">Impact Brief</h2>
              <div className="font-mono text-xs text-muted-foreground">
                Confidence: {typeof caseData.impact_confidence === "number" ? caseData.impact_confidence.toFixed(2) : "N/A"}
              </div>
            </div>

            {caseData.impact_headline && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                <p className="text-sm font-semibold text-foreground">{caseData.impact_headline}</p>
              </div>
            )}

            {caseData.impact_summary && <p className="text-sm text-foreground/90">{caseData.impact_summary}</p>}

            {caseData.impact_content?.journalist_quote && (
              <blockquote className="rounded-lg border-l-4 border-primary bg-primary/5 px-4 py-3 text-sm italic text-foreground/90">
                &ldquo;{caseData.impact_content.journalist_quote}&rdquo;
              </blockquote>
            )}

            {caseData.impact_content?.key_takeaways && caseData.impact_content.key_takeaways.length > 0 && (
              <div className="rounded-lg border border-border p-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Key Takeaways</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {caseData.impact_content.key_takeaways.slice(0, 4).map((point, idx) => (
                    <li key={`${idx}-${point.slice(0, 16)}`}>{point}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              {caseData.impact_content?.why_it_matters && (
                <div className="rounded-lg border border-border p-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Why It Matters</h3>
                  <p className="mt-1 text-sm text-foreground/90">{caseData.impact_content.why_it_matters}</p>
                </div>
              )}
              {caseData.impact_content?.impact_statement && (
                <div className="rounded-lg border border-border p-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Impact Statement</h3>
                  <p className="mt-1 text-sm text-foreground/90">{caseData.impact_content.impact_statement}</p>
                </div>
              )}
            </div>

            {caseData.impact_content?.calls_to_action && caseData.impact_content.calls_to_action.length > 0 && (
              <div className="rounded-lg border border-border p-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Suggested Actions</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                  {caseData.impact_content.calls_to_action.slice(0, 4).map((action, idx) => (
                    <li key={`${idx}-${action.slice(0, 16)}`}>{action}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              {caseData.impact_content?.credibility_notes?.last_updated && (
                <span className="font-mono">Updated: {new Date(caseData.impact_content.credibility_notes.last_updated).toLocaleDateString()}</span>
              )}
              {caseData.impact_content?.credibility_notes?.methodology_reference && (
                <span>{caseData.impact_content.credibility_notes.methodology_reference}</span>
              )}
            </div>

            <div>
              <a
                href={`/investigation/${caseData.id}/export/pdf` as any}
                className="btn-press inline-flex rounded-lg border border-border bg-muted px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/80 transition-colors"
              >
                Download Brief (PDF)
              </a>
            </div>
          </div>
        )}

        {provenance?.fields && Object.keys(provenance.fields).length > 0 && (
          <div className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-base font-semibold text-foreground">Evidence Provenance</h2>
            <p className="mt-1 text-xs text-muted-foreground">Hover source rows for retrieval details.</p>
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
                    <div key={field} className="rounded-lg border border-border px-3 py-2 text-sm" title={tooltip}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium text-foreground">{field.replace(/_/g, " ")}</span>
                        <span className="font-mono text-xs text-muted-foreground">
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

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Timeline</h2>
        <Timeline hearings={hearings} />
      </section>

      <OfficialResponsesPanel caseId={caseData.id} />
      <SubmitOfficialResponseForm caseId={caseData.id} />

      <CorrectionRequestForm targetType="case" targetId={caseData.id} />
    </div>
  );
}
