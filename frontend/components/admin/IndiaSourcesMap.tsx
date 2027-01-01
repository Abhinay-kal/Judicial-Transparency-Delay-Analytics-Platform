"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import {
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  Search,
  AlertTriangle,
  CheckCircle2,
  MinusCircle,
} from "lucide-react";
import { toast } from "sonner";
import { API_BASE, adminFetch } from "@/components/api";
import { COURT_COORDINATES, formatSourceLabel } from "@/lib/courtCoordinates";

const INDIA_TOPO_JSON = "/india-states.json";

export type SourceMapItem = {
  id: number;
  source_name: string;
  source_type: string;
  base_url: string | null;
  is_active: boolean;
  health_status: string;
  last_http_status: number | null;
  consecutive_failures: number;
  last_success_at: string | null;
  last_attempt_at: string | null;
  run_status: string | null;
  records_processed: number;
  records_failed: number;
  error_summary: string | null;
};

type SourcesMapResponse = {
  timestamp: string;
  latest_run: {
    run_id: string;
    status: string;
    started_at: string | null;
    finished_at: string | null;
  } | null;
  sources: SourceMapItem[];
};

type StatusBucket = "working" | "zero" | "error";

function getStatusBucket(item: SourceMapItem): StatusBucket {
  const status = (item.run_status || "").toUpperCase();
  if (
    status === "FAILED" ||
    status === "PARTIAL" ||
    Boolean(item.error_summary) ||
    item.health_status === "FAILED"
  ) {
    return "error";
  }
  if (item.records_processed > 0) {
    return "working";
  }
  return "zero";
}

const BUCKET_META: Record<
  StatusBucket,
  {
    label: string;
    pinFill: string;
    badgeClass: string;
  }
> = {
  working: {
    label: "Working",
    pinFill: "#15803D",
    badgeClass:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  zero: {
    label: "0 Rows",
    pinFill: "#B45309",
    badgeClass:
      "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  error: {
    label: "Error",
    pinFill: "#B91C1C",
    badgeClass: "border-destructive/30 bg-destructive/10 text-destructive",
  },
};

export function IndiaSourcesMap() {
  const [data, setData] = useState<SourcesMapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | StatusBucket>("all");
  const [query, setQuery] = useState("");
  const [hoveredSource, setHoveredSource] = useState<SourceMapItem | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadSources = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await adminFetch(
        `${API_BASE}/admin/data-overview/sources-map`,
        { cache: "no-store" }
      );
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }
      const payload = (await response.json()) as SourcesMapResponse;
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sources map");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSources();
  }, [loadSources]);

  const cancelCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    cancelCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setHoveredSource(null);
    }, 220);
  };

  const copyError = async (item: SourceMapItem) => {
    const text = item.error_summary || `Source ${item.source_name} returned 0 records (HTTP ${item.last_http_status ?? "N/A"})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      toast.success(`Copied error for ${formatSourceLabel(item.source_name)}`);
      setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 1800);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  const openSource = (url: string | null) => {
    if (!url) {
      toast.error("No source URL configured");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const counts = useMemo(() => {
    const sources = data?.sources ?? [];
    let working = 0;
    let zero = 0;
    let err = 0;
    for (const s of sources) {
      const b = getStatusBucket(s);
      if (b === "working") working++;
      else if (b === "zero") zero++;
      else err++;
    }
    return { total: sources.length, working, zero, error: err };
  }, [data]);

  const filteredSources = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.sources ?? []).filter((s) => {
      if (filter !== "all" && getStatusBucket(s) !== filter) return false;
      if (!q) return true;
      const label = formatSourceLabel(s.source_name).toLowerCase();
      const city = (COURT_COORDINATES[s.source_name]?.city || "").toLowerCase();
      return (
        s.source_name.toLowerCase().includes(q) ||
        label.includes(q) ||
        city.includes(q) ||
        (s.error_summary || "").toLowerCase().includes(q)
      );
    });
  }, [data, filter, query]);

  return (
    <div className="space-y-6">
      {/* Filter & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`btn-press rounded-lg px-3 py-1.5 text-xs font-medium ${
              filter === "all"
                ? "bg-foreground text-background"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            All Sources ({counts.total})
          </button>
          <button
            type="button"
            onClick={() => setFilter("working")}
            className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
              filter === "working"
                ? "bg-emerald-700 text-white"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Working ({counts.working})
          </button>
          <button
            type="button"
            onClick={() => setFilter("zero")}
            className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
              filter === "zero"
                ? "bg-amber-700 text-white"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            0 Rows ({counts.zero})
          </button>
          <button
            type="button"
            onClick={() => setFilter("error")}
            className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
              filter === "error"
                ? "bg-destructive text-destructive-foreground"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-red-500" />
            Errors ({counts.error})
          </button>
        </div>

        <button
          type="button"
          onClick={loadSources}
          disabled={loading}
          className="btn-press inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* Main Split: India Map (7 cols) + Source Ledger (5 cols) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5 text-xs">
              <span className="font-mono font-medium uppercase tracking-wider text-foreground">
                India Judicial Sources Map
              </span>
              <span className="text-muted-foreground">
                Click pin to open source · Hover for error
              </span>
            </div>

            <div className="relative h-[560px] w-full bg-muted/20">
              <ComposableMap
                projection="geoMercator"
                projectionConfig={{
                  scale: 1050,
                  center: [82.5, 22.8],
                }}
                width={760}
                height={560}
                style={{ width: "100%", height: "100%" }}
              >
                <Geographies geography={INDIA_TOPO_JSON}>
                  {({ geographies }) =>
                    geographies.map((geo) => (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        className="fill-muted stroke-border outline-none"
                        strokeWidth={0.6}
                        style={{
                          default: { outline: "none" },
                          hover: { outline: "none" },
                          pressed: { outline: "none" },
                        }}
                      />
                    ))
                  }
                </Geographies>

                {filteredSources.map((src) => {
                  const coord = COURT_COORDINATES[src.source_name];
                  if (!coord) return null;
                  const bucket = getStatusBucket(src);
                  const fill = BUCKET_META[bucket].pinFill;
                  const isHovered = hoveredSource?.id === src.id;

                  return (
                    <Marker
                      key={src.id}
                      coordinates={coord.coordinates}
                      onMouseEnter={() => {
                        cancelCloseTimer();
                        setHoveredSource(src);
                      }}
                      onMouseLeave={scheduleClose}
                      onClick={() => openSource(src.base_url)}
                    >
                      <g className="cursor-pointer">
                        {bucket === "working" && (
                          <circle r={10} fill={fill} fillOpacity={0.18} />
                        )}
                        <circle
                          r={isHovered ? 7.5 : 5.5}
                          fill={fill}
                          stroke="#ffffff"
                          strokeWidth={1.5}
                        />
                      </g>
                    </Marker>
                  );
                })}
              </ComposableMap>

              {/* Legend */}
              <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap gap-3 rounded-lg border border-border bg-card/90 px-3 py-2 text-[11px] text-foreground backdrop-blur">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" /> Working
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#B45309]" /> 0 Rows
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#B91C1C]" /> Error
                </span>
              </div>

              {/* Hover Popover Window (Click error to copy to clipboard) */}
              {hoveredSource && (
                <div
                  onMouseEnter={cancelCloseTimer}
                  onMouseLeave={scheduleClose}
                  className="popover-surface absolute right-3 top-3 z-20 w-[300px] max-w-[calc(100%-1.5rem)] rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {formatSourceLabel(hoveredSource.source_name)}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {hoveredSource.source_name}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${
                        BUCKET_META[getStatusBucket(hoveredSource)].badgeClass
                      }`}
                    >
                      {BUCKET_META[getStatusBucket(hoveredSource)].label}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5 font-mono text-xs tabular-nums">
                    <span className="text-muted-foreground">
                      Processed: <strong className="text-foreground">{hoveredSource.records_processed}</strong>
                    </span>
                    <span className="text-muted-foreground">
                      Failed: <strong className="text-foreground">{hoveredSource.records_failed}</strong>
                    </span>
                  </div>

                  {hoveredSource.base_url && (
                    <a
                      href={hoveredSource.base_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-xs text-primary hover:bg-muted"
                    >
                      <span className="truncate font-mono">{hoveredSource.base_url}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  )}

                  {hoveredSource.error_summary && (
                    <button
                      type="button"
                      onClick={() => copyError(hoveredSource)}
                      className="btn-press mt-2.5 w-full rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-left transition-colors hover:bg-destructive/15"
                      title="Click to copy full error to clipboard"
                    >
                      <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-destructive">
                        <span>Error (Click to Copy)</span>
                        {copiedId === hoveredSource.id ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                            <Check className="h-3 w-3" /> Copied
                          </span>
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </div>
                      <p className="line-clamp-3 break-all font-mono text-[11px] leading-relaxed text-foreground">
                        {hoveredSource.error_summary}
                      </p>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Companion Source Ledger */}
        <div className="lg:col-span-5">
          <div className="flex h-[605px] flex-col overflow-hidden rounded-xl border border-border bg-card">
            <div className="border-b border-border p-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter courts, cities, or errors..."
                  className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div className="flex-1 divide-y divide-border overflow-y-auto">
              {filteredSources.map((src) => {
                const bucket = getStatusBucket(src);
                const meta = BUCKET_META[bucket];
                return (
                  <div
                    key={src.id}
                    onMouseEnter={() => {
                      cancelCloseTimer();
                      setHoveredSource(src);
                    }}
                    className="space-y-1.5 p-3.5 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openSource(src.base_url)}
                        className="group min-w-0 text-left"
                      >
                        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground group-hover:text-primary">
                          {bucket === "working" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : bucket === "zero" ? (
                            <MinusCircle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-destructive" />
                          )}
                          <span className="truncate">{formatSourceLabel(src.source_name)}</span>
                          <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {COURT_COORDINATES[src.source_name]?.city || "India"} · {src.records_processed} rows
                        </p>
                      </button>

                      <span
                        className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    {src.error_summary && (
                      <button
                        type="button"
                        onClick={() => copyError(src)}
                        className="btn-press flex w-full items-center justify-between gap-2 rounded-md border border-destructive/20 bg-destructive/5 px-2.5 py-1.5 text-left font-mono text-[11px] text-destructive hover:bg-destructive/10"
                        title="Click to copy error"
                      >
                        <span className="truncate">{src.error_summary}</span>
                        {copiedId === src.id ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 shrink-0" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}

              {!loading && filteredSources.length === 0 && (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  No sources match your current filter.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
