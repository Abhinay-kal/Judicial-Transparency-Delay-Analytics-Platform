"use client";

import React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  Briefcase,
  ClockAlert,
  Database,
  FileWarning,
  Map as MapIcon,
  Scale,
  Search,
} from "lucide-react";

const DelayBarChart = dynamic(
  () => import("@/components/DelayBarChart").then((m) => m.DelayBarChart),
  { ssr: false, loading: () => <div className="h-56 animate-pulse rounded-lg bg-muted" /> }
);

export type OverviewCourtStat = {
  court_id: number;
  court_name: string;
  total_cases: number;
  pending_cases: number;
  disposed_cases: number;
  backlog_ratio: number;
};

export type OverviewFlagItem = {
  id: number;
  case_id: number;
  flag_type: string;
  details?: { summary?: string };
};

export type OverviewCaseItem = {
  id: number;
  case_number: string;
  status: string;
  court_name?: string | null;
  state?: string | null;
  filing_year?: number | null;
};

interface OverviewViewProps {
  courtStats: OverviewCourtStat[];
  recentCases: OverviewCaseItem[];
  flags: OverviewFlagItem[];
  isLoading: boolean;
  isWakingUp?: boolean;
  apiError?: string | null;
  onRetry?: () => void;
  onSelectSection: (section: string) => void;
}

const WORKSPACE_LINKS = [
  {
    key: "search",
    title: "Case Search",
    description: "Query live court and tribunal records by case number or court.",
    icon: Search,
    href: null,
  },
  {
    key: "judges",
    title: "Judges Directory",
    description: "Inspect hearing volume, adjournment rates, and disposal medians.",
    icon: Scale,
    href: null,
  },
  {
    key: "advocates",
    title: "Advocates & Counsel",
    description: "Review verified counsel appearances and adjournment history.",
    icon: Briefcase,
    href: null,
  },
  {
    key: "analytics",
    title: "Delay Analytics",
    description: "Cross-court distributions, trends, and clearance performance.",
    icon: BarChart3,
    href: "/analytics",
  },
  {
    key: "heatmap",
    title: "Court Heatmap",
    description: "Geographic backlog intensity across tracked courts.",
    icon: MapIcon,
    href: null,
  },
  {
    key: "delay_detection",
    title: "Delay Detection",
    description: "Baseline comparisons and deliberate delay risk scoring.",
    icon: ClockAlert,
    href: "/delay-detection",
  },
  {
    key: "open_data",
    title: "Open Data Catalog",
    description: "Download versioned CSV/JSON datasets and schemas.",
    icon: Database,
    href: null,
  },
  {
    key: "watchlist",
    title: "Watchlist",
    description: "Track your pinned cases and courts in one place.",
    icon: Bookmark,
    href: null,
  },
] as const;

export function OverviewView({
  courtStats,
  recentCases,
  flags,
  isLoading,
  isWakingUp = false,
  apiError = null,
  onRetry,
  onSelectSection,
}: OverviewViewProps) {
  const totalCases = courtStats.reduce((sum, item) => sum + item.total_cases, 0);
  const pendingCases = courtStats.reduce((sum, item) => sum + item.pending_cases, 0);
  const disposedCases = courtStats.reduce((sum, item) => sum + item.disposed_cases, 0);
  const backlogPct = totalCases > 0 ? ((pendingCases / totalCases) * 100).toFixed(1) : "0.0";
  const clearancePct = totalCases > 0 ? ((disposedCases / totalCases) * 100).toFixed(1) : "0.0";

  const topCourts = courtStats
    .slice()
    .sort((a, b) => b.pending_cases - a.pending_cases)
    .slice(0, 6)
    .map((c) => ({ court: c.court_name, pending: c.pending_cases }));

  return (
    <div className="space-y-8">
      {(isWakingUp || apiError) && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            apiError
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200"
          }`}
        >
          <span>
            {apiError ?? "Waking up live backend API (Render Free cold starts can take 30–50s)..."}
          </span>
          {apiError && onRetry ? (
            <button
              type="button"
              onClick={onRetry}
              className="btn-press rounded-lg border border-destructive/30 bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              Retry now
            </button>
          ) : null}
        </div>
      )}

      {/* Tier 1: Live KPI Strip */}
      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Total Tracked Cases
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-foreground">
            {isLoading && totalCases === 0 ? "—" : totalCases.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Verified public records in PostgreSQL
          </p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Pending Cases
            </p>
            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-amber-700 dark:text-amber-400">
              {backlogPct}%
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-foreground">
            {isLoading && totalCases === 0 ? "—" : pendingCases.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Awaiting hearing or final disposal
          </p>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Disposed Cases
            </p>
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-emerald-700 dark:text-emerald-400">
              {clearancePct}%
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-foreground">
            {isLoading && totalCases === 0 ? "—" : disposedCases.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Resolved by judgment or final order
          </p>
        </div>

        <div className="card">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Active Courts
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-foreground">
            {isLoading && courtStats.length === 0 ? "—" : courtStats.length.toLocaleString()}
          </p>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Courts &amp; tribunals with ingested cases
          </p>
        </div>
      </section>

      {/* Tier 2: Primary Analytics & Live Records Split */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Pending Volume by Court
              </h2>
              <p className="text-xs text-muted-foreground">
                Top courts ranked by active pending cases
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection("heatmap")}
              className="btn-press inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Heatmap <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {isLoading && topCourts.length === 0 ? (
            <div className="h-56 animate-pulse rounded-lg bg-muted" />
          ) : topCourts.length > 0 ? (
            <DelayBarChart data={topCourts} />
          ) : (
            <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
              No court statistics available yet.
            </div>
          )}
        </div>

        <div className="card flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Recent Ingested &amp; Flagged Cases
              </h2>
              <p className="text-xs text-muted-foreground">
                Latest live records from court cause lists
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection("search")}
              className="btn-press inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Search all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {isLoading && recentCases.length === 0 && flags.length === 0 ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : recentCases.length > 0 ? (
            <div className="divide-y divide-border">
              {recentCases.slice(0, 6).map((c) => (
                <Link
                  key={c.id}
                  href={`/cases/${c.id}`}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm transition-colors hover:text-primary"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-medium text-foreground">
                      {c.case_number}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.court_name || "Tracked Court"}
                      {c.filing_year ? ` · ${c.filing_year}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-foreground">
                    {c.status}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border p-6 text-center">
              <FileWarning className="mb-2 h-5 w-5 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">No cases ingested yet.</p>
            </div>
          )}

          {flags.length > 0 && (
            <div className="mt-4 border-t border-border pt-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Flagged Anomalies ({flags.length})
              </p>
              <div className="space-y-1.5">
                {flags.slice(0, 3).map((flag) => (
                  <Link
                    key={flag.id}
                    href={`/cases/${flag.case_id}`}
                    className="flex items-center justify-between rounded-md bg-muted/60 px-2.5 py-1.5 text-xs hover:bg-muted"
                  >
                    <span className="font-mono font-medium">Case #{flag.case_id}</span>
                    <span className="text-muted-foreground">
                      {flag.flag_type.replace(/_/g, " ")}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Tier 3: Quick Workspace Grid */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">Workspaces</h2>
          <p className="text-xs text-muted-foreground">
            Jump directly to specialized analytics, directories, and ingestion tools.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {WORKSPACE_LINKS.map((item) => {
            const Icon = item.icon;
            const inner = (
              <>
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-muted/60 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </>
            );

            if (item.href) {
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className="card btn-press hover-lift block text-left hover:border-primary/40"
                >
                  {inner}
                </Link>
              );
            }

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectSection(item.key)}
                className="card btn-press hover-lift block w-full text-left hover:border-primary/40"
              >
                {inner}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
