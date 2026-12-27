"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import PinButton from "@/components/PinButton";
import { usePathname, useSearchParams } from "next/navigation";
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { API_BASE, fetchJSONWithRetry } from "@/components/api";
import { Breadcrumbs } from "@/components/hub/Breadcrumbs";
import { JudgesDirectory } from "@/components/hub/JudgesDirectory";
import { AdvocatesDirectory } from "@/components/hub/AdvocatesDirectory";
import { OverviewView, type OverviewCaseItem, type OverviewCourtStat, type OverviewFlagItem } from "@/components/hub/OverviewView";
import { DraggableDashboard } from "@/components/analytics/DraggableDashboard";
import { CaseDistributionChart } from "@/components/analytics/CaseDistributionChart";
import { CaseTypeChart } from "@/components/analytics/CaseTypeChart";
import { ArrowLeft, ExternalLink } from "lucide-react";

const AdminCorrectionQueue = dynamic(
  () => import("@/components/AdminCorrectionQueue").then((m) => m.AdminCorrectionQueue),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading correction queue...</p> }
);
const CorrectionRequestForm = dynamic(
  () => import("@/components/CorrectionRequestForm").then((m) => m.CorrectionRequestForm),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading correction form...</p> }
);
const CaseDelaySearch = dynamic(
  () => import("@/components/CaseDelaySearch").then((m) => m.CaseDelaySearch),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading delay detection...</p> }
);
const BaselineMetrics = dynamic(
  () => import("@/components/BaselineMetrics").then((m) => m.BaselineMetrics),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading baseline...</p> }
);
const BatchDelayAnalysis = dynamic(
  () => import("@/components/BatchDelayAnalysis").then((m) => m.BatchDelayAnalysis),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading batch analysis...</p> }
);
const DelayPredictor = dynamic(
  () => import("@/components/DelayPredictor").then((m) => m.DelayPredictor),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading delay predictor...</p> }
);
const NetworkGraph = dynamic(
  () => import("@/components/NetworkGraph").then((m) => m.NetworkGraph),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading network graph...</p> }
);
const ComparisonTool = dynamic(
  () => import("@/components/ComparisonTool").then((m) => m.ComparisonTool),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading comparison tool...</p> }
);
const CaseTimeline = dynamic(
  () => import("@/components/CaseTimeline").then((m) => m.CaseTimeline),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading case timeline...</p> }
);
const Watchlist = dynamic(
  () => import("@/components/Watchlist").then((m) => m.default),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading watchlist...</p> }
);
const IndiaHeatmap = dynamic(
  () => import("@/components/IndiaHeatmap"),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading interactive heatmap...</p> }
);
const OCRUploadPortal = dynamic(
  () => import("@/components/OCRUploadPortal").then((m) => m.OCRUploadPortal),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground">Loading OCR portal...</p> }
);

export type HubSectionKey =
  | "overview"
  | "search"
  | "judges"
  | "heatmap"
  | "open_data"
  | "corrections"
  | "feedback"
  | "population"
  | "delay_detection"
  | "analytics"
  | "advocates"
  | "advanced_visualizations"
  | "watchlist";

type JudgeItem = { id: number; name: string };
type AdvocateItem = {
  id: number;
  advocate_uid: string;
  full_name: string;
  total_cases: number;
  avg_adjournment_rate: number | null;
  is_verified: boolean;
};
type JudgeStats = {
  judge_id: number;
  judge_name: string;
  total_hearings: number;
  adjournment_rate: number;
  median_disposal_days: number;
};
type DatasetItem = { dataset_id: string; name: string; description: string; version: string };
type PendingFeedbackItem = {
  id: string;
  case_id: number;
  responder_name: string;
  responder_affiliation?: string;
  responder_contact: string;
  submitted_at: string;
};
type PopulationRunItem = {
  run_id: string;
  status: string;
  trigger_type: string;
  completed_sources: number;
  total_sources: number;
  records_processed: number;
  records_failed: number;
  started_at: string;
};
type PopulationSourceItem = {
  id: number;
  source_name: string;
  status: string;
  records_processed: number;
  records_failed: number;
  error_summary?: string | null;
};
type PopulationRunDetail = { run: PopulationRunItem; sources: PopulationSourceItem[] };

const PUBLIC_API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000/api/v1";
const BACKEND_DOCS_URL = `${PUBLIC_API_BASE.replace(/\/api\/v1\/?$/, "")}/docs`;
const ACTIVE_STATUSES = new Set(["QUEUED", "RUNNING"]);

const SECTIONS: Array<{ key: HubSectionKey; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "search", label: "Case Search" },
  { key: "judges", label: "Judges" },
  { key: "advocates", label: "Advocates" },
  { key: "analytics", label: "Analytics" },
  { key: "heatmap", label: "Heatmap" },
  { key: "delay_detection", label: "Delay Detection" },
  { key: "population", label: "Population" },
  { key: "open_data", label: "Open Data" },
  { key: "corrections", label: "Corrections" },
  { key: "feedback", label: "RtR Feedback" },
  { key: "advanced_visualizations", label: "Visualizations" },
  { key: "watchlist", label: "Watchlist" },
];

const SECTION_KEY_SET = new Set<HubSectionKey>(SECTIONS.map((item) => item.key));

function asSection(value: string | null): HubSectionKey {
  if (value && SECTION_KEY_SET.has(value as HubSectionKey)) {
    return value as HubSectionKey;
  }
  return "overview";
}

function fmtPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function fmtDate(value: string): string {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function SectionSkeleton({ rows = 3 }: Readonly<{ rows?: number }>) {
  return (
    <div className="card animate-pulse space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={`skeleton-${index}`} className="h-10 rounded-lg bg-muted" />
      ))}
    </div>
  );
}

function UnifiedHubInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [section, setSection] = useState<HubSectionKey>(() => asSection(searchParams.get("section")));
  const [message, setMessage] = useState("");

  const [courtStats, setCourtStats] = useState<OverviewCourtStat[]>([]);
  const [recentCases, setRecentCases] = useState<OverviewCaseItem[]>([]);
  const [flags, setFlags] = useState<OverviewFlagItem[]>([]);
  const [datasets, setDatasets] = useState<DatasetItem[]>([]);

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") ?? "");
  const [searchResults, setSearchResults] = useState<OverviewCaseItem[]>([]);
  const [isLoadingSearch, setIsLoadingSearch] = useState(false);

  const [judges, setJudges] = useState<JudgeItem[]>([]);
  const [advocates, setAdvocates] = useState<AdvocateItem[]>([]);
  const [selectedJudgeId, setSelectedJudgeId] = useState<number | null>(() => {
    const value = searchParams.get("judge_id");
    if (!value) return null;
    const numeric = Number(value);
    return Number.isInteger(numeric) && numeric > 0 ? numeric : null;
  });
  const [judgeStats, setJudgeStats] = useState<JudgeStats | null>(null);
  const [isLoadingJudgeStats, setIsLoadingJudgeStats] = useState(false);

  const [correctionTargetType, setCorrectionTargetType] = useState<"case" | "flag" | "evidence" | "hearing">(() => {
    const value = searchParams.get("target_type");
    return value === "flag" || value === "evidence" || value === "hearing" ? value : "case";
  });
  const [correctionTargetId, setCorrectionTargetId] = useState<number>(() => {
    const value = searchParams.get("target_id");
    if (!value) return 1;
    const numeric = Number(value);
    return Number.isInteger(numeric) && numeric > 0 ? numeric : 1;
  });

  const [feedbackAdminId, setFeedbackAdminId] = useState("1");
  const [feedbackRows, setFeedbackRows] = useState<PendingFeedbackItem[]>([]);
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(false);

  const [populationAdminId, setPopulationAdminId] = useState("1");
  const [populationReason, setPopulationReason] = useState("Unified hub manual population run");
  const [populationRuns, setPopulationRuns] = useState<PopulationRunItem[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(() => searchParams.get("run_id"));
  const [populationDetail, setPopulationDetail] = useState<PopulationRunDetail | null>(null);
  const [isLoadingPopulation, setIsLoadingPopulation] = useState(false);
  const [isLoadingPopulationDetail, setIsLoadingPopulationDetail] = useState(false);
  const [isTriggeringPopulation, setIsTriggeringPopulation] = useState(false);
  const [isLoadingPublic, setIsLoadingPublic] = useState(false);
  const [isWakingUp, setIsWakingUp] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const inFlightRequests = useRef<Map<string, Promise<unknown>>>(new Map());
  const publicDataLoaded = useRef(false);
  const feedbackLoaded = useRef(false);
  const populationLoaded = useRef(false);
  const lastRestoredSearch = useRef<string>("");

  const hasActivePopulationRun = useMemo(
    () => populationRuns.some((run) => ACTIVE_STATUSES.has(run.status)),
    [populationRuns]
  );

  const populationButtonText = useMemo(() => {
    if (hasActivePopulationRun) return "Run in progress";
    if (isTriggeringPopulation) return "Queueing...";
    return "Start population";
  }, [hasActivePopulationRun, isTriggeringPopulation]);

  const updateQueryParams = useCallback(
    (entries: Record<string, string | null>) => {
      const params = new URLSearchParams(globalThis.location.search);
      for (const [key, value] of Object.entries(entries)) {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      const query = params.toString();
      const nextUrl = query ? `${pathname}?${query}` : pathname;
      const currentUrl = `${globalThis.location.pathname}${globalThis.location.search}`;
      if (nextUrl === currentUrl) return;
      globalThis.history.replaceState(null, "", nextUrl);
    },
    [pathname]
  );

  const fetchJsonDedup = useCallback(
    async function fetchJsonDedupInner<T>(key: string, url: string): Promise<T> {
      const existing = inFlightRequests.current.get(key);
      if (existing) return existing as Promise<T>;
      const pending = fetchJSONWithRetry<T>(url);
      inFlightRequests.current.set(key, pending as Promise<unknown>);
      try {
        return await pending;
      } finally {
        inFlightRequests.current.delete(key);
      }
    },
    []
  );

  const loadPublicOverview = useCallback(async () => {
    setIsLoadingPublic(true);
    setApiError(null);
    const wakeTimer = setTimeout(() => setIsWakingUp(true), 4000);
    try {
      let statsFailed = false;
      let casesFailed = false;
      const [statsPayload, casesPayload, flagsPayload, datasetsPayload, judgesPayload, advocatesPayload] =
        await Promise.all([
          fetchJsonDedup<OverviewCourtStat[]>("stats.court", `${API_BASE}/stats/court`).catch(() => {
            statsFailed = true;
            return [];
          }),
          fetchJsonDedup<{ items: OverviewCaseItem[] }>("cases.recent", `${API_BASE}/cases?page=1&page_size=6`).catch(
            () => {
              casesFailed = true;
              return { items: [] };
            }
          ),
          fetchJsonDedup<{ items: OverviewFlagItem[] }>("flags.first_page", `${API_BASE}/flags?page=1&page_size=8`).catch(
            () => ({ items: [] })
          ),
          fetchJsonDedup<{ items: DatasetItem[] }>("datasets.catalog", `${API_BASE}/datasets`).catch(() => ({
            items: [],
          })),
          fetchJsonDedup<JudgeItem[]>("judges.all", `${API_BASE}/judges`).catch(() => []),
          fetchJsonDedup<AdvocateItem[]>("advocates.all", `${API_BASE}/advocates`).catch(() => []),
        ]);

      setCourtStats(Array.isArray(statsPayload) ? statsPayload : []);
      setRecentCases(Array.isArray(casesPayload.items) ? casesPayload.items : []);
      setFlags(Array.isArray(flagsPayload.items) ? flagsPayload.items : []);
      setDatasets(Array.isArray(datasetsPayload.items) ? datasetsPayload.items : []);
      setJudges(Array.isArray(judgesPayload) ? judgesPayload : []);
      setAdvocates(Array.isArray(advocatesPayload) ? advocatesPayload : []);
      if (statsFailed && casesFailed) {
        setApiError("Could not reach the backend API after retries. The server may still be waking up.");
      }
    } catch {
      setApiError("Failed to load overview data.");
    } finally {
      clearTimeout(wakeTimer);
      setIsWakingUp(false);
      setIsLoadingPublic(false);
    }
  }, [fetchJsonDedup]);

  const loadFeedback = useCallback(async () => {
    setIsLoadingFeedback(true);
    const payload = await fetchJsonDedup<{ items: PendingFeedbackItem[] }>(
      "feedback.pending",
      `${API_BASE}/admin/feedback/pending`
    ).catch(() => ({ items: [] }));
    setFeedbackRows(payload.items || []);
    setIsLoadingFeedback(false);
  }, [fetchJsonDedup]);

  const loadPopulationRuns = useCallback(async () => {
    setIsLoadingPopulation(true);
    const payload = await fetchJsonDedup<{ items: PopulationRunItem[] }>(
      "population.runs",
      `${API_BASE}/admin/population/runs?limit=20&offset=0`
    ).catch(() => ({ items: [] }));
    const runs = payload.items || [];
    setPopulationRuns(runs);
    if (runs.length > 0) {
      const firstRun = runs[0].run_id;
      setSelectedRunId((previous) => previous ?? firstRun);
    }
    setIsLoadingPopulation(false);
  }, [fetchJsonDedup]);

  const loadPopulationDetail = useCallback(
    async (runId: string) => {
      setIsLoadingPopulationDetail(true);
      const payload = await fetchJsonDedup<PopulationRunDetail>(
        `population.detail.${runId}`,
        `${API_BASE}/admin/population/runs/${runId}`
      ).catch(() => null);
      if (!payload) {
        setMessage(`Failed to load run details for ${runId}`);
        setIsLoadingPopulationDetail(false);
        return;
      }
      setPopulationDetail(payload);
      setIsLoadingPopulationDetail(false);
    },
    [fetchJsonDedup]
  );

  const runSearch = useCallback(
    async (query: string, syncUrl: boolean) => {
      const normalized = query.trim();
      if (!normalized) {
        setSearchResults([]);
        if (syncUrl) updateQueryParams({ q: null });
        return;
      }
      setIsLoadingSearch(true);
      const payload = await fetchJsonDedup<{ items: OverviewCaseItem[] }>(
        `cases.search.${normalized}`,
        `${API_BASE}/cases?court=${encodeURIComponent(normalized)}&page_size=20`
      ).catch(() => ({ items: [] }));
      setSearchResults(payload.items || []);
      setIsLoadingSearch(false);
      if (syncUrl) updateQueryParams({ q: normalized });
    },
    [fetchJsonDedup, updateQueryParams]
  );

  useEffect(() => {
    if (section !== "search") return;
    const restoredQuery = (searchParams.get("q") ?? "").trim();
    if (!restoredQuery || restoredQuery === lastRestoredSearch.current) return;
    lastRestoredSearch.current = restoredQuery;
    runSearch(restoredQuery, false);
  }, [section, searchParams, runSearch]);

  useEffect(() => {
    const needsPublicData =
      section === "overview" ||
      section === "judges" ||
      section === "advocates" ||
      section === "heatmap" ||
      section === "open_data" ||
      section === "analytics";
    if (needsPublicData && !publicDataLoaded.current) {
      publicDataLoaded.current = true;
      loadPublicOverview();
    }
    if (section === "feedback" && !feedbackLoaded.current) {
      feedbackLoaded.current = true;
      loadFeedback();
    }
    if (section === "population" && !populationLoaded.current) {
      populationLoaded.current = true;
      loadPopulationRuns();
    }
  }, [section, loadFeedback, loadPopulationRuns, loadPublicOverview]);

  useEffect(() => {
    if (!selectedJudgeId) {
      setJudgeStats(null);
      return;
    }
    async function loadJudgeStats() {
      setIsLoadingJudgeStats(true);
      const payload = await fetchJsonDedup<JudgeStats>(
        `judges.stats.${selectedJudgeId}`,
        `${API_BASE}/judges/${selectedJudgeId}/stats`
      ).catch(() => null);
      if (payload) setJudgeStats(payload);
      setIsLoadingJudgeStats(false);
    }
    loadJudgeStats();
  }, [selectedJudgeId, fetchJsonDedup]);

  useEffect(() => {
    if (!selectedRunId) {
      setPopulationDetail(null);
      return;
    }
    loadPopulationDetail(selectedRunId);
  }, [selectedRunId, loadPopulationDetail]);

  useEffect(() => {
    if (section !== "population") return;
    const poller = setInterval(() => {
      loadPopulationRuns();
      if (selectedRunId) loadPopulationDetail(selectedRunId);
    }, hasActivePopulationRun ? 5000 : 15000);
    return () => clearInterval(poller);
  }, [section, hasActivePopulationRun, selectedRunId, loadPopulationRuns, loadPopulationDetail]);

  useEffect(() => {
    updateQueryParams({
      section,
      judge_id: selectedJudgeId ? String(selectedJudgeId) : null,
      target_type: correctionTargetType,
      target_id: String(correctionTargetId),
      run_id: selectedRunId || null,
    });
  }, [section, selectedJudgeId, correctionTargetType, correctionTargetId, selectedRunId, updateQueryParams]);

  async function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runSearch(searchQuery, true);
  }

  async function feedbackAction(
    id: string,
    action: "verify" | "publish" | "reject" | "limit" | "escalate"
  ) {
    const body: Record<string, unknown> = { admin_id: Number(feedbackAdminId) };
    if (action === "verify") {
      body.method = "admin_verified";
      body.reason = "Manual directory validation";
    } else if (action === "publish") {
      body.public_note = "An official response was submitted and verified.";
    } else if (action === "reject") {
      body.reason = "Insufficient verification evidence";
    } else if (action === "limit") {
      body.reason = "PII redacted";
      body.public_note = "Response published in limited form after redaction.";
      body.redacted_content = "Redacted by moderation team.";
    } else if (action === "escalate") {
      body.reason = "Escalated for legal review";
    }

    const response = await fetch(`${API_BASE}/admin/feedback/${id}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      setMessage(`Feedback action ${action} failed for ${id}`);
      return;
    }
    setMessage(`Feedback action ${action} completed for ${id}`);
    loadFeedback();
  }

  async function triggerPopulationRun() {
    setIsTriggeringPopulation(true);
    setMessage("");
    try {
      const response = await fetch(`${API_BASE}/admin/population/runs/trigger`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_id: Number(populationAdminId),
          reason: populationReason,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(payload.detail || "Failed to trigger population run");
        return;
      }
      setMessage(
        payload.status === "already_running"
          ? `Run already active: ${payload.run_id}`
          : `Run queued: ${payload.run_id}`
      );
      await loadPopulationRuns();
      if (payload.run_id) setSelectedRunId(payload.run_id);
    } finally {
      setIsTriggeringPopulation(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <Breadcrumbs section={section} setSection={setSection} />

      <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-primary">
            Public Accountability Ledger
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Unified Operations Hub
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live court pendency, cause-list ingestion, and delay analytics across India.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={BACKEND_DOCS_URL}
            target="_blank"
            rel="noreferrer"
            className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
          >
            API Docs <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
          </a>
        </div>
      </header>

      {/* Section Filter Bar */}
      <nav
        aria-label="Hub sections"
        className="flex flex-wrap items-center gap-1.5 pb-1"
      >
        {SECTIONS.map((item) => {
          const active = section === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSection(item.key)}
              className={`btn-press shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium ${
                active
                  ? "bg-foreground text-background"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {message && (
        <div className="rounded-lg border border-border bg-card px-4 py-2.5 text-xs text-foreground">
          {message}
        </div>
      )}

      {section === "overview" && (
        <div className="section-enter">
          <OverviewView
            courtStats={courtStats}
            recentCases={recentCases}
            flags={flags}
            isLoading={isLoadingPublic}
            isWakingUp={isWakingUp}
            apiError={apiError}
            onRetry={loadPublicOverview}
            onSelectSection={(next) => setSection(asSection(next))}
          />
        </div>
      )}

      {section !== "overview" && (
        <section key={section} className="section-enter space-y-6">
          <button
            type="button"
            onClick={() => setSection("overview")}
            className="btn-press inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
          </button>

          {section === "search" && (
            <div className="card space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Search cases</h2>
                <p className="text-xs text-muted-foreground">
                  Find cases by case number, court, or party keywords.
                </p>
              </div>
              <form onSubmit={submitSearch} className="flex gap-2">
                <input
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-ocean"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Enter case number, court, or party keyword"
                />
                <button
                  className="btn-press rounded-lg bg-ocean px-4 py-2 text-sm font-medium text-white hover:bg-ocean/90"
                  type="submit"
                >
                  Search
                </button>
              </form>

              {isLoadingSearch ? (
                <SectionSkeleton rows={4} />
              ) : (
                <ul className="divide-y divide-border">
                  {searchResults.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-mono font-medium text-foreground">
                          {item.case_number}
                        </p>
                        <p className="text-xs text-muted-foreground">Status: {item.status}</p>
                        <Link
                          className="mt-1 inline-block text-xs font-medium text-ocean hover:underline"
                          href={`/cases/${item.id}`}
                        >
                          Open full case page
                        </Link>
                      </div>
                      <PinButton id={item.id.toString()} type="case" title={item.case_number} />
                    </li>
                  ))}
                  {searchResults.length === 0 && (
                    <li className="py-6 text-center text-xs text-muted-foreground">
                      No search results yet.
                    </li>
                  )}
                </ul>
              )}
            </div>
          )}

          {section === "judges" && (
            <JudgesDirectory
              judges={judges}
              isLoading={isLoadingPublic && judges.length === 0}
              selectedJudgeId={selectedJudgeId}
              onSelectJudge={setSelectedJudgeId}
              judgeStats={judgeStats}
              isLoadingStats={isLoadingJudgeStats}
            />
          )}

          {section === "advocates" && (
            <AdvocatesDirectory
              advocates={advocates}
              isLoading={isLoadingPublic && advocates.length === 0}
            />
          )}

          {section === "analytics" && (
            <div className="card space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Analytics Dashboard</h2>
                <p className="text-xs text-muted-foreground">
                  Case statistics and judicial performance across tracked courts.
                </p>
              </div>
              <DraggableDashboard id="hub-analytics">
                <Suspense fallback={<div className="h-80 animate-pulse rounded-lg bg-muted" />}>
                  <CaseDistributionChart />
                </Suspense>
                <Suspense fallback={<div className="h-80 animate-pulse rounded-lg bg-muted" />}>
                  <CaseTypeChart />
                </Suspense>
              </DraggableDashboard>
              <Link
                href="/analytics"
                className="btn-press inline-block rounded-lg bg-ocean px-4 py-2 text-xs font-medium text-white hover:bg-ocean/90"
              >
                Open Full Analytics Dashboard →
              </Link>
            </div>
          )}

          {section === "delay_detection" && (
            <div className="space-y-6">
              <div className="card">
                <h2 className="text-lg font-semibold text-foreground">Deliberate Delay Detection</h2>
                <p className="text-xs text-muted-foreground">
                  Statistical analysis of adjournment patterns and baseline deviations.
                </p>
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-6">
                  <DelayPredictor />
                  <CaseDelaySearch />
                </div>
                <div className="space-y-6">
                  <CaseTimeline />
                </div>
              </div>
              <BaselineMetrics />
              <BatchDelayAnalysis />
            </div>
          )}

          {section === "heatmap" && (
            <div className="card space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Court Delay Heatmap</h2>
                <p className="text-xs text-muted-foreground">
                  Geographic visualization of case backlog intensity.
                </p>
              </div>
              {isLoadingPublic && courtStats.length === 0 ? <SectionSkeleton rows={4} /> : null}
              <IndiaHeatmap data={courtStats} />
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {courtStats.map((court) => (
                  <div key={court.court_id} className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
                    <p className="font-semibold text-foreground">{court.court_name}</p>
                    <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">
                      Backlog ratio: {fmtPercent(court.backlog_ratio)}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-muted-foreground">
                      Pending cases: {court.pending_cases.toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === "advanced_visualizations" && (
            <div className="space-y-6">
              <div className="card">
                <h2 className="text-lg font-semibold text-foreground">Advanced Visualizations</h2>
                <p className="text-xs text-muted-foreground">
                  Interactive network graphs and comparative court performance tools.
                </p>
              </div>
              <NetworkGraph />
              <ComparisonTool />
            </div>
          )}

          {section === "watchlist" && (
            <div className="space-y-6">
              <div className="card">
                <h2 className="text-lg font-semibold text-foreground">Personalized Watchlist</h2>
                <p className="text-xs text-muted-foreground">
                  Track your pinned cases and courts in one place.
                </p>
              </div>
              <Watchlist />
            </div>
          )}

          {section === "corrections" && (
            <div className="space-y-4">
              <div className="card">
                <h2 className="text-lg font-semibold text-foreground">Submit correction</h2>
                <p className="text-xs text-muted-foreground">
                  Configure target type and target id, then submit in one step.
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <label className="text-xs text-muted-foreground">
                    Target type
                    <select
                      className="mt-1 w-full rounded-lg border border-input bg-background p-2 text-foreground"
                      value={correctionTargetType}
                      onChange={(event) =>
                        setCorrectionTargetType(
                          event.target.value as "case" | "flag" | "evidence" | "hearing"
                        )
                      }
                    >
                      <option value="case">Case</option>
                      <option value="flag">Flag</option>
                      <option value="evidence">Evidence</option>
                      <option value="hearing">Hearing</option>
                    </select>
                  </label>
                  <label className="text-xs text-muted-foreground">
                    Target id
                    <input
                      className="mt-1 w-full rounded-lg border border-input bg-background p-2 text-foreground"
                      type="number"
                      min={1}
                      value={correctionTargetId}
                      onChange={(event) => setCorrectionTargetId(Number(event.target.value || 1))}
                    />
                  </label>
                </div>
                <div className="mt-3">
                  <CorrectionRequestForm
                    key={`${correctionTargetType}-${correctionTargetId}`}
                    targetType={correctionTargetType}
                    targetId={correctionTargetId}
                  />
                </div>
              </div>
              <div className="card">
                <AdminCorrectionQueue />
              </div>
            </div>
          )}

          {section === "feedback" && (
            <div className="card space-y-3">
              <h2 className="text-lg font-semibold text-foreground">Right-to-Respond moderation</h2>
              <label className="block text-xs text-muted-foreground">
                Admin ID
                <input
                  className="ml-2 w-24 rounded-lg border border-input bg-background p-1.5 text-foreground"
                  value={feedbackAdminId}
                  onChange={(event) => setFeedbackAdminId(event.target.value)}
                />
              </label>
              <div className="space-y-2">
                {isLoadingFeedback && feedbackRows.length === 0 ? <SectionSkeleton rows={4} /> : null}
                {feedbackRows.map((item) => (
                  <article key={item.id} className="rounded-lg border border-border bg-background p-3 text-sm">
                    <p className="font-semibold text-foreground">
                      Case {item.case_id} - {item.responder_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.responder_affiliation || "No affiliation"} - {item.responder_contact}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Submitted: {fmtDate(item.submitted_at)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <button className="btn-press rounded bg-slate-700 px-2.5 py-1 text-white" onClick={() => feedbackAction(item.id, "verify")}>Verify</button>
                      <button className="btn-press rounded bg-emerald-700 px-2.5 py-1 text-white" onClick={() => feedbackAction(item.id, "publish")}>Publish</button>
                      <button className="btn-press rounded bg-amber-700 px-2.5 py-1 text-white" onClick={() => feedbackAction(item.id, "limit")}>Limit</button>
                      <button className="btn-press rounded bg-rose-700 px-2.5 py-1 text-white" onClick={() => feedbackAction(item.id, "reject")}>Reject</button>
                      <button className="btn-press rounded bg-indigo-700 px-2.5 py-1 text-white" onClick={() => feedbackAction(item.id, "escalate")}>Escalate</button>
                    </div>
                  </article>
                ))}
                {feedbackRows.length === 0 && (
                  <p className="text-xs text-muted-foreground">No pending feedback items.</p>
                )}
              </div>
            </div>
          )}

          {section === "population" && (
            <div className="space-y-4">
              <div className="card">
                <h2 className="text-lg font-semibold text-foreground">Population run controls</h2>
                <p className="text-xs text-muted-foreground">
                  Start and monitor full-source ingestion directly from this panel.
                </p>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <label className="text-xs text-muted-foreground">
                    Admin ID
                    <input
                      className="mt-1 w-24 rounded-lg border border-input bg-background p-2 text-foreground"
                      value={populationAdminId}
                      onChange={(event) => setPopulationAdminId(event.target.value)}
                    />
                  </label>
                  <label className="min-w-[260px] flex-1 text-xs text-muted-foreground">
                    Reason
                    <input
                      className="mt-1 w-full rounded-lg border border-input bg-background p-2 text-foreground"
                      value={populationReason}
                      onChange={(event) => setPopulationReason(event.target.value)}
                    />
                  </label>
                  <button
                    className="btn-press rounded-lg bg-ocean px-3.5 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
                    onClick={triggerPopulationRun}
                    disabled={isTriggeringPopulation || hasActivePopulationRun}
                  >
                    {populationButtonText}
                  </button>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <article className="card">
                  <h3 className="text-base font-semibold text-foreground">Recent runs</h3>
                  {isLoadingPopulation && populationRuns.length === 0 ? <SectionSkeleton rows={3} /> : null}
                  <div className="mt-3 space-y-2">
                    {populationRuns.map((run) => (
                      <button
                        key={run.run_id}
                        className="btn-press w-full rounded-lg border border-border bg-background p-2.5 text-left text-xs hover:bg-muted"
                        onClick={() => setSelectedRunId(run.run_id)}
                      >
                        <p className="font-mono font-semibold text-foreground">{run.run_id}</p>
                        <p className="mt-0.5 text-muted-foreground">
                          {run.status} · {run.completed_sources}/{run.total_sources} sources ·{" "}
                          {run.records_processed} processed
                        </p>
                      </button>
                    ))}
                    {populationRuns.length === 0 && (
                      <p className="text-xs text-muted-foreground">No runs yet.</p>
                    )}
                  </div>
                </article>

                <article className="card">
                  <h3 className="text-base font-semibold text-foreground">Run details</h3>
                  {isLoadingPopulationDetail ? <SectionSkeleton rows={2} /> : null}
                  {populationDetail ? (
                    <div className="mt-3 space-y-2 text-xs">
                      <p><span className="font-semibold">Status:</span> {populationDetail.run.status}</p>
                      <p><span className="font-semibold">Trigger:</span> {populationDetail.run.trigger_type}</p>
                      <p><span className="font-semibold">Started:</span> {fmtDate(populationDetail.run.started_at)}</p>
                      <p>
                        <span className="font-semibold">Records:</span>{" "}
                        {populationDetail.run.records_processed} processed / {populationDetail.run.records_failed} failed
                      </p>
                      <div className="max-h-72 space-y-1 overflow-auto rounded-lg border border-border p-2">
                        {populationDetail.sources.map((source) => (
                          <div key={source.id} className="rounded border border-border p-2">
                            <p className="font-mono font-semibold text-foreground">{source.source_name}</p>
                            <p className="text-muted-foreground">
                              {source.status} · {source.records_processed} processed · {source.records_failed} failed
                            </p>
                            {source.error_summary && (
                              <p className="text-rose-600 dark:text-rose-400">{source.error_summary}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Select a run to inspect source-level progress.
                    </p>
                  )}
                </article>
              </div>
            </div>
          )}

          {section === "open_data" && (
            <div className="card space-y-6">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Open data catalog</h2>
                <p className="text-xs text-muted-foreground">
                  Download datasets directly from this hub.
                </p>
              </div>
              {isLoadingPublic && datasets.length === 0 ? <SectionSkeleton rows={3} /> : null}
              <div className="space-y-3">
                {datasets.map((dataset) => (
                  <article key={dataset.dataset_id} className="rounded-lg border border-border bg-background p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-foreground">{dataset.name}</p>
                      <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                        v{dataset.version}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{dataset.description}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <a
                        className="btn-press rounded-md bg-ocean px-2.5 py-1 font-medium text-white"
                        href={`/api/v1/datasets/${dataset.dataset_id}/download?format=csv`}
                      >
                        CSV
                      </a>
                      <a
                        className="btn-press rounded-md bg-foreground px-2.5 py-1 font-medium text-background"
                        href={`/api/v1/datasets/${dataset.dataset_id}/download?format=json`}
                      >
                        JSON
                      </a>
                      <a
                        className="btn-press rounded-md border border-border px-2.5 py-1 font-medium text-foreground hover:bg-muted"
                        href={`/api/v1/datasets/${dataset.dataset_id}/schema`}
                      >
                        Schema
                      </a>
                    </div>
                  </article>
                ))}
                {datasets.length === 0 && (
                  <p className="text-xs text-muted-foreground">No datasets available.</p>
                )}
              </div>

              <div className="border-t border-border pt-6">
                <OCRUploadPortal />
              </div>
            </div>
          )}
        </section>
      )}

      <footer className="border-t border-border pt-6 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p>© 2026 Pendency.in — Judicial Accountability Archive</p>
          <div className="flex items-center gap-4">
            <a href={BACKEND_DOCS_URL} target="_blank" rel="noreferrer" className="hover:text-foreground">
              API Docs
            </a>
            <Link href="/admin/population" className="hover:text-foreground">
              Population Controls
            </Link>
            <Link href="/admin/corrections" className="hover:text-foreground">
              Moderation Queue
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function UnifiedHubPage() {
  return (
    <Suspense fallback={<div className="card text-sm text-muted-foreground">Loading unified hub...</div>}>
      <UnifiedHubInner />
    </Suspense>
  );
}
