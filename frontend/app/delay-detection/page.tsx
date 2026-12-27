"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { BarChart3, Search, TrendingUp, Sliders, BookOpen } from "lucide-react";
import { API_BASE } from "@/components/api";

const CaseDelaySearch = dynamic(
  () => import("@/components/CaseDelaySearch").then((module) => module.CaseDelaySearch),
  { ssr: false, loading: () => <div className="h-64 bg-muted rounded-xl animate-pulse" /> }
);

const BaselineMetrics = dynamic(
  () => import("@/components/BaselineMetrics").then((module) => module.BaselineMetrics),
  { ssr: false, loading: () => <div className="h-64 bg-muted rounded-xl animate-pulse" /> }
);

const BatchDelayAnalysis = dynamic(
  () => import("@/components/BatchDelayAnalysis").then((module) => module.BatchDelayAnalysis),
  { ssr: false, loading: () => <div className="h-64 bg-muted rounded-xl animate-pulse" /> }
);

type TabKey = "overview" | "single" | "batch" | "baseline";

const TABS: Array<{ key: TabKey; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { key: "overview", label: "Overview", Icon: BarChart3 },
  { key: "single", label: "Single Case", Icon: Search },
  { key: "batch", label: "Batch Analysis", Icon: TrendingUp },
  { key: "baseline", label: "Population Baseline", Icon: Sliders },
];

export default function DelayDetectionPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  return (
    <div className="route-shell space-y-6">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Deliberate Delay Detection</h1>
        <p className="text-sm text-muted-foreground">
          Analyze cases for patterns of deliberate delay using machine learning-powered detection.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`btn-press inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === key
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div>{renderTabContent(activeTab, setActiveTab)}</div>

      {/* Info */}
      <div className="card space-y-3">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">How It Works</p>
        <ol className="space-y-2 text-sm text-muted-foreground">
          <li className="flex gap-3">
            <span className="font-mono font-semibold text-primary">1</span>
            <span>
              <strong className="text-foreground">Phase 1:</strong> Classify adjournment tactics (proxy counsel,
              frivolous filings, judge unavailability, etc.)
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-mono font-semibold text-primary">2</span>
            <span>
              <strong className="text-foreground">Phase 2:</strong> Extract 4 key features from case data
              (adjournment density, party-driven score, dormancy, bench hunting)
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-mono font-semibold text-primary">3</span>
            <span>
              <strong className="text-foreground">Phase 3:</strong> Compare metrics against population baseline
              using Z-scores to calculate deliberate delay probability (0-100%)
            </span>
          </li>
        </ol>
      </div>

      {/* Technical Details */}
      <div className="card space-y-3">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Risk Levels</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <p className="font-semibold text-emerald-700 dark:text-emerald-300">Low</p>
            <p className="font-mono text-xs text-emerald-700/80 dark:text-emerald-300/80">0-25% probability</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <p className="font-semibold text-amber-700 dark:text-amber-300">Moderate</p>
            <p className="font-mono text-xs text-amber-700/80 dark:text-amber-300/80">25-50% probability</p>
          </div>
          <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
            <p className="font-semibold text-orange-700 dark:text-orange-300">High</p>
            <p className="font-mono text-xs text-orange-700/80 dark:text-orange-300/80">50-75% probability</p>
          </div>
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <p className="font-semibold text-destructive">Extreme</p>
            <p className="font-mono text-xs text-destructive/80">75-100% probability</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function renderTabContent(tab: TabKey, onSelectTab: (tab: TabKey) => void) {
  switch (tab) {
    case "overview":
      return <OverviewTab onSelectTab={onSelectTab} />;
    case "single":
      return <CaseDelaySearch />;
    case "batch":
      return <BatchDelayAnalysis />;
    case "baseline":
      return <BaselineMetrics />;
  }
}

function OverviewTab({ onSelectTab }: { onSelectTab: (tab: TabKey) => void }) {
  const docsUrl = `${API_BASE.replace(/\/api\/v1$/, "")}/docs`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <QuickStartCard
        title="Analyze Single Case"
        description="Enter a case ID to perform detailed delay detection analysis"
        action="Go to Single Case"
        onClick={() => onSelectTab("single")}
        Icon={Search}
      />
      <QuickStartCard
        title="Batch Analysis"
        description="Analyze up to 1,000 cases at once and get summary statistics"
        action="Go to Batch Analysis"
        onClick={() => onSelectTab("batch")}
        Icon={TrendingUp}
      />
      <QuickStartCard
        title="Population Baseline"
        description="View population-wide metrics used for anomaly detection"
        action="View Baseline"
        onClick={() => onSelectTab("baseline")}
        Icon={Sliders}
      />
      <QuickStartCard
        title="API Documentation"
        description="Access the REST API endpoints for programmatic access"
        action="Read API Docs"
        href={docsUrl}
        external
        Icon={BookOpen}
      />
    </div>
  );
}

interface QuickStartCardProps {
  title: string;
  description: string;
  action: string;
  href?: string;
  onClick?: () => void;
  Icon: React.ComponentType<{ className?: string }>;
  external?: boolean;
}

function QuickStartCard({ title, description, action, href, onClick, Icon, external }: QuickStartCardProps) {
  return (
    <div className="card space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-base text-foreground">{title}</h3>
          <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
        </div>
      </div>
      {external && href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block text-sm font-medium text-primary hover:underline"
        >
          {action} &rarr;
        </a>
      ) : (
        <button onClick={onClick} className="text-sm font-medium text-primary hover:underline">
          {action} &rarr;
        </button>
      )}
    </div>
  );
}
