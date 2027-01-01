"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { API_BASE, adminFetch } from "@/components/api";

type PopulationRunItem = {
  run_id: string;
  trigger_type: string;
  status: string;
  admin_id: number | null;
  started_at: string;
  finished_at: string | null;
  total_sources: number;
  completed_sources: number;
  successful_sources: number;
  failed_sources: number;
  records_processed: number;
  records_failed: number;
  reason?: string | null;
};

type PopulationSourceItem = {
  id: number;
  source_id: number;
  source_name: string;
  status: string;
  task_id?: string | null;
  records_processed: number;
  records_failed: number;
  error_summary?: string | null;
  started_at: string;
  finished_at?: string | null;
};

type PopulationRunDetail = {
  run: PopulationRunItem & { diagnostics?: Record<string, unknown> };
  sources: PopulationSourceItem[];
};

const ACTIVE_STATUSES = new Set(["QUEUED", "RUNNING"]);

export default function AdminPopulationPage() {
  const [adminId, setAdminId] = useState("1");
  const [reason, setReason] = useState("Manual admin population run");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"info" | "error">("info");
  const [runs, setRuns] = useState<PopulationRunItem[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [detail, setDetail] = useState<PopulationRunDetail | null>(null);
  const [isTriggering, setIsTriggering] = useState(false);

  const hasActiveRun = useMemo(() => runs.some((run) => ACTIVE_STATUSES.has(run.status)), [runs]);
  let triggerButtonLabel = "Start population";
  if (hasActiveRun) {
    triggerButtonLabel = "Run in progress";
  } else if (isTriggering) {
    triggerButtonLabel = "Queueing...";
  }

  const loadRuns = useCallback(async () => {
    const response = await adminFetch(`${API_BASE}/admin/population/runs?limit=25&offset=0`);
    const payload = await response.json().catch(() => ({ items: [] }));
    setRuns(payload.items || []);

    if (!selectedRunId && payload.items?.length) {
      setSelectedRunId(payload.items[0].run_id);
    }
  }, [selectedRunId]);

  const loadRunDetail = useCallback(async (runId: string) => {
    const response = await adminFetch(`${API_BASE}/admin/population/runs/${runId}`);
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload) {
      setMessage(payload?.detail || `Failed to load run ${runId}`);
      return;
    }
    setDetail(payload);
  }, []);

  async function triggerPopulationRun() {
    setIsTriggering(true);
    setMessage("");
    setMessageType("info");
    try {
      const response = await adminFetch(`${API_BASE}/admin/population/runs/trigger`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_id: Number(adminId), reason }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessageType("error");
        setMessage(payload.detail || `Failed to trigger population run (HTTP ${response.status})`);
        return;
      }
      setMessageType("info");
      setMessage(
        payload.status === "already_running"
          ? `Run already active: ${payload.run_id}`
          : `Run queued: ${payload.run_id}${payload.mode ? ` (${payload.mode})` : ""}`
      );
      await loadRuns();
      if (payload.run_id) {
        setSelectedRunId(payload.run_id);
        await loadRunDetail(payload.run_id);
      }
    } catch (err) {
      setMessageType("error");
      setMessage(err instanceof Error ? err.message : "Network error while triggering population run");
    } finally {
      setIsTriggering(false);
    }
  }

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  useEffect(() => {
    if (!selectedRunId) {
      return;
    }
    loadRunDetail(selectedRunId);
  }, [selectedRunId, loadRunDetail]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadRuns();
      if (selectedRunId) {
        loadRunDetail(selectedRunId);
      }
    }, hasActiveRun ? 5000 : 15000);
    return () => clearInterval(interval);
  }, [hasActiveRun, selectedRunId, loadRuns, loadRunDetail]);

  return (
    <div className="route-shell space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Admin Population Runs</h1>
          <p className="mt-1 text-sm text-muted-foreground">Start full-source data population and monitor source-level progress.</p>
        </div>
        <Link
          href="/admin/sources-map"
          className="btn-press rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
        >
          View Sources Map &rarr;
        </Link>
      </div>

      <section className="rounded-xl border border-border bg-card text-card-foreground p-4 text-sm">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="text-xs font-medium text-muted-foreground">Admin ID</span>
            <input
              className="mt-1 block w-24 rounded-lg border border-input bg-background px-2.5 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              value={adminId}
              onChange={(event) => setAdminId(event.target.value)}
            />
          </label>
          <label className="block min-w-[260px] flex-1">
            <span className="text-xs font-medium text-muted-foreground">Reason</span>
            <input
              className="mt-1 block w-full rounded-lg border border-input bg-background px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          <button
            className="btn-press rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            onClick={triggerPopulationRun}
            disabled={isTriggering || hasActiveRun}
          >
            {triggerButtonLabel}
          </button>
        </div>
        {message ? (
          <div
            role="status"
            className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium ${
              messageType === "error"
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            }`}
          >
            {message}
          </div>
        ) : null}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-border bg-card text-card-foreground p-4">
          <h2 className="text-sm font-semibold text-foreground">Recent runs</h2>
          <div className="mt-3 space-y-2">
            {runs.map((run) => (
              <button
                key={run.run_id}
                className={`w-full rounded-lg border p-3 text-left text-xs transition-colors ${
                  selectedRunId === run.run_id
                    ? "border-primary bg-primary/5"
                    : "border-border hover:bg-muted/40"
                }`}
                onClick={() => setSelectedRunId(run.run_id)}
              >
                <p className="font-mono font-semibold text-foreground">{run.run_id}</p>
                <p className="mt-0.5 font-mono tabular-nums text-muted-foreground">
                  {run.status} · {run.completed_sources}/{run.total_sources} sources · {run.records_processed} processed
                </p>
              </button>
            ))}
            {runs.length === 0 ? <p className="text-xs text-muted-foreground">No runs found.</p> : null}
          </div>
        </article>

        <article className="rounded-xl border border-border bg-card text-card-foreground p-4">
          <h2 className="text-sm font-semibold text-foreground">Run details</h2>
          {detail ? (
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/40 p-3 border border-border/60">
                <p><span className="text-muted-foreground">Status:</span> <span className="font-mono font-medium text-foreground">{detail.run.status}</span></p>
                <p><span className="text-muted-foreground">Trigger:</span> <span className="font-mono text-foreground">{detail.run.trigger_type}</span></p>
                <p><span className="text-muted-foreground">Sources:</span> <span className="font-mono tabular-nums text-foreground">{detail.run.completed_sources}/{detail.run.total_sources}</span></p>
                <p><span className="text-muted-foreground">Records:</span> <span className="font-mono tabular-nums text-foreground">{detail.run.records_processed} / {detail.run.records_failed} failed</span></p>
              </div>
              <div className="max-h-72 space-y-2 overflow-auto rounded-lg border border-border p-2">
                {detail.sources.map((source) => (
                  <div key={source.id} className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                    <p className="font-semibold text-foreground">{source.source_name}</p>
                    <p className="font-mono tabular-nums text-muted-foreground mt-0.5">
                      {source.status} · {source.records_processed} processed · {source.records_failed} failed
                    </p>
                    {source.error_summary ? <p className="mt-1 text-destructive">{source.error_summary}</p> : null}
                  </div>
                ))}
                {detail.sources.length === 0 ? <p className="text-muted-foreground p-2">No source runs recorded.</p> : null}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">Select a run to inspect progress.</p>
          )}
        </article>
      </section>
    </div>
  );
}
