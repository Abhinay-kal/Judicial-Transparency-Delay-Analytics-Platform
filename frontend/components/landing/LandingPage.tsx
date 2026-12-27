"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Database,
  FileCheck2,
  Globe,
  Layers,
  Scale,
  Search,
  Server,
} from "lucide-react";
import { API_BASE, fetchJSONWithRetry } from "@/components/api";
import { ThemeToggle } from "@/components/ThemeToggle";

type CourtStat = {
  court_id: number;
  court_name: string;
  total_cases: number;
  pending_cases: number;
  disposed_cases: number;
  backlog_ratio: number;
};

type CasePreview = {
  id: number;
  case_number: string;
  status: string;
  court_name?: string | null;
  filing_year?: number | null;
};

export function LandingPage() {
  const [courtStats, setCourtStats] = useState<CourtStat[]>([]);
  const [recentCases, setRecentCases] = useState<CasePreview[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchJSONWithRetry<CourtStat[]>(`${API_BASE}/stats/court`).catch(() => []),
      fetchJSONWithRetry<{ items: CasePreview[] }>(`${API_BASE}/cases?page=1&page_size=5`).catch(() => ({ items: [] })),
    ]).then(([stats, casesPayload]) => {
      if (!active) return;
      setCourtStats(Array.isArray(stats) ? stats : []);
      setRecentCases(Array.isArray(casesPayload?.items) ? casesPayload.items : []);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const totalCases = courtStats.reduce((sum, c) => sum + c.total_cases, 0);
  const pendingCases = courtStats.reduce((sum, c) => sum + c.pending_cases, 0);
  const activeCourts = courtStats.length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Scale className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Pendency.in
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-medium text-muted-foreground md:flex">
            <Link href="/hub" className="hover:text-foreground">
              Operations Hub
            </Link>
            <Link href="/search" className="hover:text-foreground">
              Case Search
            </Link>
            <Link href="/analytics" className="hover:text-foreground">
              Delay Analytics
            </Link>
            <Link href="/heatmap" className="hover:text-foreground">
              Court Heatmap
            </Link>
            <Link href="/open-data" className="hover:text-foreground">
              Open Data
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/hub"
              className="btn-press inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-2 text-xs font-medium text-background hover:opacity-90"
            >
              Open Hub <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Screen 1: Hero + Live Cause-List Docket Ledger */}
        <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl flex-col justify-center px-6 py-16">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <p className="font-mono text-[11px] font-medium uppercase tracking-widest text-primary">
                India Public Judiciary Ledger · Live Record
              </p>

              <h1 className="font-display text-4xl font-medium tracking-[-0.02em] text-foreground sm:text-5xl sm:leading-[1.1]">
                Track court case delays across Indian tribunals and high courts.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
                Pendency.in ingests daily cause lists from official court portals, validates case
                numbers into a structured PostgreSQL ledger, and surfaces backlog metrics for
                citizens, researchers, and journalists.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/hub"
                  className="btn-press inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  Open Operations Hub <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/search"
                  className="btn-press inline-flex items-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                >
                  <Search className="h-4 w-4 text-muted-foreground" />
                  Search Cases
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-border pt-6">
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                    {loaded ? totalCases.toLocaleString() : "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">Validated cases</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                    {loaded ? pendingCases.toLocaleString() : "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">Pending records</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                    {loaded ? activeCourts.toLocaleString() : "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">Active courts</p>
                </div>
              </div>
            </div>

            {/* Live Cause-List Docket Ledger */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-xl border border-border bg-card shadow-[0_8px_24px_-8px_rgba(11,19,32,0.08)]">
                <div className="h-0.5 w-full bg-primary" />
                <div className="flex items-center justify-between border-b border-border bg-muted/40 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <Scale className="h-3.5 w-3.5 text-primary" />
                    <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-foreground">
                      Cause-List Docket Ledger
                    </span>
                  </div>
                  <Link
                    href="/hub"
                    className="font-mono text-[11px] font-medium text-primary hover:underline"
                  >
                    Live Feed &rarr;
                  </Link>
                </div>

                <div className="divide-y divide-border px-5 py-2">
                  <div className="flex items-center justify-between py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <span>Case Number / Court</span>
                    <span className="font-mono">Status</span>
                  </div>

                  {recentCases.length > 0 ? (
                    recentCases.map((item) => (
                      <Link
                        key={item.id}
                        href={`/cases/${item.id}`}
                        className="flex items-center justify-between gap-3 py-3 text-sm transition-colors hover:text-primary"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs font-medium text-foreground">
                            {item.case_number}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.court_name || "Tracked Court"}
                            {item.filing_year ? ` · ${item.filing_year}` : ""}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-md border border-amber-500/20 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium capitalize text-amber-800 dark:text-amber-300">
                          {item.status}
                        </span>
                      </Link>
                    ))
                  ) : (
                    <div className="py-10 text-center text-xs text-muted-foreground">
                      {loaded ? "No live cases available yet." : "Loading live court records..."}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 2: Ingestion Pipeline Diagram */}
        <section className="border-y border-border bg-card/50 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-primary">
                Data Acquisition Pipeline
              </p>
              <h2 className="font-display text-2xl font-medium tracking-[-0.015em] text-foreground sm:text-3xl">
                From official court cause lists to verified public metrics.
              </h2>
              <p className="text-sm text-muted-foreground">
                Every record passes schema validation, deduplication, and content-addressed raw
                archival before appearing in the public ledger.
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              <div className="card hover-lift">
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-primary">
                  <Globe className="h-4 w-4" />
                </div>
                <p className="font-mono text-xs text-muted-foreground">01 / SOURCES</p>
                <h3 className="mt-1 text-base font-semibold text-foreground">
                  Official Court Portals
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Scheduled Celery workers fetch daily cause-list PDFs and display boards across
                  the Supreme Court, High Courts, NCLAT, and NCLT with Redis rate limiting.
                </p>
              </div>

              <div className="card hover-lift">
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-primary">
                  <FileCheck2 className="h-4 w-4" />
                </div>
                <p className="font-mono text-xs text-muted-foreground">02 / VALIDATION</p>
                <h3 className="mt-1 text-base font-semibold text-foreground">
                  PDF Parsing &amp; Firewall
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Structured extractors validate case numbers, filing years, hearing dates, and
                  benches while rejecting malformed or non-case HTML blocks.
                </p>
              </div>

              <div className="card hover-lift">
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-muted text-primary">
                  <Server className="h-4 w-4" />
                </div>
                <p className="font-mono text-xs text-muted-foreground">03 / LEDGER</p>
                <h3 className="mt-1 text-base font-semibold text-foreground">
                  PostgreSQL &amp; Open Export
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Idempotent bulk upserts store clean case timelines, power delay detection, and
                  publish versioned CSV/JSON datasets.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 3: Core Workspaces */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-primary">
                Platform Workspaces
              </p>
              <h2 className="font-display mt-1 text-2xl font-medium tracking-[-0.015em] text-foreground sm:text-3xl">
                Built for verification, not speculation.
              </h2>
            </div>
            <Link
              href="/hub"
              className="btn-press inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              Explore all tools <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <Link href="/analytics" className="card btn-press hover-lift block hover:border-primary/40">
              <BarChart3 className="mb-3 h-5 w-5 text-primary" />
              <h3 className="text-base font-semibold text-foreground">Delay Analytics</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Compare pending ratios, disposal trends, and court-level bottlenecks.
              </p>
            </Link>

            <Link href="/open-data" className="card btn-press hover-lift block hover:border-primary/40">
              <Database className="mb-3 h-5 w-5 text-primary" />
              <h3 className="text-base font-semibold text-foreground">Open Data Catalog</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Download anonymized CSV/JSON exports and inspect dataset schemas.
              </p>
            </Link>

            <Link href="/corrections" className="card btn-press hover-lift block hover:border-primary/40">
              <Layers className="mb-3 h-5 w-5 text-primary" />
              <h3 className="text-base font-semibold text-foreground">Public Corrections</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Submit evidence-backed data corrections and track moderation status.
              </p>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card/40 py-8 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6">
          <p>© 2026 Pendency.in — Public Judiciary Accountability Ledger</p>
          <div className="flex items-center gap-5">
            <Link href="/hub" className="hover:text-foreground">
              Hub
            </Link>
            <Link href="/search" className="hover:text-foreground">
              Search
            </Link>
            <Link href="/open-data" className="hover:text-foreground">
              Open Data
            </Link>
            <Link href="/admin/population" className="hover:text-foreground">
              Ingestion Controls
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
