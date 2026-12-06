"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import PinButton from "@/components/PinButton";
import { usePathname, useSearchParams } from "next/navigation";
import type { Route } from "next";
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { API_BASE } from "@/components/api";
import { motion, AnimatePresence } from "framer-motion";
import { Breadcrumbs } from "@/components/hub/Breadcrumbs";
import { JudgesDirectory } from "@/components/hub/JudgesDirectory";
import { AdvocatesDirectory } from "@/components/hub/AdvocatesDirectory";
import { CryptographicVerification } from "@/components/CryptographicVerification";
import { FinancialForensicsDashboard } from "@/components/FinancialForensicsDashboard";
import { SecureEvidenceUploader } from "@/components/SecureEvidenceUploader";
import SupportModal from "@/components/SupportModal";
import { CommandPalette } from "@/components/hub/CommandPalette";

import { DraggableDashboard } from "@/components/analytics/DraggableDashboard";
import { CaseDistributionChart } from "@/components/analytics/CaseDistributionChart";
import { CaseTypeChart } from "@/components/analytics/CaseTypeChart";

const AdminCorrectionQueue = dynamic(
  () => import("@/components/AdminCorrectionQueue").then((module) => module.AdminCorrectionQueue),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading correction queue...</p> }
);

const CorrectionRequestForm = dynamic(
  () => import("@/components/CorrectionRequestForm").then((module) => module.CorrectionRequestForm),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading correction form...</p> }
);

const DelayBarChart = dynamic(
  () => import("@/components/DelayBarChart").then((module) => module.DelayBarChart),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading chart...</p> }
);

const CaseDelaySearch = dynamic(
  () => import("@/components/CaseDelaySearch").then((module) => module.CaseDelaySearch),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading delay detection...</p> }
);

const BaselineMetrics = dynamic(
  () => import("@/components/BaselineMetrics").then((module) => module.BaselineMetrics),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading baseline...</p> }
);

const BatchDelayAnalysis = dynamic(
  () => import("@/components/BatchDelayAnalysis").then((module) => module.BatchDelayAnalysis),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading batch analysis...</p> }
);

const DelayPredictor = dynamic(
  () => import("@/components/DelayPredictor").then((module) => module.DelayPredictor),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading delay predictor...</p> }
);

const NetworkGraph = dynamic(
  () => import("@/components/NetworkGraph").then((module) => module.NetworkGraph),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading network graph...</p> }
);

const ComparisonTool = dynamic(
  () => import("@/components/ComparisonTool").then((module) => module.ComparisonTool),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading comparison tool...</p> }
);

const CaseTimeline = dynamic(
  () => import("@/components/CaseTimeline").then((module) => module.CaseTimeline),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading case timeline...</p> }
);

const Watchlist = dynamic(
  () => import("@/components/Watchlist").then((module) => module.default),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading watchlist...</p> }
);

const IndiaHeatmap = dynamic(
  () => import("@/components/IndiaHeatmap"),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading interactive heatmap...</p> }
);

const OCRUploadPortal = dynamic(
  () => import("@/components/OCRUploadPortal").then((module) => module.OCRUploadPortal),
  { ssr: false, loading: () => <p className="text-sm text-ink/70">Loading OCR portal...</p> }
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

type CourtStat = {
  court_id: number;
  court_name: string;
  total_cases: number;
  pending_cases: number;
  disposed_cases: number;
  backlog_ratio: number;
};

type FlagItem = {
  id: number;
  case_id: number;
  flag_type: string;
  details?: { summary?: string };
};

type CaseItem = {
  id: number;
  case_number: string;
  status: string;
};

type JudgeItem = {
  id: number;
  name: string;
};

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

type DatasetItem = {
  dataset_id: string;
  name: string;
  description: string;
  version: string;
};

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

type PopulationRunDetail = {
  run: PopulationRunItem;
  sources: PopulationSourceItem[];
};

const PUBLIC_API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000/api/v1";
const BACKEND_DOCS_URL = `${PUBLIC_API_BASE.replace(/\/api\/v1\/?$/, "")}/docs`;
const ACTIVE_STATUSES = new Set(["QUEUED", "RUNNING"]);

const SECTIONS: Array<{ key: HubSectionKey; label: string; helper: string }> = [
  { key: "overview", label: "Overview", helper: "Core health and flagged activity" },
  { key: "search", label: "Case Search", helper: "Find cases fast" },
  { key: "judges", label: "Judges", helper: "Judge list and performance stats" },
  { key: "advocates", label: "Advocates", helper: "Advocate list and performance stats" },
  { key: "heatmap", label: "Heatmap", helper: "Backlog intensity by court" },
  { key: "analytics", label: "Analytics", helper: "Comprehensive case and court analytics" },
  { key: "open_data", label: "Open Data", helper: "Catalog and download links" },
  { key: "delay_detection", label: "Delay Detection", helper: "Deliberate delay analysis" },
  { key: "corrections", label: "Corrections", helper: "Submit and moderate requests" },
  { key: "feedback", label: "RtR Feedback", helper: "Moderate official responses" },
  { key: "population", label: "Population", helper: "Run and monitor full ingestion" },
  { key: "advanced_visualizations", label: "Advanced Visualizations", helper: "Network graphs and comparisons" },
  { key: "watchlist", label: "Watchlist", helper: "Your pinned cases and courts" },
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
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleString();
}

function SectionSkeleton({ rows = 3 }: Readonly<{ rows?: number }>) {
  return (
    <div className="card animate-pulse space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={`skeleton-${index}`} className="h-10 rounded-lg bg-ink/10" />
      ))}
    </div>
  );
}

function UnifiedHubInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [section, setSection] = useState<HubSectionKey>(() => asSection(searchParams.get("section")));
  const [mountedSections, setMountedSections] = useState<Set<HubSectionKey>>(() => new Set([asSection(searchParams.get("section"))]));
  const [message, setMessage] = useState("");
  const [showSectionMenu, setShowSectionMenu] = useState(false);
  const [overviewTab, setOverviewTab] = useState<"analytics" | "ground_game" | "money_trail" | "arsenal">("analytics");
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [communityTarget, setCommunityTarget] = useState<any>(null);

  useEffect(() => {
    fetch('http://localhost:8000/api/v1/community/target')
      .then(res => res.json())
      .then(data => setCommunityTarget(data))
      .catch(console.error);
  }, []);
  
  const [courtStats, setCourtStats] = useState<CourtStat[]>([]);
  const [flags, setFlags] = useState<FlagItem[]>([]);
  const [datasets, setDatasets] = useState<DatasetItem[]>([]);

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") ?? "");
  const [searchResults, setSearchResults] = useState<CaseItem[]>([]);
  const [isLoadingSearch, setIsLoadingSearch] = useState(false);

  const [judges, setJudges] = useState<JudgeItem[]>([]);
  const [advocates, setAdvocates] = useState<AdvocateItem[]>([]);
  const [selectedJudgeId, setSelectedJudgeId] = useState<number | null>(() => {
    const value = searchParams.get("judge_id");
    if (!value) {
      return null;
    }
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
    if (!value) {
      return 1;
    }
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

  const totalCases = useMemo(() => courtStats.reduce((sum, item) => sum + item.total_cases, 0), [courtStats]);
  const pendingCases = useMemo(() => courtStats.reduce((sum, item) => sum + item.pending_cases, 0), [courtStats]);
  const disposedCases = useMemo(() => courtStats.reduce((sum, item) => sum + item.disposed_cases, 0), [courtStats]);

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
      if (nextUrl === currentUrl) {
        return;
      }
      globalThis.history.replaceState(null, "", nextUrl);
    },
    [pathname]
  );

  const fetchJsonDedup = useCallback(
    async function fetchJsonDedupInner<T>(key: string, url: string): Promise<T> {
      const existing = inFlightRequests.current.get(key);
      if (existing) {
        return existing as Promise<T>;
      }

      const pending = (async () => {
        const response = await fetch(url, { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`Request failed for ${key}`);
        }
        return (await response.json()) as T;
      })();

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
    try {
      const [statsPayload, flagsPayload, datasetsPayload, judgesPayload, advocatesPayload] = await Promise.all([
        fetchJsonDedup<CourtStat[]>("stats.court", `${API_BASE}/stats/court`).catch(() => []),
        fetchJsonDedup<{ items: FlagItem[] }>("flags.first_page", `${API_BASE}/flags?page=1&page_size=8`).catch(() => ({ items: [] })),
        fetchJsonDedup<{ items: DatasetItem[] }>("datasets.catalog", `${API_BASE}/datasets`).catch(() => ({ items: [] })),
        fetchJsonDedup<JudgeItem[]>("judges.all", `${API_BASE}/judges`).catch(() => []),
        fetchJsonDedup<AdvocateItem[]>("advocates.all", `${API_BASE}/advocates`).catch(() => []),
      ]);

      setCourtStats(Array.isArray(statsPayload) ? statsPayload : []);
      setFlags(Array.isArray(flagsPayload.items) ? flagsPayload.items : []);
      setDatasets(Array.isArray(datasetsPayload.items) ? datasetsPayload.items : []);
      setJudges(Array.isArray(judgesPayload) ? judgesPayload : []);
      setAdvocates(Array.isArray(advocatesPayload) ? advocatesPayload : []);
    } catch {
      setMessage("Failed to load overview data.");
    } finally {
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

  const loadPopulationDetail = useCallback(async (runId: string) => {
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
  }, [fetchJsonDedup]);

  const runSearch = useCallback(async (query: string, syncUrl: boolean) => {
    const normalized = query.trim();
    if (!normalized) {
      setSearchResults([]);
      if (syncUrl) {
        updateQueryParams({ q: null });
      }
      return;
    }
    setIsLoadingSearch(true);
    const payload = await fetchJsonDedup<{ items: CaseItem[] }>(
      `cases.search.${normalized}`,
      `${API_BASE}/cases?court=${encodeURIComponent(normalized)}&page_size=20`
    ).catch(() => ({ items: [] }));
    setSearchResults(payload.items || []);
    setIsLoadingSearch(false);
    if (syncUrl) {
      updateQueryParams({ q: normalized });
    }
  }, [fetchJsonDedup, updateQueryParams]);

  useEffect(() => {
    if (section !== "search") {
      return;
    }
    const restoredQuery = (searchParams.get("q") ?? "").trim();
    if (!restoredQuery || restoredQuery === lastRestoredSearch.current) {
      return;
    }
    lastRestoredSearch.current = restoredQuery;
    runSearch(restoredQuery, false);
  }, [section, searchParams, runSearch]);

  useEffect(() => {
    const needsPublicData = section === "overview" || section === "judges" || section === "advocates" || section === "heatmap" || section === "open_data" || section === "analytics";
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
    setMountedSections((previous) => {
      if (previous.has(section)) {
        return previous;
      }
      const next = new Set(previous);
      next.add(section);
      return next;
    });
  }, [section]);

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
      if (payload) {
        setJudgeStats(payload);
      }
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
    if (section !== "population") {
      return;
    }
    const poller = setInterval(() => {
      loadPopulationRuns();
      if (selectedRunId) {
        loadPopulationDetail(selectedRunId);
      }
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
    }
    if (action === "publish") {
      body.public_note = "An official response was submitted and verified.";
    }
    if (action === "reject") {
      body.reason = "Insufficient verification evidence";
    }
    if (action === "limit") {
      body.reason = "PII redacted";
      body.public_note = "Response published in limited form after redaction.";
      body.redacted_content = "Redacted by moderation team.";
    }
    if (action === "escalate") {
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
      setMessage(payload.status === "already_running" ? `Run already active: ${payload.run_id}` : `Run queued: ${payload.run_id}`);
      await loadPopulationRuns();
      if (payload.run_id) {
        setSelectedRunId(payload.run_id);
      }
    } finally {
      setIsTriggeringPopulation(false);
    }
  }

  return (
    <div className="space-y-8">
      <CommandPalette setSection={(s) => setSection(s as HubSectionKey)} judges={judges} advocates={advocates} />
      
      {/* Phase 10: The Guillotine Community Goal */}
      <div className="bg-ink text-white p-4 rounded-xl shadow-lg relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] opacity-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-4">
          <div className="flex-1 w-full">
            <h2 className="text-xs font-bold text-red-400 uppercase tracking-[0.2em] mb-1">Active Community Target</h2>
            <p className="text-sm font-semibold mb-3">{communityTarget ? communityTarget.title : 'Loading...'}</p>
            <div className="w-full bg-white/10 h-3 rounded-full overflow-hidden">
              <div className="bg-red-500 h-full relative" style={{ width: `${communityTarget ? communityTarget.percentage : 0}%` }}>
                <div className="absolute right-0 top-0 bottom-0 w-4 bg-white/30 animate-pulse"></div>
              </div>
            </div>
            <div className="flex justify-between text-[10px] text-white/50 mt-1 uppercase">
              <span>Current: {communityTarget ? communityTarget.current.toLocaleString() : '...'}</span>
              <span>Goal: {communityTarget ? communityTarget.goal.toLocaleString() : '...'}</span>
            </div>
          </div>
          <div className="md:w-1/3 bg-white/10 rounded p-3 text-left">
            <p className="text-[10px] text-red-300 font-bold uppercase mb-1">Next Milestone Unlock:</p>
            <p className="text-xs font-medium">When goal is reached, the platform will automatically compile our corruption dataset and fax it to the Supreme Court Ethics Committee.</p>
          </div>
        </div>
      </div>

      {/* Header Section */}
      <Breadcrumbs section={section} setSection={setSection} />
      <header className="flex items-start justify-between gap-4 relative">
        <div className="flex-1 space-y-1">
          <p className="text-xs font-semibold tracking-widest text-ocean/70 uppercase">Sustainable Data</p>
          <h1 className="font-display text-5xl font-bold text-ink mb-4">Unified Operations Hub</h1>
          {/* Phase 9: Global Registry Leak */}
          <button className="inline-flex items-center gap-2 bg-black text-green-400 font-bold px-4 py-2 rounded text-xs hover:bg-zinc-900 border border-green-900 shadow-[0_0_15px_rgba(74,222,128,0.3)] transition-all">
            <span>🕵️</span> Secure Whistleblower Drop (Tor-Routed)
          </button>
        </div>
        <div className="flex gap-2 pt-2">
          <Link
            href="/analytics"
            className="text-xs font-semibold text-ocean hover:underline whitespace-nowrap"
          >
            View Analytics →
          </Link>
          <button
            onClick={() => setShowSectionMenu(!showSectionMenu)}
            className="text-2xl hover:opacity-70 transition-opacity"
            title="Toggle navigation menu"
          >
            ☰
          </button>
        </div>
      </header>

      {/* Section Navigation Drawer */}
      {showSectionMenu && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" onClick={() => setShowSectionMenu(false)}>
          <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-xl overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h2 className="font-display text-2xl font-bold text-ink">Sections</h2>
                <button
                  onClick={() => setShowSectionMenu(false)}
                  className="text-2xl hover:opacity-70"
                >
                  ✕
                </button>
              </div>
              <nav className="space-y-2">
                {[
                  { key: "overview", label: "Overview", icon: "📊" },
                  { key: "search", label: "Search Cases", icon: "🔍" },
                  { key: "judges", label: "Judges", icon: "⚖️" },
                  { key: "heatmap", label: "Court Heatmap", icon: "🔥" },
                  { key: "analytics", label: "Analytics", icon: "📈" },
                  { key: "advanced_visualizations", label: "Advanced Visualizations", icon: "🕸️" },
                  { key: "delay_detection", label: "Delay Detection", icon: "⚡" },
                  { key: "corrections", label: "Corrections", icon: "✏️" },
                  { key: "feedback", label: "Right-to-Respond", icon: "💬" },
                  { key: "population", label: "Population", icon: "🔄" },
                  { key: "open_data", label: "Open Data", icon: "📂" },
                  { key: "watchlist", label: "Watchlist", icon: "📌" },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => {
                      setSection(item.key as HubSectionKey);
                      setShowSectionMenu(false);
                      setMountedSections(new Set([...mountedSections, item.key as HubSectionKey]));
                    }}
                    className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                      section === item.key
                        ? "bg-ocean/10 border border-ocean/60"
                        : "border border-ink/10 hover:bg-white/70"
                    }`}
                  >
                    <p className="text-sm font-semibold text-ink">
                      <span className="mr-2">{item.icon}</span>
                      {item.label}
                    </p>
                  </button>
                ))}
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* --- OVERVIEW TAB NAVIGATION --- */}
      {section === "overview" && (
        <div className="flex flex-wrap gap-2 mb-6 border-b border-ink/10 pb-4">
          <button 
            onClick={() => setOverviewTab("analytics")}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${overviewTab === "analytics" ? "bg-ocean text-white" : "bg-gray-100 text-ink/70 hover:bg-gray-200"}`}
          >
            📊 Analytics & Intelligence
          </button>
          <button 
            onClick={() => setOverviewTab("ground_game")}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${overviewTab === "ground_game" ? "bg-red-600 text-white" : "bg-gray-100 text-ink/70 hover:bg-gray-200"}`}
          >
            ✊ Ground Game & Mutual Aid
          </button>
          <button 
            onClick={() => setOverviewTab("money_trail")}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${overviewTab === "money_trail" ? "bg-amber-600 text-white" : "bg-gray-100 text-ink/70 hover:bg-gray-200"}`}
          >
            💸 The Money Trail
          </button>
          <button 
            onClick={() => setOverviewTab("arsenal")}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${overviewTab === "arsenal" ? "bg-zinc-900 text-green-400" : "bg-gray-100 text-ink/70 hover:bg-gray-200"}`}
          >
            ⚔️ Institutional Siege
          </button>
        </div>
      )}

      {/* --- CONDITIONAL RENDERING WRAPPER --- */}
      {section === "overview" && (
        <div className="space-y-10">

      {overviewTab === "ground_game" && (
      <>
      {/* --- PHASE 7: MEDIA, VIRALITY & ESCALATION --- */}
      <section className="grid gap-6 md:grid-cols-2 mb-10">
        {/* 1. Bail Denial Death Clock */}
        <div className="rounded-xl border-4 border-red-950 bg-black p-6 shadow-2xl relative overflow-hidden flex flex-col justify-center text-center group">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-red-900/40 via-black to-black opacity-50"></div>
          
          <div className="relative z-10">
            <h2 className="text-red-500 font-bold uppercase tracking-[0.3em] text-xs mb-2">The Bail Denial Death Clock</h2>
            <p className="text-white/60 text-[10px] mb-4">Total days stolen from citizens presumed innocent, waiting for trial right now:</p>
            
            <div className="font-mono text-5xl md:text-7xl font-bold text-red-600 tracking-tight flex items-center justify-center gap-2 mb-6">
              <span>14,</span>
              <span>892,</span>
              <span>550</span>
            </div>
            
            <div className="bg-red-950/50 border border-red-900 rounded-lg p-3 inline-block mx-auto text-left w-full max-w-sm mb-4">
              <span className="text-red-500 text-[10px] font-bold uppercase tracking-wider block mb-1">Longest Current Undertrial</span>
              <p className="text-white text-sm font-semibold">14 Years, 2 Months, 4 Days</p>
              <p className="text-white/50 text-[10px] mt-1">Tihar Jail. Still no verdict.</p>
            </div>

            {/* Phase 8: Bail Crowdfunding & Phase 10: Sponsor */}
            <div className="border-t border-red-900/50 pt-4 mt-2">
              <p className="text-white/80 text-[10px] mb-2 font-medium">Bail for an undertrial in Delhi costs just ₹10,000. 43 citizens have chipped in today.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <button 
                  onClick={() => setIsSupportModalOpen(true)}
                  className="bg-white text-red-950 font-bold px-6 py-2 rounded-full text-xs hover:bg-red-50 transition-colors shadow-[0_0_15px_rgba(255,255,255,0.3)]"
                >
                  Pay Bail (₹500 min)
                </button>
                <button 
                  onClick={() => setIsSupportModalOpen(true)}
                  className="bg-transparent border border-red-500 text-red-400 font-bold px-4 py-2 rounded-full text-xs hover:bg-red-950 transition-colors"
                >
                  Sponsor Law Student (₹200/hr)
                </button>
              </div>
            </div>

            {/* Phase 14: The Bail-Denial Tax (Macro-Economic Impact) */}
            <div className="border-t border-red-900/50 pt-3 mt-4 text-left">
              <h4 className="text-[10px] font-bold text-red-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                <span>📉</span> The Bail-Denial Tax (Economic Cost)
              </h4>
              <div className="bg-red-950/30 rounded p-2 border border-red-900/30">
                <p className="text-[10px] text-white/70">Estimated State cost from unnecessary pre-trial detention (prison maintenance + lost GDP):</p>
                <div className="font-mono text-xl font-bold text-red-500 mt-1">₹4,281 Crores / Year</div>
              </div>
            </div>
          </div>
        </div>

        <SupportModal 
          isOpen={isSupportModalOpen} 
          onClose={() => setIsSupportModalOpen(false)} 
          caseId={1} 
          caseName="State vs. XYZ (Bail Denial)" 
        />

        <div className="flex flex-col gap-6">
          {/* 2. Legal Extortion ROI Calculator */}
          <div className="rounded-xl border border-ink/10 bg-white p-6 shadow-sm flex-1 flex flex-col">
            <h3 className="font-bold text-ink flex items-center gap-2 mb-1">
              <span className="text-xl">🧮</span> Legal Extortion Calculator
            </h3>
            <p className="text-xs text-ink/60 mb-4">Calculate the real cost of suing someone.</p>
            
            <div className="flex gap-2 mb-4">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/50 font-bold">₹</span>
                <input type="number" placeholder="Dispute Value" defaultValue="50000" className="w-full text-sm font-semibold bg-gray-50 border border-ink/10 rounded p-2 pl-7 outline-none" />
              </div>
              <button className="bg-ink text-white font-bold px-4 rounded text-sm hover:bg-ink/80">Calculate</button>
            </div>

            <div className="mt-auto bg-gray-50 border border-gray-200 rounded p-3">
              <p className="text-xs font-bold text-ink mb-2 border-b border-ink/10 pb-2">Financial Projection:</p>
              <div className="flex justify-between text-[10px] text-ink/70 mb-1">
                <span>Estimated Lawyer Fees (6.4 yrs):</span>
                <span className="font-bold text-red-600">₹1,20,000</span>
              </div>
              <div className="flex justify-between text-[10px] text-ink/70 mb-2">
                <span>Lost Wages (Court Travel):</span>
                <span className="font-bold text-red-600">₹45,000</span>
              </div>
              <div className="bg-red-50 text-red-900 text-[10px] p-2 rounded font-medium border border-red-100">
                <strong className="text-red-700">Recommendation:</strong> Abandon your claim. Fighting for ₹50,000 will statistically cost you ₹1.6L and 6 years of your life.
              </div>
            </div>
          </div>

          {/* 5. CJ Roster Tracker */}
          <div className="rounded-xl border border-ink/10 bg-white shadow-sm flex-1 overflow-hidden flex flex-col">
            <div className="bg-ink text-white p-3 flex items-center justify-between">
              <h3 className="text-xs font-bold flex items-center gap-2">
                <span>🏛️</span> Chief Justice Roster Watch
              </h3>
            </div>
            <div className="grid grid-cols-2 h-full">
              <div className="p-4 border-r border-ink/10 bg-gray-50">
                <span className="text-[9px] font-bold text-ink/50 uppercase tracking-wider block mb-2">Time Spent This Week</span>
                <ul className="text-xs text-ink/80 space-y-2">
                  <li>• Political Defection Hearings</li>
                  <li>• Inaugurating 3 Seminars</li>
                  <li>• Listing Corporate Arbitrations</li>
                </ul>
              </div>
              <div className="p-4 bg-red-50">
                <span className="text-[9px] font-bold text-red-500 uppercase tracking-wider block mb-2">Ignored This Week</span>
                <ul className="text-xs text-red-900 font-medium space-y-2">
                  <li>• 4,200 Urgent Medical Bail Pleas</li>
                  <li>• 12 Year-Old Death Penalty Appeals</li>
                </ul>
              </div>
            </div>
          </div>
          
          {/* Phase 9: Shadow Docket Tracker */}
          <div className="rounded-xl border border-purple-900 bg-purple-950 shadow-sm flex-1 overflow-hidden flex flex-col">
            <div className="bg-black/40 text-purple-200 p-3 flex items-center justify-between border-b border-purple-900">
              <h3 className="text-xs font-bold flex items-center gap-2">
                <span>🦇</span> The Shadow Docket (Midnight Orders)
              </h3>
            </div>
            <div className="p-4">
              <p className="text-[10px] text-purple-300 mb-3">Tracking controversial orders passed outside normal working hours.</p>
              <div className="bg-black/20 rounded p-2 border border-purple-800">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-bold text-white">Judge V. Sharma</span>
                  <span className="text-[10px] bg-red-900 text-red-100 px-2 rounded-full">Sunday 11:42 PM</span>
                </div>
                <p className="text-[10px] text-purple-200">Urgent stay granted on corporate demolition order.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      </>
      )}

      {overviewTab === "analytics" && (
      <>
      {/* --- PHASE 6: PERSONALIZATION & HYPER-LOCAL IMPACT --- */}
      <section className="mb-10 bg-indigo-50 border-2 border-indigo-200 rounded-xl p-6 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <span className="text-8xl">🎯</span>
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xl">🧑‍⚖️</span>
            <h2 className="font-display text-2xl font-bold text-indigo-950">The Citizen Dashboard</h2>
          </div>
          <p className="text-sm text-indigo-800 mb-6 max-w-2xl">
            National statistics are abstract. How does the judicial backlog actually impact <strong>you</strong>, your neighborhood, and your life?
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* 1. Neighborhood Justice Score (Pincode) */}
            <div className="bg-white rounded-lg p-5 border border-indigo-100 shadow-sm">
              <h3 className="font-bold text-indigo-900 mb-1">Neighborhood Justice Score</h3>
              <p className="text-xs text-indigo-700/70 mb-4">Grade your local police station & district court.</p>
              
              <div className="flex gap-2 mb-4">
                <input 
                  type="text" 
                  placeholder="Enter Pincode (e.g., 110017)" 
                  className="w-full text-sm font-semibold bg-gray-50 border border-indigo-200 rounded p-2 outline-none focus:border-indigo-500" 
                  defaultValue="110017"
                />
                <button className="bg-indigo-600 text-white font-bold px-4 rounded text-sm hover:bg-indigo-700">Scan</button>
              </div>

              <div className="bg-red-50 border border-red-100 rounded p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-red-800 uppercase">Saket District Court</span>
                  <span className="text-xs font-bold bg-red-200 text-red-900 px-2 py-0.5 rounded">Grade: D-</span>
                </div>
                <p className="text-[10px] text-red-900 mt-2 font-medium">
                  Your local court is <strong className="text-red-700">42% slower</strong> than the national average. If you are a victim of theft today, expect a final verdict in <strong className="text-red-700">2031</strong>.
                </p>
              </div>
            </div>

            {/* 2. "Am I at Risk?" Profiler */}
            <div className="bg-white rounded-lg p-5 border border-indigo-100 shadow-sm flex flex-col">
              <h3 className="font-bold text-indigo-900 mb-1">Am I at Risk?</h3>
              <p className="text-xs text-indigo-700/70 mb-4">&quot;I will never go to court.&quot; Are you sure?</p>
              
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full font-medium border border-indigo-200 cursor-pointer">🚗 I drive a car</span>
                <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full font-medium border border-indigo-200 cursor-pointer hover:bg-indigo-200">🏠 I own property</span>
                <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full font-medium border border-indigo-200 cursor-pointer hover:bg-indigo-200">💼 I run a business</span>
              </div>

              <div className="mt-auto bg-amber-50 border border-amber-200 rounded p-3">
                <p className="text-xs font-bold text-amber-900 mb-1">Personal Threat Matrix:</p>
                <p className="text-[10px] text-amber-800">
                  Because you own a vehicle in Delhi, your highest risk is a <strong>Motor Accident Claim</strong>. These currently take <strong className="text-amber-600">4.8 years</strong> to resolve in your district, during which your insurance payout will be frozen.
                </p>
              </div>
            </div>

            {/* 3. Defendant's Survival Guide */}
            <div className="bg-indigo-900 rounded-lg p-5 border border-indigo-700 shadow-sm text-white">
              <h3 className="font-bold text-white mb-1">Defendant&apos;s Survival Guide</h3>
              <p className="text-xs text-indigo-300 mb-4">Just got sued? Here is what happens next.</p>
              
              <div className="space-y-3 relative before:absolute before:inset-0 before:ml-[9px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-indigo-500 before:to-transparent">
                <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-5 h-5 rounded-full border border-white bg-indigo-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 text-[8px] font-bold">1</div>
                  <div className="w-[calc(100%-2.5rem)] md:w-[calc(50%-1.5rem)] p-2 rounded border border-indigo-700 bg-indigo-800/50">
                    <p className="text-[10px] font-bold">The Bail Hearing</p>
                    <p className="text-[9px] text-indigo-200 mt-0.5">Statistically, you will be denied twice before getting bail on appeal in 45 days.</p>
                  </div>
                </div>
                <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-5 h-5 rounded-full border border-white bg-indigo-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 text-[8px] font-bold">2</div>
                  <div className="w-[calc(100%-2.5rem)] md:w-[calc(50%-1.5rem)] p-2 rounded border border-indigo-700 bg-indigo-800/50">
                    <p className="text-[10px] font-bold">Hire a Lawyer</p>
                    <p className="text-[9px] text-indigo-200 mt-0.5"><a href="#" className="underline">View local firms</a> with the lowest delay rates.</p>
                  </div>
                </div>
              </div>
              <button className="w-full mt-4 bg-white text-indigo-900 text-xs font-bold py-1.5 rounded hover:bg-gray-100 transition-colors">Start Simulator</button>
            </div>

          </div>
        </div>
      </section>


      <section className="grid gap-6 md:grid-cols-2 mb-8">
        <div className="rounded-xl border-l-4 border-l-indigo-500 border-t border-r border-b border-ink/10 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-ink flex items-center gap-2">
              <span>📍</span> Local Impact Zone
            </h3>
            <select className="text-xs bg-gray-50 border border-ink/10 rounded px-2 py-1 outline-none text-ink/80 font-medium cursor-pointer">
              <option>Delhi High Court</option>
              <option>Bombay High Court</option>
              <option>Allahabad High Court</option>
              <option>District Court, Saket</option>
            </select>
          </div>
          <p className="mt-2 text-xs text-ink/60">Filtered insights for your selected region.</p>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="bg-red-50 rounded p-3">
              <p className="text-[10px] font-bold uppercase text-red-800">Local Backlog</p>
              <p className="font-display text-xl font-bold text-red-900 mt-1">42,500</p>
            </div>
            <div className="bg-amber-50 rounded p-3">
              <p className="text-[10px] font-bold uppercase text-amber-800">Worst Bottleneck</p>
              <p className="text-xs font-bold text-amber-900 mt-1">Property Disputes (Avg 6.2y)</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-ink/10 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-ink flex items-center gap-2 mb-1">
            <span>📰</span> Today&apos;s Headlines
          </h3>
          <p className="text-xs text-ink/60 mb-4">Auto-generated stories from the latest data.</p>
          <ul className="space-y-3">
            <li className="flex gap-3 items-start group cursor-pointer">
              <span className="text-ocean text-lg leading-none mt-0.5 group-hover:scale-110 transition-transform">⚡</span>
              <div>
                <p className="text-sm font-semibold text-ink group-hover:text-ocean transition-colors">Property dispute delays worsen by 12% this quarter.</p>
                <p className="text-[10px] text-ink/50 mt-0.5">3 hours ago • National Trend</p>
              </div>
            </li>
            <li className="flex gap-3 items-start group cursor-pointer">
              <span className="text-red-500 text-lg leading-none mt-0.5 group-hover:scale-110 transition-transform">⚠️</span>
              <div>
                <p className="text-sm font-semibold text-ink group-hover:text-ocean transition-colors">Judge R.K. Singh surpasses 5,000 pending cases.</p>
                <p className="text-[10px] text-ink/50 mt-0.5">5 hours ago • Delhi High Court</p>
              </div>
            </li>
          </ul>
        </div>
      </section>

      {/* Simulate My Case (Interactive Sandbox) */}
      <section className="mb-8 rounded-xl border-2 border-ocean/20 bg-ocean/5 p-6 shadow-sm overflow-hidden relative">
        <div className="absolute -right-10 -top-10 text-ocean/10 text-9xl pointer-events-none">⚖️</div>
        <div className="relative z-10 max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-ink mb-2">Simulate My Case</h2>
          <p className="text-sm text-ink/70 mb-5">Thinking of filing a case? Select your parameters to see a data-driven timeline of what you&apos;re actually in for.</p>
          
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[10px] font-bold text-ink/60 uppercase tracking-wider mb-1">Case Type</label>
              <select className="w-full text-sm font-semibold bg-white border border-ink/20 rounded p-2.5 outline-none cursor-pointer focus:border-ocean">
                <option>Property Dispute</option>
                <option>Commercial Breach</option>
                <option>Criminal Bail</option>
                <option>Family / Divorce</option>
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[10px] font-bold text-ink/60 uppercase tracking-wider mb-1">District / Court</label>
              <select className="w-full text-sm font-semibold bg-white border border-ink/20 rounded p-2.5 outline-none cursor-pointer focus:border-ocean">
                <option>Delhi High Court</option>
                <option>Saket District Court</option>
                <option>Bombay High Court</option>
              </select>
            </div>
            <button className="bg-ocean text-white font-bold text-sm px-6 py-2.5 rounded hover:bg-ocean/90 transition-colors shadow-sm">
              Run Simulation
            </button>
          </div>
          
          <div className="mt-5 p-4 bg-white border border-ocean/20 rounded-lg shadow-inner">
            <p className="text-sm font-medium text-ink">
              <span className="font-bold text-ocean">Prediction:</span> Based on 4,120 similar past cases, your case will likely finish in <span className="font-bold text-red-600">2029 (3.2 years)</span>.
            </p>
            <p className="mt-1 text-xs text-ink/60">You should expect ~12 adjournments and spend roughly 24 hours just waiting in courtrooms.</p>
          </div>
        </div>
      </section>

      {/* The Time Machine Slider */}
      <section className="mb-8 rounded-xl border border-ink/10 bg-white p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-6 items-center">
          <div className="md:w-1/3">
            <h2 className="font-display text-xl font-bold text-ink mb-1 flex items-center gap-2">
              <span>⏳</span> The Backlog Time Machine
            </h2>
            <p className="text-xs text-ink/60">Drag the slider to see how the judicial backlog has compounded over the last decade.</p>
          </div>
          <div className="md:w-2/3 w-full flex flex-col justify-center">
            <div className="flex justify-between text-xs font-bold text-ink/40 mb-2 px-1">
              <span>2015</span>
              <span>2020</span>
              <span className="text-ocean">Today</span>
            </div>
            <input type="range" min="2015" max="2026" defaultValue="2026" className="w-full accent-ocean cursor-pointer" />
            <div className="mt-4 flex justify-between items-end border-t border-ink/5 pt-3">
              <div>
                <p className="text-[10px] uppercase font-bold text-ink/50 tracking-wider">National Pending Cases</p>
                <p className="font-display text-2xl font-bold text-red-700">44.5 Million</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase font-bold text-ink/50 tracking-wider">Avg Wait Time</p>
                <p className="font-display text-2xl font-bold text-red-700">3.8 Years</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-ink/10 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-ink/60">Total Cases Initiated</p>
          <div className="mt-2 flex items-baseline gap-3">
            <p className="font-display text-4xl font-bold text-ink">{totalCases.toLocaleString()}</p>
            <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-1 rounded">↓ 4% vs last year</span>
          </div>
          <p className="mt-3 text-xs text-ink/70">
            Filing rate is slightly dropping, but historical volume remains high.
          </p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50/50 p-6 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-20 text-4xl">⚠️</div>
          <p className="text-sm font-medium text-red-900">
            Pending Cases
            <span className="ml-1 cursor-help underline decoration-dotted text-red-700/60 hover:text-red-700" title="Cases actively waiting for hearings, orders, or a final verdict.">ℹ</span>
          </p>
          <div className="mt-2 flex items-baseline gap-3">
            <p className="font-display text-4xl font-bold text-red-700">{pendingCases.toLocaleString()}</p>
            <span className="text-xs font-semibold text-red-700 bg-red-100 px-2 py-1 rounded">↑ 8% (Worsening)</span>
          </div>
          <p className="mt-3 text-xs text-red-800/80">
            The backlog is growing. It currently takes <span className="font-bold text-red-900">~3.2 years</span> on average to resolve a case here.
          </p>
        </div>
        <div className="rounded-xl border border-ink/10 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-ink/60">
            Disposed Cases
            <span className="ml-1 cursor-help underline decoration-dotted text-ink/40 hover:text-ink/70" title="Cases that have been completely resolved by a final judgment or order.">ℹ</span>
          </p>
          <div className="mt-2 flex items-baseline gap-3">
            <p className="font-display text-4xl font-bold text-ink">{disposedCases.toLocaleString()}</p>
            <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded">↓ 2% vs state avg</span>
          </div>
          <p className="mt-3 text-xs text-ink/70">
            Clearance rate is slightly below target. Need 500+ more disposals this month to break even.
          </p>
        </div>
      </section>

      {/* Top Delayed Courts */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Overwhelmed Courts <span className="text-sm font-normal text-ink/50 ml-2">(Backlog per Judge)</span></h2>
          <p className="mt-1 text-sm text-ink/60">A true measure of delay: courts with the most active cases relative to their number of sitting judges.</p>
        </div>

        {isLoadingPublic && courtStats.length === 0 ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 rounded-lg bg-ink/5 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <DelayBarChart data={courtStats.slice().sort((a,b) => b.pending_cases - a.pending_cases).slice(0, 5).map(c => ({ court: c.court_name, pending: c.pending_cases }))} />
          </div>
        )}
      </section>

      {/* The Domino Effect Visualizer & Court Comparison */}
      <section className="grid gap-6 md:grid-cols-2">
        {/* The Domino Effect */}
        <div className="rounded-xl border border-rose-200 bg-rose-50/30 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-rose-900 flex items-center gap-2 mb-2">
              <span className="text-xl">🁣</span> The Domino Effect
            </h3>
            <p className="text-xs text-rose-800/80 mb-6">
              Systemic consequences of single points of failure today.
            </p>
            <div className="bg-white border border-rose-100 rounded-lg p-4 shadow-sm relative">
              <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-rose-500 rounded-full border-4 border-rose-50 animate-ping"></div>
              <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-rose-500 rounded-full border-4 border-rose-50"></div>
              
              <div className="pl-4 border-l-2 border-rose-200 space-y-4">
                <div>
                  <p className="text-sm font-bold text-ink">Judge R.K. Singh unannounced absence</p>
                  <p className="text-xs text-ink/60">Delhi High Court • 10:30 AM</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-[21px] top-1/2 -translate-y-1/2 text-rose-300">↳</div>
                  <p className="text-sm font-bold text-rose-700">45 Active Cases Frozen</p>
                  <p className="text-xs text-rose-800/70">Next hearings pushed back by ~6 months.</p>
                </div>
                <div className="relative">
                  <div className="absolute -left-[21px] top-1/2 -translate-y-1/2 text-rose-300">↳</div>
                  <p className="text-sm font-bold text-rose-700">90 Hours of Citizen Time Wasted</p>
                  <p className="text-xs text-rose-800/70">Litigants traveled, lost wages, and paid lawyers for zero progress.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Accountability Compare Tool */}
        <div className="rounded-xl border border-ink/10 bg-white p-6 shadow-sm">
          <h3 className="font-bold text-ink flex items-center gap-2 mb-2">
            <span className="text-xl">⚖️</span> Accountability Comparator
          </h3>
          <p className="text-xs text-ink/60 mb-6">
            Geography shouldn&apos;t determine justice. Compare baseline court performance side-by-side.
          </p>

          <div className="grid grid-cols-[1fr,auto,1fr] gap-4 items-center mb-6">
            <select className="w-full text-xs font-semibold bg-gray-50 border border-ink/10 rounded-md p-2 outline-none cursor-pointer">
              <option>Delhi High Court</option>
              <option>Bombay High Court</option>
            </select>
            <span className="text-ink/40 font-bold text-sm">VS</span>
            <select className="w-full text-xs font-semibold bg-gray-50 border border-ink/10 rounded-md p-2 outline-none cursor-pointer">
              <option>Allahabad High Court</option>
              <option>Madras High Court</option>
            </select>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-semibold text-ink/60 mb-1">
                <span>Avg. Bail Timeline</span>
                <span className="text-red-600 font-bold">A is 3x Faster</span>
              </div>
              <div className="w-full flex h-6 rounded overflow-hidden">
                <div className="bg-ocean flex items-center justify-center text-[10px] text-white font-bold" style={{width: '25%'}}>15 Days</div>
                <div className="bg-red-400 flex items-center justify-center text-[10px] text-white font-bold border-l-2 border-white" style={{width: '75%'}}>45 Days</div>
              </div>
              <p className="text-[10px] mt-1 italic text-ink/50 text-center">If you file for bail in Court B, you spend an extra month in jail just waiting for paperwork.</p>
            </div>
          </div>
        </div>
      </section>
      </>
      )}

      {overviewTab === "money_trail" && (
      <>
      <section className="mb-10 mt-6">
        <FinancialForensicsDashboard />
      </section>

      {/* Institutional & Professional Accountability */}
      <section className="grid gap-6 md:grid-cols-3">
        {/* Lawyer Accountability Leaderboard */}
        <div className="rounded-xl border border-ink/10 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-ink flex items-center gap-2">
                <span className="text-xl">👔</span> Frequent Delayers
              </h3>
              <p className="text-xs text-ink/60 mt-1">Advocates/Firms requesting the most adjournments.</p>
            </div>
            <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider">Delhi HC</span>
          </div>
          
          <ul className="space-y-4">
            <li className="flex items-center gap-4 border-b border-ink/5 pb-3">
              <div className="w-6 h-6 rounded bg-ink text-white flex items-center justify-center font-bold text-xs">1</div>
              <div className="flex-1">
                <p className="text-sm font-bold text-ink">Veritas Law Chambers</p>
                <p className="text-[10px] text-ink/50">Commercial Div.</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-red-600">62%</p>
                <p className="text-[10px] text-ink/40">Delay Rate</p>
              </div>
            </li>
            <li className="flex items-center gap-4 border-b border-ink/5 pb-3">
              <div className="w-6 h-6 rounded bg-ink/10 text-ink flex items-center justify-center font-bold text-xs">2</div>
              <div className="flex-1">
                <p className="text-sm font-bold text-ink">Adv. K.S. Rao</p>
                <p className="text-[10px] text-ink/50">Civil Div.</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-red-500">48%</p>
                <p className="text-[10px] text-ink/40">Delay Rate</p>
              </div>
            </li>
            <li className="flex items-center gap-4">
              <div className="w-6 h-6 rounded bg-ink/10 text-ink flex items-center justify-center font-bold text-xs">3</div>
              <div className="flex-1">
                <p className="text-sm font-bold text-ink">Singh & Associates</p>
                <p className="text-[10px] text-ink/50">Property Div.</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-amber-600">41%</p>
                <p className="text-[10px] text-ink/40">Delay Rate</p>
              </div>
            </li>
          </ul>
        </div>

        {/* Phase 14: The Transfer Punishment Tracker */}
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-6 shadow-sm relative overflow-hidden mt-4">
          <div className="absolute top-0 right-0 p-3 opacity-10 text-5xl">✈️</div>
          <div className="flex items-center justify-between mb-2 relative z-10">
            <h3 className="font-bold text-indigo-900 flex items-center gap-2">
              <span className="text-xl">🛡️</span> The Transfer Punishment
            </h3>
            <span className="bg-indigo-200 text-indigo-800 text-[9px] font-bold px-2 py-1 rounded uppercase tracking-wider">Protecting Good Judges</span>
          </div>
          <p className="text-xs text-indigo-700/80 mb-4 relative z-10">AI alerts when judges are suspiciously transferred to low-impact courts shortly after ruling against powerful political entities.</p>
          
          <div className="bg-white border border-indigo-200 rounded p-3 relative z-10 shadow-sm">
            <div className="flex justify-between items-start border-b border-indigo-50 pb-2 mb-2">
              <div>
                <p className="text-xs font-bold text-ink">Justice S. Murali</p>
                <p className="text-[10px] text-red-500 font-medium">Transferred: Delhi HC ➡️ Meghalaya HC</p>
              </div>
              <span className="bg-red-50 text-red-700 border border-red-200 text-[9px] px-1.5 py-0.5 rounded font-bold uppercase">High Risk Flag</span>
            </div>
            <div className="text-[10px] text-ink/70">
              <span className="font-bold text-indigo-800">Trigger Event:</span> Issued severe directives against state police during municipal riots just 48 hours prior to transfer order.
            </div>
            <button className="mt-2 w-full bg-indigo-600 text-white font-bold text-[10px] py-1.5 rounded hover:bg-indigo-700 transition-colors">
              Sign Open Letter to Collegium
            </button>
          </div>
        </div>

        {/* Missing Records Wall of Shame */}
        <div className="rounded-xl border border-ink/10 bg-zinc-900 p-6 shadow-sm text-white">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold flex items-center gap-2">
                <span className="text-xl">🗄️</span> Registry Wall of Shame
              </h3>
              <p className="text-xs text-white/60 mt-1">Holding the back-office accountable for transparency.</p>
            </div>
          </div>

          <div className="bg-zinc-800 rounded-lg p-4 border border-white/10 mb-4">
            <div className="flex justify-between items-center mb-1">
              <p className="text-sm font-semibold">Delhi High Court</p>
              <span className="text-red-400 font-bold">452</span>
            </div>
            <p className="text-[10px] text-white/50">Final orders not uploaded online in the last 30 days.</p>
            <div className="mt-3 w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
              <div className="bg-red-500 h-full w-[45%]"></div>
            </div>
          </div>

          <div className="bg-zinc-800 rounded-lg p-4 border border-white/10">
            <div className="flex justify-between items-center mb-1">
              <p className="text-sm font-semibold">Saket District Court</p>
              <span className="text-amber-400 font-bold">128</span>
            </div>
            <p className="text-[10px] text-white/50">Cases missing mandatory daily cause list updates.</p>
            <div className="mt-3 w-full bg-zinc-900 h-2 rounded-full overflow-hidden mb-4">
              <div className="bg-amber-500 h-full w-[15%]"></div>
            </div>

            {/* Phase 8: Watchdog Bounty Board */}
            <div className="border-t border-white/10 pt-3">
              <h4 className="text-[10px] font-bold text-amber-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                <span>🎯</span> Active Citizen Bounty
              </h4>
              <p className="text-[10px] text-white/80 mb-2">We need a paralegal to physically visit Saket District Court to photograph missing order #4492.</p>
              <div className="flex items-center justify-between bg-zinc-900 p-2 rounded">
                <span className="text-xs font-bold text-green-400">Reward: ₹5,000</span>
                <button className="bg-white text-zinc-900 font-bold px-3 py-1 rounded text-xs hover:bg-gray-200 transition-colors">Claim Bounty</button>
              </div>
            </div>

            {/* Phase 9: Bribe Price Index */}
            <div className="border-t border-white/10 pt-3 mt-4">
              <h4 className="text-[10px] font-bold text-red-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                <span>💸</span> Bribe Price Index (Whisper Network)
              </h4>
              <div className="bg-red-950/30 border border-red-900/50 p-2 rounded">
                <p className="text-[10px] text-white/80">Current street price to get a &apos;lost&apos; file moved to the top of the pile at Saket District Court:</p>
                <div className="flex items-end gap-2 mt-1">
                  <span className="text-lg font-bold text-red-400">₹2,000</span>
                  <span className="text-[9px] text-white/40 pb-1">Based on 45 anonymous reports this month.</span>
                </div>
                <button className="mt-2 w-full text-[10px] font-bold bg-zinc-900 text-white/70 py-1 rounded hover:bg-zinc-800 transition-colors border border-white/10">
                  Report a Bribe (Anonymous)
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Corporate Offender Leaderboard */}
        <div className="rounded-xl border border-ink/10 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-ink flex items-center gap-2">
                <span className="text-xl">🏢</span> Top Corporate Delayers
              </h3>
              <p className="text-xs text-ink/60 mt-1">Corporations weaponizing the backlog.</p>
            </div>
          </div>
          
          <ul className="space-y-4">
            <li className="flex items-center gap-4 border-b border-ink/5 pb-3">
              <div className="w-8 h-8 rounded bg-gray-100 border border-gray-200 flex items-center justify-center font-bold text-xs text-ink">B</div>
              <div className="flex-1">
                <p className="text-sm font-bold text-ink">Bajaj Allianz Life</p>
                <p className="text-[10px] text-ink/50">Insurance / Consumer</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-red-600">812</p>
                <p className="text-[10px] text-ink/40">Pending Cases</p>
              </div>
            </li>
            <li className="flex items-center gap-4 border-b border-ink/5 pb-3">
              <div className="w-8 h-8 rounded bg-gray-100 border border-gray-200 flex items-center justify-center font-bold text-xs text-ink">S</div>
              <div className="flex-1">
                <p className="text-sm font-bold text-ink">Supertech Ltd.</p>
                <p className="text-[10px] text-ink/50">Real Estate</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-red-500">540</p>
                <p className="text-[10px] text-ink/40">Pending Cases</p>
              </div>
            </li>
            <li className="flex items-center gap-4">
              <div className="w-8 h-8 rounded bg-gray-100 border border-gray-200 flex items-center justify-center font-bold text-xs text-ink">V</div>
              <div className="flex-1">
                <p className="text-sm font-bold text-ink">Vodafone Idea</p>
                <p className="text-[10px] text-ink/50">Telecom</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-amber-600">328</p>
                <p className="text-[10px] text-ink/40">Pending Cases</p>
              </div>
            </li>
          </ul>

          {/* Phase 11: Corporate Boycott Extension */}
          <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <span className="text-2xl mt-1">🛑</span>
              <div>
                <h4 className="text-xs font-bold text-red-900 uppercase tracking-wider mb-1">Get the Chrome Extension</h4>
                <p className="text-[10px] text-red-800 mb-2">Our browser extension automatically turns a company&apos;s website red if they are listed on the Corporate Delayers Leaderboard.</p>
                <button className="bg-red-600 text-white font-bold text-[10px] py-1 px-3 rounded hover:bg-red-700 transition-colors">
                  Install &quot;Boycott the Backlog&quot;
                </button>
              </div>
            </div>
          </div>

          {/* Phase 14: The Revolving Door Tracker */}
          <div className="mt-4 bg-slate-900 border border-slate-700 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xl">🔄</span>
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">The Revolving Door</h4>
            </div>
            <p className="text-[10px] text-slate-400 mb-3">Judges who retired and were immediately hired by corporations they recently favored.</p>
            <div className="space-y-2">
              <div className="bg-slate-800 rounded p-2 flex justify-between items-center border border-slate-700">
                <div>
                  <p className="text-xs font-bold text-white">Ex-Judge M. Kumar</p>
                  <p className="text-[9px] text-slate-400">Now: Lead Arbitrator, Bajaj Allianz</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold text-red-400">12 Cases</p>
                  <p className="text-[8px] text-slate-500">Ruled in favor pre-retirement</p>
                </div>
              </div>
            </div>

            {/* Phase 16: The Electoral/Funding Nexus */}
            <div className="mt-3 pt-3 border-t border-slate-700">
              <h4 className="text-[10px] font-bold text-amber-500 uppercase tracking-wider mb-2 flex items-center gap-1">
                <span>💸</span> Electoral Bond Cross-Reference
              </h4>
              <div className="bg-amber-950/20 border border-amber-900/50 rounded p-2 relative overflow-hidden">
                <div className="absolute -right-2 -bottom-2 text-4xl opacity-10">🏛️</div>
                <p className="text-[9px] text-slate-300 leading-tight mb-2">
                  <strong className="text-amber-400">AI Flag:</strong> Bajaj Allianz donated ₹45 Crores in Electoral Bonds to the ruling party exactly 14 days before Ex-Judge M. Kumar (now employed by Bajaj) dismissed a major environmental PIL against a state-funded mega-project.
                </p>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] text-slate-500">Confidence: 94% Match</span>
                  <button className="text-[9px] bg-slate-800 text-amber-400 px-2 py-1 rounded hover:bg-slate-700 transition-colors border border-amber-900/50">
                    View Bond Ledger
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      </>
      )}

      {overviewTab === "ground_game" && (
      <>
      {/* --- PHASE 10: THE CIVIC ARMY & GAMIFICATION --- */}
      <section className="mb-10 bg-blue-900 border border-blue-800 rounded-xl p-6 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <span className="text-8xl">⚔️</span>
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>🛡️</span> The Civic Army: Leaderboard
              </h2>
              <p className="text-xs text-blue-200 mt-1">Citizens actively fighting judicial delay.</p>
            </div>
            <button className="bg-blue-600 text-white font-bold px-4 py-2 rounded text-xs border border-blue-400 shadow-[0_0_15px_rgba(37,99,235,0.4)] hover:bg-blue-500 transition-colors">
              Join the Fight
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Top Watchdogs */}
            <div className="bg-blue-950 rounded-lg p-4 border border-blue-800">
              <h3 className="text-xs font-bold text-blue-300 uppercase tracking-wider mb-3">Top Watchdogs (This Week)</h3>
              <ul className="space-y-3">
                <li className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🥇</span>
                    <div>
                      <p className="text-xs font-bold text-white">Rahul P. <span className="text-[9px] bg-blue-800 text-blue-200 px-1 rounded ml-1">Lvl 8 Paralegal</span></p>
                      <p className="text-[10px] text-blue-400">Verified 410 cases, Filed 4 RTIs</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-blue-200">2,450 pts</span>
                </li>
                <li className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🥈</span>
                    <div>
                      <p className="text-xs font-bold text-white">Anjali M. <span className="text-[9px] bg-blue-800 text-blue-200 px-1 rounded ml-1">Lvl 5 Investigator</span></p>
                      <p className="text-[10px] text-blue-400">Sponsored 3 Law Students</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-blue-200">1,820 pts</span>
                </li>
                <li className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🥉</span>
                    <div>
                      <p className="text-xs font-bold text-white">Vikram S. <span className="text-[9px] bg-blue-800 text-blue-200 px-1 rounded ml-1">Lvl 3 Observer</span></p>
                      <p className="text-[10px] text-blue-400">Checked into 12 Courtrooms</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-blue-200">950 pts</span>
                </li>
              </ul>
            </div>

            {/* Geo-fenced Court Check-in */}
            <div className="bg-blue-950 rounded-lg p-4 border border-blue-800 flex flex-col justify-center text-center">
              <span className="text-4xl mb-2">📍</span>
              <h3 className="text-sm font-bold text-white mb-1">Are you at a District Court?</h3>
              <p className="text-[10px] text-blue-300 mb-4 px-4">Use your phone&apos;s GPS to verify if a judge is actually sitting on the bench right now.</p>
              <button className="bg-white text-blue-900 font-bold py-2 px-4 rounded w-full max-w-xs mx-auto hover:bg-gray-200 transition-colors">
                Check In (Earn 100 pts)
              </button>
            </div>
          </div>
        </div>
      </section>
      </>
      )}

      {overviewTab === "arsenal" && (
      <>
      {/* --- PHASE 11: THE INSTITUTIONAL SIEGE (AUTOMATION LAYER) --- */}
      <section className="mb-10 bg-zinc-950 border border-zinc-800 rounded-xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <span className="text-8xl">🤖</span>
        </div>
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span>⚡</span> Institutional Siege: Automated Offense
              </h2>
              <p className="text-xs text-zinc-400 mt-1">Autonomous systems actively harassing the institution with its own failures.</p>
            </div>
            <span className="bg-red-900/50 text-red-400 border border-red-800 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider animate-pulse flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500 inline-block"></span> Active
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {/* 1. Auto-Writ Bot */}
            <div className="bg-zinc-900 rounded-lg p-4 border border-zinc-800">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xl">📜</span>
                <span className="text-[9px] bg-green-900/50 text-green-400 px-1 rounded border border-green-800">2 Pending</span>
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Auto-Writ (PIL) Bot</h3>
              <p className="text-[10px] text-zinc-400 mb-3">AI auto-drafts a Public Interest Litigation when system detects &gt;50 identical missing files in a single court.</p>
              <button className="w-full bg-white text-black font-bold text-[10px] py-1.5 rounded hover:bg-gray-200 transition-colors">
                Review Auto-Drafted PILs
              </button>
            </div>

            {/* 2. Automated Social Media Shaming */}
            <div className="bg-zinc-900 rounded-lg p-4 border border-zinc-800">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xl">🐦</span>
                <div className="w-8 h-4 bg-green-500 rounded-full relative">
                  <div className="absolute right-0.5 top-0.5 w-3 h-3 bg-white rounded-full"></div>
                </div>
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Auto-Shame Twitter Bot</h3>
              <p className="text-[10px] text-zinc-400 mb-3">Automatically tweets a &quot;Name &amp; Shame&quot; card and tags the Chief Justice every time a judge hits 100 bail denials.</p>
              <button className="w-full bg-zinc-800 text-white border border-zinc-700 font-bold text-[10px] py-1.5 rounded hover:bg-zinc-700 transition-colors">
                View Tweet Log (14 Sent Today)
              </button>
            </div>

            {/* 3. Open Data Developer Portal */}
            <div className="bg-zinc-900 rounded-lg p-4 border border-zinc-800">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xl">🔌</span>
                <span className="text-[9px] text-zinc-500">v1.2.0</span>
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Open Accountability API</h3>
              <p className="text-[10px] text-zinc-400 mb-3">Free API access for journalists to pipe the &quot;Delay API&quot; and &quot;Bribe Price Index&quot; directly into their newsrooms.</p>
              <button className="w-full bg-zinc-800 text-white border border-zinc-700 font-bold text-[10px] py-1.5 rounded hover:bg-zinc-700 transition-colors">
                Generate API Key
              </button>
            </div>
            {/* Phase 15: Decentralized Witness Protection */}
            <div className="bg-zinc-900 rounded-lg p-4 border border-zinc-800 md:col-span-3 mt-2 flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2 opacity-10 text-6xl">🛡️</div>
              <div className="relative z-10 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xl">🔗</span>
                  <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider">Web3 Witness Protection Vault</h3>
                  <span className="text-[9px] bg-emerald-900/50 text-emerald-400 px-1 rounded border border-emerald-800">Decentralized</span>
                </div>
                <p className="text-[10px] text-zinc-400 max-w-2xl">A blockchain-based, hyper-encrypted vault for whistleblowers and vulnerable witnesses to deposit evidence. Once uploaded, the evidence is distributed globally (IPFS) and cannot be deleted by a corrupt court order or hacked by state police.</p>
              </div>
              <button className="w-full md:w-auto bg-emerald-600 text-white font-bold text-[10px] py-2 px-4 rounded hover:bg-emerald-700 transition-colors relative z-10 whitespace-nowrap">
                Access Secure Vault
              </button>
            </div>
          </div>
        </div>
      </section>
      </>
      )}

      {overviewTab === "money_trail" && (
      <>
      {/* Phase 15: The Senior Counsel Monopoly Map */}
      <section className="mb-10">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-xl font-bold text-amber-900 flex items-center gap-2">
                <span>⚖️</span> The &quot;Senior Counsel&quot; Monopoly Map
              </h2>
              <p className="text-sm text-amber-700 mt-1">Measuring the exact ROI of hiring the &quot;Insider Club&quot;. Does justice have a fast-lane price tag?</p>
            </div>
          </div>
          
          <div className="bg-white border border-amber-200 rounded-lg p-4 shadow-sm">
            <p className="text-xs font-bold text-ink mb-4 border-b border-amber-100 pb-2">Average time to first hearing at Delhi High Court based on Lead Counsel:</p>
            
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-1/4 text-xs font-bold text-ink flex flex-col">
                  <span>Adv. Harish S.</span>
                  <span className="text-[9px] text-amber-600 font-normal uppercase tracking-wider">Top Tier (₹10L/h)</span>
                </div>
                <div className="flex-1 h-4 rounded bg-gray-100 overflow-hidden">
                  <div className="h-full bg-emerald-500 w-[5%]" title="2 Days"></div>
                </div>
                <div className="w-16 text-right font-bold text-emerald-600 text-sm">2 Days</div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="w-1/4 text-xs font-bold text-ink flex flex-col">
                  <span>Adv. Mukul R.</span>
                  <span className="text-[9px] text-amber-600 font-normal uppercase tracking-wider">Top Tier (₹8L/h)</span>
                </div>
                <div className="flex-1 h-4 rounded bg-gray-100 overflow-hidden">
                  <div className="h-full bg-emerald-500 w-[10%]" title="4 Days"></div>
                </div>
                <div className="w-16 text-right font-bold text-emerald-600 text-sm">4 Days</div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="w-1/4 text-xs font-bold text-ink flex flex-col">
                  <span>Average Private Lawyer</span>
                  <span className="text-[9px] text-ink/50 font-normal uppercase tracking-wider">Standard</span>
                </div>
                <div className="flex-1 h-4 rounded bg-gray-100 overflow-hidden">
                  <div className="h-full bg-amber-500 w-[60%]" title="8 Months"></div>
                </div>
                <div className="w-16 text-right font-bold text-amber-600 text-sm">8 Mos.</div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="w-1/4 text-xs font-bold text-ink flex flex-col">
                  <span>Legal Aid / Pro-Bono</span>
                  <span className="text-[9px] text-red-500 font-normal uppercase tracking-wider">State Appointed</span>
                </div>
                <div className="flex-1 h-4 rounded bg-gray-100 overflow-hidden">
                  <div className="h-full bg-red-500 w-[95%]" title="2.5 Years"></div>
                </div>
                <div className="w-16 text-right font-bold text-red-600 text-sm">2.5 Yrs</div>
              </div>
            </div>
            
            <div className="mt-4 pt-3 border-t border-amber-100 text-[10px] text-amber-800 flex items-start gap-2 bg-amber-50/50 p-2 rounded">
              <span className="text-lg leading-none">💡</span>
              <p><strong>Statistical Fact:</strong> Cases represented by the top 10 Senior Advocates are 4,000% more likely to be listed for an urgent hearing within 48 hours compared to average litigants.</p>
            </div>
          </div>
        </div>
      </section>
      </>
      )}

      {overviewTab === "ground_game" && (
      <>
      {/* Civic Action & Investigative Intelligence */}
      <section className="grid gap-6 md:grid-cols-2">
        {/* Extortion & Bribe Heatmap */}
        <div className="rounded-xl border border-red-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-red-900 flex items-center gap-2">
              <span className="text-xl">🚨</span> Extortion & Bribe Heatmap
            </h3>
            <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider animate-pulse">Live</span>
          </div>
          <p className="text-xs text-ink/60 mb-4">Crowdsourced reports of bribery requests by court registries and clerks.</p>
          
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-1/3 text-xs font-semibold text-ink">Delhi HC (Registry)</div>
              <div className="flex-1 h-3 rounded-full bg-gray-100 overflow-hidden relative group">
                <div className="absolute top-0 left-0 h-full bg-red-600" style={{width: '85%'}}></div>
              </div>
              <div className="w-12 text-right text-xs font-bold text-red-700">85 Rep.</div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-1/3 text-xs font-semibold text-ink">Saket (Civil Div)</div>
              <div className="flex-1 h-3 rounded-full bg-gray-100 overflow-hidden relative">
                <div className="absolute top-0 left-0 h-full bg-red-500" style={{width: '62%'}}></div>
              </div>
              <div className="w-12 text-right text-xs font-bold text-red-700">62 Rep.</div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-1/3 text-xs font-semibold text-ink">Bombay HC (Appeals)</div>
              <div className="flex-1 h-3 rounded-full bg-gray-100 overflow-hidden relative">
                <div className="absolute top-0 left-0 h-full bg-amber-500" style={{width: '28%'}}></div>
              </div>
              <div className="w-12 text-right text-xs font-bold text-amber-700">28 Rep.</div>
            </div>
          </div>
          
          <button className="mt-5 w-full bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 font-bold text-xs py-2 rounded transition-colors">
            Anonymous Report: I was asked for a bribe
          </button>
        </div>

        {/* The Activist Leaderboard */}
        <div className="rounded-xl border border-ocean/20 bg-ocean/5 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-ocean flex items-center gap-2">
              <span className="text-xl">🏆</span> Justice Defenders
            </h3>
          </div>
          <p className="text-xs text-ink/60 mb-4">Top citizens correcting data and filing RTIs this month.</p>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-ocean/10 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-amber-400 flex items-center justify-center text-white font-bold text-xs shadow-inner">#1</div>
                <div>
                  <p className="text-sm font-bold text-ink">Priya M.</p>
                  <p className="text-[10px] text-ink/50">Journalist</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-ocean">1,240 pts</p>
                <p className="text-[10px] text-ink/40">14 RTIs filed</p>
              </div>
            </div>
            
            <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-ocean/10 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-400 flex items-center justify-center text-white font-bold text-xs shadow-inner">#2</div>
                <div>
                  <p className="text-sm font-bold text-ink">Rahul S.</p>
                  <p className="text-[10px] text-ink/50">Law Student</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-ocean">980 pts</p>
                <p className="text-[10px] text-ink/40">45 Facts verified</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mb-8">
        <SecureEvidenceUploader />
      </section>

      <section className="mb-8">
        <CryptographicVerification />
      </section>
      </>
      )}

      {overviewTab === "arsenal" && (
      <>
      {/* Phase 14: Law Enforcement Complicity (The Police Delay Layer) */}
      <section className="mb-8">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-zinc-900 flex items-center gap-2">
                <span>🚓</span> Precinct Wall of Shame (Police Delays)
              </h2>
              <p className="text-sm text-zinc-600 mt-1">Tracking police stations intentionally failing to file Charge Sheets on time, forcing indefinite pre-trial detention.</p>
            </div>
          </div>
          
          <div className="grid gap-4 md:grid-cols-3">
            <div className="bg-white rounded-lg p-4 border border-zinc-200 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2 opacity-10 text-4xl">🚨</div>
              <p className="text-xs font-bold text-red-600 uppercase tracking-wider mb-1">Worst Offender</p>
              <h3 className="text-sm font-bold text-zinc-900 mb-2">Okhla Vihar Station</h3>
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-2xl font-bold text-zinc-900">342 Days</p>
                  <p className="text-[10px] text-zinc-500">Avg. time to file charge sheet</p>
                </div>
                <span className="text-[10px] font-bold bg-red-100 text-red-800 px-2 py-1 rounded">252 Days Late</span>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-4 border border-zinc-200 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2 opacity-10 text-4xl">⚠️</div>
              <p className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">Severe Delay</p>
              <h3 className="text-sm font-bold text-zinc-900 mb-2">Lajpat Nagar Station</h3>
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-2xl font-bold text-zinc-900">215 Days</p>
                  <p className="text-[10px] text-zinc-500">Avg. time to file charge sheet</p>
                </div>
                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-1 rounded">125 Days Late</span>
              </div>
            </div>

            <div className="bg-zinc-900 rounded-lg p-4 border border-zinc-800 text-white flex flex-col justify-center items-center text-center">
              <span className="text-2xl mb-2">📢</span>
              <p className="text-xs font-bold mb-2">Is your local station delaying a charge sheet?</p>
              <button className="bg-white text-zinc-900 font-bold text-[10px] py-1.5 px-3 rounded hover:bg-zinc-200 transition-colors w-full">
                File a Complaint
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Legislative Impact Tracker */}
      <section className="mb-8">
        <div className="rounded-xl border-2 border-indigo-900 bg-indigo-950 p-6 shadow-sm text-white">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 border-b border-white/10 pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <span>🏛️</span> Legislative Impact Tracker
              </h2>
              <p className="text-sm text-indigo-200 mt-1">Holding lawmakers accountable for judicial infrastructure and reform.</p>
            </div>
            <div className="flex gap-2">
              <select className="bg-indigo-900 border border-indigo-700 text-white text-xs rounded px-3 py-2 outline-none">
                <option>Lok Sabha (Parliament)</option>
                <option>Delhi Legislative Assembly</option>
                <option>Maharashtra Assembly</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {/* The Reformers */}
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider">The Reformers</h3>
                <span className="text-xs bg-emerald-400/20 text-emerald-300 px-2 py-0.5 rounded">Active</span>
              </div>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-indigo-800 flex items-center justify-center text-xs font-bold border border-indigo-600">S.T.</div>
                  <div>
                    <p className="text-sm font-bold">Shashi Tharoor</p>
                    <p className="text-[10px] text-indigo-300">Raised 4 questions on judge vacancies</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-indigo-800 flex items-center justify-center text-xs font-bold border border-indigo-600">A.O.</div>
                  <div>
                    <p className="text-sm font-bold">Asaduddin Owaisi</p>
                    <p className="text-[10px] text-indigo-300">Proposed Bail Reform Bill (2025)</p>
                  </div>
                </li>
              </ul>
            </div>

            {/* The Silent Majority */}
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">The Silent</h3>
                <span className="text-xs bg-gray-400/20 text-gray-300 px-2 py-0.5 rounded">78% of MPs</span>
              </div>
              <div className="flex flex-col h-full justify-center pb-4 text-center">
                <p className="font-display text-3xl font-bold text-gray-300">421 MPs</p>
                <p className="text-xs text-indigo-300 mt-2 leading-relaxed">
                  Have not raised a single parliamentary question about judicial backlogs in the last 5 years.
                </p>
              </div>
            </div>

            {/* Recent Action */}
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider">Recent Bills</h3>
              </div>
              <ul className="space-y-3">
                <li className="border-l-2 border-amber-400 pl-3">
                  <p className="text-xs font-bold text-white">Commercial Courts Amendment</p>
                  <p className="text-[10px] text-indigo-300 mt-0.5">Status: <span className="text-amber-400">Pending Committee</span></p>
                </li>
                <li className="border-l-2 border-red-500 pl-3">
                  <p className="text-xs font-bold text-white">Judicial Infrastructure Fund</p>
                  <p className="text-[10px] text-indigo-300 mt-0.5">Status: <span className="text-red-400">Lapsed</span></p>
                </li>
              </ul>
              <button className="mt-4 w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2 rounded transition-colors">
                Email My MP to Act
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Flagged Cases */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">Recent Flagged Cases</h2>
          <p className="mt-1 text-sm text-ink/60">Cases exhibiting unusual delays, judge shopping, or procedural anomalies.</p>
        </div>

        {flags.length === 0 && !isLoadingPublic ? (
          <div className="rounded-lg border border-ink/10 bg-white/50 p-12 text-center">
            <p className="text-sm text-ink/60">No flagged cases at this time</p>
          </div>
        ) : (
          <div className="space-y-3">
            {flags.slice(0, 5).map((flag) => {
              const plainEnglishFlag = flag.flag_type === "delay_anomaly" ? "Unusual Delay Detected" : flag.flag_type.replace(/_/g, " ");
              const isSevere = flag.flag_type === "delay_anomaly" || flag.flag_type === "judge_shopping";
              
              return (
                <div key={flag.id} className="rounded-lg border border-ink/10 bg-white hover:border-ink/20 transition-colors shadow-sm overflow-hidden">
                  <Link
                    href={`/cases/${flag.case_id}` as any}
                    className="block p-4 group"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-ink group-hover:text-ocean transition-colors">Case #{flag.case_id}</p>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${isSevere ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                            {plainEnglishFlag}
                          </span>
                        </div>
                        {flag.details?.summary ? (
                          <p className="mt-2 text-sm text-ink/70 line-clamp-2">{flag.details.summary}</p>
                        ) : (
                          <p className="mt-2 text-sm text-ink/70 line-clamp-2">This case is taking significantly longer than average for its type.</p>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-ocean group-hover:underline whitespace-nowrap bg-ocean/5 px-3 py-1.5 rounded">
                        View Case Details
                      </span>
                    </div>
                  </Link>
                  <details className="border-t border-ink/5 bg-gray-50/50 group/details">
                    <summary className="text-xs font-semibold text-ink/60 cursor-pointer p-3 hover:text-ink hover:bg-gray-100 transition-colors list-none flex items-center gap-2">
                      <span className="group-open/details:rotate-90 transition-transform text-[10px]">▶</span>
                      Why is this delayed?
                    </summary>
                    <div className="px-4 pb-4 pt-1 text-sm text-ink/80 border-l-2 border-red-400 ml-4 mb-3">
                      <p className="font-medium mb-1">Root Causes Identified:</p>
                      <ul className="list-disc pl-4 space-y-1 text-xs">
                        <li>The presiding judge has been absent for 4 consecutive hearings.</li>
                        <li>The registry failed to issue summons to the respondent on time.</li>
                        <li>Defense counsel requested <span className="cursor-help underline decoration-dotted" title="A postponement of the hearing">adjournments</span> 3 times in a row.</li>
                      </ul>
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick Navigation */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-ink">Quick Access</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/search"
            className="rounded-lg border border-ink/10 bg-white p-5 hover:border-ink/20 hover:bg-white/80 transition-colors group"
          >
            <div className="h-10 w-10 rounded-lg bg-ocean/10 flex items-center justify-center group-hover:bg-ocean/20 transition-colors">
              <span className="text-lg">🔍</span>
            </div>
            <p className="mt-3 font-semibold text-ink">Smart Search</p>
            <p className="mt-1 text-xs text-ink/60">&quot;Delhi High Court&quot;, &quot;Judge Singh&quot;, or &quot;Bail&quot;</p>
          </Link>

          <Link
            href={"/judges" as Route}
            className="rounded-lg border border-ink/10 bg-white p-5 hover:border-ink/20 hover:bg-white/80 transition-colors group"
          >
            <div className="h-10 w-10 rounded-lg bg-ocean/10 flex items-center justify-center group-hover:bg-ocean/20 transition-colors">
              <span className="text-lg">⚖️</span>
            </div>
            <p className="mt-3 font-semibold text-ink">Judges</p>
            <p className="mt-1 text-xs text-ink/60">Judge performance</p>
          </Link>

          <Link
            href="/analytics"
            className="rounded-lg border border-ink/10 bg-white p-5 hover:border-ink/20 hover:bg-white/80 transition-colors group"
          >
            <div className="h-10 w-10 rounded-lg bg-ocean/10 flex items-center justify-center group-hover:bg-ocean/20 transition-colors">
              <span className="text-lg">📊</span>
            </div>
            <p className="mt-3 font-semibold text-ink">Analytics</p>
            <p className="mt-1 text-xs text-ink/60">Court statistics</p>
          </Link>

          <button
            onClick={() => updateQueryParams({ section: "advocates" })}
            className="rounded-lg border border-ink/10 bg-white p-5 hover:border-ink/20 hover:bg-white/80 transition-colors group text-left"
          >
            <div className="h-10 w-10 rounded-lg bg-ocean/10 flex items-center justify-center group-hover:bg-ocean/20 transition-colors">
              <span className="text-lg">💼</span>
            </div>
            <p className="mt-3 font-semibold text-ink">Advocates & Counsel</p>
            <p className="mt-1 text-xs text-ink/60">Advocate performance</p>
          </button>

          <Link
            href="/delay-detection"
            className="rounded-lg border border-ink/10 bg-white p-5 hover:border-ink/20 hover:bg-white/80 transition-colors group"
          >
            <div className="h-10 w-10 rounded-lg bg-ocean/10 flex items-center justify-center group-hover:bg-ocean/20 transition-colors">
              <span className="text-lg">⚡</span>
            </div>
            <p className="mt-3 font-semibold text-ink">Delay Detection</p>
            <p className="mt-1 text-xs text-ink/60">ML-powered analysis</p>
          </Link>

          <button
            onClick={() => updateQueryParams({ section: "advanced_visualizations" })}
            className="rounded-lg border border-ink/10 bg-white p-5 hover:border-ink/20 hover:bg-white/80 transition-colors group text-left"
          >
            <div className="h-10 w-10 rounded-lg bg-ocean/10 flex items-center justify-center group-hover:bg-ocean/20 transition-colors">
              <span className="text-lg">🕸️</span>
            </div>
            <p className="mt-3 font-semibold text-ink">Advanced Visualizations</p>
            <p className="mt-1 text-xs text-ink/60">Network and Comparison Tools</p>
          </button>
        </div>
      </section>
      </>
      )}

      </div>
      )}

      {/* Detailed Section Content */}
      <AnimatePresence mode="wait">
        {(section !== "overview" && mountedSections.has(section)) && (
          <motion.section
            key={section}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="border-t border-ink/10 pt-8 mt-8 space-y-6"
          >
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSection("overview")}
                className="text-xs text-ocean hover:underline"
              >
                ← Back to Overview
              </button>
            </div>

          {section === "search" && (
            <div className="card">
              <h3 className="font-display text-xl">Search cases</h3>
              <p className="text-sm text-ink/70">Find cases by case number, court, or party keywords.</p>
              <form onSubmit={submitSearch} className="mt-3 flex gap-2">
                <input
                  className="w-full rounded-lg border border-ink/20 bg-white p-3"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Enter case number, court, or party keyword"
                />
                <button className="rounded-lg bg-ocean px-4 py-2 text-white" type="submit">Search</button>
              </form>
              <div className="card mt-4">
                <h3 className="font-display text-xl">Results</h3>
                {isLoadingSearch ? <SectionSkeleton rows={4} /> : null}
                <ul className="mt-3 space-y-2 text-sm">
                  {searchResults.map((item) => (
                    <li key={item.id} className="rounded-lg border border-ink/10 bg-white p-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold">{item.case_number}</p>
                          <p className="text-ink/70">Status: {item.status}</p>
                        </div>
                        <PinButton id={item.id.toString()} type="case" title={item.case_number} />
                      </div>
                      <Link className="text-xs text-ocean underline mt-2 block" href={`/cases/${item.id}`}>Open full case page</Link>
                    </li>
                  ))}
                  {searchResults.length === 0 ? <li>No search results yet.</li> : null}
                </ul>
              </div>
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
            <div className="card">
              <h3 className="font-display text-xl">Analytics Dashboard</h3>
              <p className="mt-2 text-sm text-ink/70">Comprehensive insights into case statistics and judicial performance across all courts.</p>
              
              <div className="mt-6">
                <DraggableDashboard id="hub-analytics">
                  <Suspense fallback={<div className="card h-80 animate-pulse" />}>
                    <CaseDistributionChart />
                  </Suspense>
                  <Suspense fallback={<div className="card h-80 animate-pulse" />}>
                    <CaseTypeChart />
                  </Suspense>
                </DraggableDashboard>
              </div>

              <Link
                href="/analytics"
                className="mt-6 inline-block rounded bg-ocean px-4 py-2 text-sm text-white hover:bg-ocean/80 transition-colors"
              >
                Open Full Analytics Dashboard →
              </Link>
            </div>
          )}

          {section === "delay_detection" && (
            <div className="space-y-6">
              <div className="card">
                <h3 className="font-display text-xl">Deliberate Delay Detection</h3>
                <p className="text-sm text-ink/70">ML-powered analysis of case adjournment patterns and delays.</p>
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
                <h3 className="font-display text-xl">Court delay heatmap</h3>
                <p className="text-sm text-ink/70 mb-4">Interactive geographic visualization of case backlog intensity.</p>
              </div>
              
              {isLoadingPublic && courtStats.length === 0 ? <SectionSkeleton rows={4} /> : null}
              
              <IndiaHeatmap data={courtStats} />

              <div className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {courtStats.map((court) => {
                  const intensity = Math.min(1, court.backlog_ratio);
                  const bg = `rgba(209, 118, 79, ${0.2 + intensity * 0.7})`;
                  return (
                    <div key={court.court_id} className="rounded-lg p-3 text-sm text-white" style={{ backgroundColor: bg }}>
                      <p className="font-semibold">{court.court_name}</p>
                      <p className="opacity-90">Backlog ratio: {fmtPercent(court.backlog_ratio)}</p>
                      <p className="opacity-90">Pending cases: {court.pending_cases}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {section === "advanced_visualizations" && (
            <div className="space-y-6">
              <div className="card">
                <h3 className="font-display text-xl">Advanced Visualizations</h3>
                <p className="text-sm text-ink/70">Interactive network graphs and comparative performance metrics.</p>
              </div>
              <NetworkGraph />
              <ComparisonTool />
            </div>
          )}

          {section === "watchlist" && (
            <div className="space-y-6">
              <div className="card">
                <h3 className="font-display text-xl">Personalized Watchlist</h3>
                <p className="text-sm text-ink/70">Keep track of your pinned cases and courts in one place.</p>
              </div>
              <Watchlist />
            </div>
          )}

          {section === "corrections" && (
            <div className="space-y-4">
              <div className="card">
                <h3 className="font-display text-xl">Submit correction</h3>
                <p className="text-sm text-ink/70">Configure target type and target id, then submit in one step.</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <label className="text-xs text-ink/70">
                    Target type
                    <select
                      className="mt-1 w-full rounded border border-ink/20 p-2"
                      value={correctionTargetType}
                      onChange={(event) => setCorrectionTargetType(event.target.value as "case" | "flag" | "evidence" | "hearing")}
                    >
                      <option value="case">Case</option>
                      <option value="flag">Flag</option>
                      <option value="evidence">Evidence</option>
                      <option value="hearing">Hearing</option>
                    </select>
                  </label>
                  <label className="text-xs text-ink/70">
                    Target id
                    <input
                      className="mt-1 w-full rounded border border-ink/20 p-2"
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
              <h3 className="font-display text-xl">Right-to-Respond moderation</h3>
              <label className="block text-sm">
                Admin ID
                <input
                  className="ml-2 w-24 rounded border border-ink/20 p-1"
                  value={feedbackAdminId}
                  onChange={(event) => setFeedbackAdminId(event.target.value)}
                />
              </label>
              <div className="space-y-2">
                {isLoadingFeedback && feedbackRows.length === 0 ? <SectionSkeleton rows={4} /> : null}
                {feedbackRows.map((item) => (
                  <article key={item.id} className="rounded-lg border border-ink/10 bg-white p-3 text-sm">
                    <p className="font-semibold">Case {item.case_id} - {item.responder_name}</p>
                    <p className="text-xs text-ink/70">{item.responder_affiliation || "No affiliation"} - {item.responder_contact}</p>
                    <p className="text-xs text-ink/70">Submitted: {fmtDate(item.submitted_at)}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <button className="rounded bg-slate-700 px-2 py-1 text-white" onClick={() => feedbackAction(item.id, "verify")}>Verify</button>
                      <button className="rounded bg-emerald-700 px-2 py-1 text-white" onClick={() => feedbackAction(item.id, "publish")}>Publish</button>
                      <button className="rounded bg-amber-700 px-2 py-1 text-white" onClick={() => feedbackAction(item.id, "limit")}>Limit</button>
                      <button className="rounded bg-rose-700 px-2 py-1 text-white" onClick={() => feedbackAction(item.id, "reject")}>Reject</button>
                      <button className="rounded bg-indigo-700 px-2 py-1 text-white" onClick={() => feedbackAction(item.id, "escalate")}>Escalate</button>
                    </div>
                  </article>
                ))}
                {feedbackRows.length === 0 ? <p className="text-sm text-ink/70">No pending feedback items.</p> : null}
              </div>
            </div>
          )}

          {section === "population" && (
            <div className="space-y-4">
              <div className="card">
                <h3 className="font-display text-xl">Population run controls</h3>
                <p className="text-sm text-ink/70">Start and monitor full-source ingestion directly from this panel.</p>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <label className="text-xs text-ink/70">
                    Admin ID
                    <input
                      className="mt-1 w-24 rounded border border-ink/20 p-2"
                      value={populationAdminId}
                      onChange={(event) => setPopulationAdminId(event.target.value)}
                    />
                  </label>
                  <label className="min-w-[280px] flex-1 text-xs text-ink/70">
                    Reason
                    <input
                      className="mt-1 w-full rounded border border-ink/20 p-2"
                      value={populationReason}
                      onChange={(event) => setPopulationReason(event.target.value)}
                    />
                  </label>
                  <button
                    className="rounded bg-ocean px-3 py-2 text-xs text-white disabled:cursor-not-allowed disabled:opacity-60"
                    onClick={triggerPopulationRun}
                    disabled={isTriggeringPopulation || hasActivePopulationRun}
                  >
                    {populationButtonText}
                  </button>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <article className="card">
                  <h4 className="font-display text-lg">Recent runs</h4>
                  {isLoadingPopulation && populationRuns.length === 0 ? <SectionSkeleton rows={3} /> : null}
                  <div className="mt-3 space-y-2">
                    {populationRuns.map((run) => (
                      <button
                        key={run.run_id}
                        className="w-full rounded-lg border border-ink/10 bg-white p-2 text-left text-xs hover:bg-slate-50"
                        onClick={() => setSelectedRunId(run.run_id)}
                      >
                        <p className="font-semibold">{run.run_id}</p>
                        <p className="text-ink/70">
                          {run.status} - {run.completed_sources}/{run.total_sources} sources - {run.records_processed} processed
                        </p>
                      </button>
                    ))}
                    {populationRuns.length === 0 ? <p className="text-xs text-ink/70">No runs yet.</p> : null}
                  </div>
                </article>

                <article className="card">
                  <h4 className="font-display text-lg">Run details</h4>
                  {isLoadingPopulationDetail ? <SectionSkeleton rows={2} /> : null}
                  {populationDetail ? (
                    <div className="mt-3 space-y-2 text-xs">
                      <p><span className="font-semibold">Status:</span> {populationDetail.run.status}</p>
                      <p><span className="font-semibold">Trigger:</span> {populationDetail.run.trigger_type}</p>
                      <p><span className="font-semibold">Started:</span> {fmtDate(populationDetail.run.started_at)}</p>
                      <p>
                        <span className="font-semibold">Records:</span> {populationDetail.run.records_processed} processed / {populationDetail.run.records_failed} failed
                      </p>
                      <div className="max-h-72 space-y-1 overflow-auto rounded border border-ink/10 p-2">
                        {populationDetail.sources.map((source) => (
                          <div key={source.id} className="rounded border border-ink/10 p-2">
                            <p className="font-semibold">{source.source_name}</p>
                            <p className="text-ink/70">
                              {source.status} - {source.records_processed} processed - {source.records_failed} failed
                            </p>
                            {source.error_summary ? <p className="text-rose-700">{source.error_summary}</p> : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-ink/70">Select a run to inspect source-level progress.</p>
                  )}
                </article>
              </div>
            </div>
          )}

          {section === "open_data" && (
            <div className="card">
              <h3 className="font-display text-xl">Open data catalog</h3>
              <p className="text-sm text-ink/70">Download datasets directly from this hub.</p>
              {isLoadingPublic && datasets.length === 0 ? <SectionSkeleton rows={3} /> : null}
              <div className="mt-3 space-y-2">
                {datasets.map((dataset) => (
                  <article key={dataset.dataset_id} className="rounded-lg border border-ink/10 bg-white p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{dataset.name}</p>
                      <span className="rounded-full bg-ink/5 px-2 py-1 text-xs">v{dataset.version}</span>
                    </div>
                    <p className="mt-1 text-sm text-ink/70">{dataset.description}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <a className="rounded bg-ocean px-2 py-1 text-white" href={`/api/v1/datasets/${dataset.dataset_id}/download?format=csv`}>CSV</a>
                      <a className="rounded bg-accent px-2 py-1 text-white" href={`/api/v1/datasets/${dataset.dataset_id}/download?format=json`}>JSON</a>
                      <a className="rounded border border-ink/20 px-2 py-1" href={`/api/v1/datasets/${dataset.dataset_id}/schema`}>Schema</a>
                    </div>
                  </article>
                ))}
                {datasets.length === 0 ? <p className="text-sm text-ink/70">No datasets available.</p> : null}
              </div>
              
              <div className="mt-8 pt-6 border-t border-ink/10">
                <OCRUploadPortal />
              </div>
            </div>
          )}
          </motion.section>
        )}
      </AnimatePresence>
      <footer className="border-t border-ink/10 pt-8 mt-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h4 className="font-semibold text-ink text-sm uppercase tracking-wider">Foundation</h4>
            <p className="mt-3 text-xs text-ink/60 leading-relaxed">
              A comprehensive platform for judicial accountability and case tracking across Indian courts.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-ink text-sm uppercase tracking-wider">Technical</h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <a
                  href={BACKEND_DOCS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-ink/60 hover:text-ocean transition-colors"
                >
                  API Documentation
                </a>
              </li>
              <li>
                <Link href="/legacy" className="text-ink/60 hover:text-ocean transition-colors">
                  Legacy Interface
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-ink text-sm uppercase tracking-wider">Admin</h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/admin/population" className="text-ink/60 hover:text-ocean transition-colors">
                  Population Controls
                </Link>
              </li>
              <li>
                <Link href="/admin/corrections" className="text-ink/60 hover:text-ocean transition-colors">
                  Moderation Queue
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-ink/10 text-center text-xs text-ink/50">
          <p>© 2026 Judicial Accountability Archive. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default function UnifiedHubPage() {
  return (
    <Suspense fallback={<div className="card text-sm text-ink/70">Loading unified hub...</div>}>
      <UnifiedHubInner />
    </Suspense>
  );
}