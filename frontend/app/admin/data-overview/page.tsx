"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Activity, FileText, Gavel, Scale, HeartPulse, Database } from "lucide-react";
import { API_BASE, adminFetch } from "@/components/api";

type DashboardData = {
  timestamp: string;
  active_run: {
    run_id: string;
    status: string;
    started_at: string;
    total_sources: number;
    completed_sources: number;
    successful_sources: number;
    failed_sources: number;
    records_processed: number;
  } | null;
  source_health: {
    healthy: number;
    degraded: number;
    failed: number;
    disabled: number;
    total: number;
  };
  data_counts: {
    cases: number;
    hearings: number;
    judges: number;
  };
  recent_sources: Array<{
    id: number;
    name: string;
    health: string;
    is_active: boolean;
    last_success: string | null;
    last_attempt: string | null;
    failure_count: number;
  }>;
  latest_run: {
    run_id: string;
    status: string;
    started_at: string;
    records_processed: number;
  } | null;
};


const getHealthColor = (status: string): string => {
  switch (status) {
    case "HEALTHY":
      return "text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20";
    case "DEGRADED":
      return "text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/20";
    case "FAILED":
      return "text-destructive bg-destructive/10 border-destructive/20";
    case "DISABLED":
      return "text-muted-foreground bg-muted border-border";
    default:
      return "text-muted-foreground bg-muted border-border";
  }
};

const getStatusBadgeColor = (status: string): string => {
  switch (status?.toUpperCase()) {
    case "RUNNING":
      return "bg-primary/10 text-primary";
    case "SUCCESS":
    case "COMPLETED":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "PARTIAL":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "FAILED":
      return "bg-destructive/10 text-destructive";
    case "QUEUED":
    case "PENDING":
      return "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300";
    default:
      return "bg-muted text-muted-foreground";
  }
};

export default function AdminDataOverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdate, setLastUpdate] = useState(new Date());

  async function loadDashboard() {
    try {
      const response = await adminFetch(`${API_BASE}/admin/data-overview/dashboard`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      setData(payload);
      setError("");
      setLastUpdate(new Date());
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
    const interval = setInterval(loadDashboard, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="route-shell p-8 text-center text-sm text-muted-foreground">Loading dashboard...</div>;

  return (
    <div className="route-shell space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Data Overview</h1>
          <p className="text-muted-foreground text-sm mt-1">Ingestion statistics and data metrics</p>
        </div>
        <button
          onClick={loadDashboard}
          className="btn-press inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-4 bg-destructive/10 text-destructive rounded-xl border border-destructive/30 text-sm">
          Error: {error}
        </div>
      )}

      {/* Active Run Status */}
      {data?.active_run && (
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-6">
          <h2 className="text-base font-semibold mb-4 text-foreground flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" /> Active Ingestion Run
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">Status</p>
              <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold mt-2 ${getStatusBadgeColor(data.active_run.status)}`}>
                {data.active_run.status}
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">Progress</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-primary mt-1.5">{data.active_run.completed_sources}/{data.active_run.total_sources}</p>
              <p className="text-xs text-muted-foreground">sources</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">Success</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-emerald-600 dark:text-emerald-400 mt-1.5">{data.active_run.successful_sources}</p>
              <p className="font-mono tabular-nums text-xs text-muted-foreground">{data.active_run.failed_sources} failed</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">Records</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-foreground mt-1.5">{data.active_run.records_processed.toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-2">
            <FileText className="h-3.5 w-3.5 text-primary" /> Total Cases
          </h3>
          <p className="font-mono tabular-nums text-3xl font-semibold text-foreground">{data?.data_counts.cases.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1.5">Ingested from all sources</p>
        </div>
        <div className="card">
          <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-2">
            <Gavel className="h-3.5 w-3.5 text-primary" /> Total Hearings
          </h3>
          <p className="font-mono tabular-nums text-3xl font-semibold text-foreground">{data?.data_counts.hearings.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1.5">Court proceedings</p>
        </div>
        <div className="card">
          <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-2">
            <Scale className="h-3.5 w-3.5 text-primary" /> Total Judges
          </h3>
          <p className="font-mono tabular-nums text-3xl font-semibold text-foreground">{data?.data_counts.judges.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground mt-1.5">Judicial officers</p>
        </div>
      </div>

      {/* Source Health Summary */}
      <div className="card">
        <h2 className="text-base font-semibold mb-4 text-foreground flex items-center gap-2">
          <HeartPulse className="h-4 w-4 text-primary" /> Source Health Summary
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4 text-center">
            <p className="font-mono tabular-nums text-2xl font-semibold text-emerald-700 dark:text-emerald-300">{data?.source_health.healthy}</p>
            <p className="text-xs font-medium text-emerald-700/80 dark:text-emerald-300/80 mt-1">HEALTHY</p>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 text-center">
            <p className="font-mono tabular-nums text-2xl font-semibold text-amber-700 dark:text-amber-300">{data?.source_health.degraded}</p>
            <p className="text-xs font-medium text-amber-700/80 dark:text-amber-300/80 mt-1">DEGRADED</p>
          </div>
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 text-center">
            <p className="font-mono tabular-nums text-2xl font-semibold text-destructive">{data?.source_health.failed}</p>
            <p className="text-xs font-medium text-destructive/80 mt-1">FAILED</p>
          </div>
          <div className="bg-muted border border-border rounded-lg p-4 text-center">
            <p className="font-mono tabular-nums text-2xl font-semibold text-muted-foreground">{data?.source_health.disabled}</p>
            <p className="text-xs font-medium text-muted-foreground mt-1">DISABLED</p>
          </div>
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 text-center">
            <p className="font-mono tabular-nums text-2xl font-semibold text-primary">{data?.source_health.total}</p>
            <p className="text-xs font-medium text-primary/80 mt-1">TOTAL</p>
          </div>
        </div>
      </div>

      {/* Recent Sources */}
      <div className="card">
        <h2 className="text-base font-semibold mb-4 text-foreground flex items-center gap-2">
          <Database className="h-4 w-4 text-primary" /> Recent Sources
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground font-medium">
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Success</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Failures</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data?.recent_sources.map((src) => (
                <tr key={src.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-foreground">{src.name}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium border ${getHealthColor(src.health)}`}>
                      {src.health}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {src.last_success ? new Date(src.last_success).toLocaleDateString() : "Never"}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium ${src.is_active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                      {src.is_active ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-xs text-foreground">{src.failure_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Latest Run Summary */}
      {data?.latest_run && (
        <div className="card bg-muted/30">
          <h2 className="text-base font-semibold mb-4 text-foreground">Latest Population Run</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">Status</p>
              <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-semibold mt-2 ${getStatusBadgeColor(data.latest_run.status)}`}>
                {data.latest_run.status}
              </span>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">Started</p>
              <p className="font-mono text-xs mt-2 text-foreground">
                {data.latest_run.started_at ? new Date(data.latest_run.started_at).toLocaleString() : "N/A"}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">Records Processed</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-primary mt-1.5">{data.latest_run.records_processed.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">Run ID</p>
              <p className="text-xs font-mono text-muted-foreground mt-2">{data.latest_run.run_id.slice(0, 20)}...</p>
            </div>
          </div>
        </div>
      )}

      <p className="font-mono text-xs text-muted-foreground text-right">Last updated: {lastUpdate.toLocaleTimeString()}</p>
    </div>
  );
}
