"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { API_BASE } from "@/components/api";

interface BaselineResponse {
  status: string;
  density_mean: number;
  density_std: number;
  party_score_mean: number;
  party_score_std: number;
  dormancy_cv_mean: number;
  dormancy_cv_std: number;
  bench_hunting_mean: number;
  bench_hunting_std: number;
  sample_size: number;
  calculation_date: string;
}


export function BaselineMetrics() {
  const [baseline, setBaseline] = useState<BaselineResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recalculating, setRecalculating] = useState(false);

  async function fetchBaseline(recalculate = false) {
    try {
      setLoading(true);
      const url = new URL(`${API_BASE}/delay-detection/baseline`);
      if (recalculate) {
        url.searchParams.append("recalculate", "true");
      }
      const response = await fetch(url.toString(), { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Failed to fetch baseline: ${response.status}`);
      }
      const data = (await response.json()) as BaselineResponse;
      setBaseline(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchBaseline();
  }, []);

  async function handleRecalculate() {
    setRecalculating(true);
    await fetchBaseline(true);
    setRecalculating(false);
  }

  if (loading && !baseline) {
    return (
      <div className="card space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-muted rounded-lg" />
        <div className="h-64 bg-muted rounded-lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card bg-destructive/10 border border-destructive/30 p-4 rounded-xl">
        <p className="font-semibold text-destructive">Error Loading Baseline</p>
        <p className="text-sm text-destructive/90 mt-1">{error}</p>
      </div>
    );
  }

  if (!baseline) {
    return (
      <div className="card p-6 text-center">
        <p className="text-sm text-muted-foreground">No baseline data available</p>
      </div>
    );
  }

  // Prepare chart data
  const chartData = [
    {
      metric: "Adjournment\nDensity",
      mean: baseline.density_mean,
      std: baseline.density_std,
    },
    {
      metric: "Party Score",
      mean: baseline.party_score_mean,
      std: baseline.party_score_std,
    },
    {
      metric: "Dormancy CV",
      mean: baseline.dormancy_cv_mean,
      std: baseline.dormancy_cv_std,
    },
    {
      metric: "Bench Hunting",
      mean: baseline.bench_hunting_mean,
      std: baseline.bench_hunting_std,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-base text-foreground">Population Baseline</h3>
            <p className="text-sm text-muted-foreground">Population-wide metrics for anomaly detection</p>
          </div>
          <button
            onClick={handleRecalculate}
            disabled={recalculating}
            className="btn-press rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/60 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {recalculating ? "Recalculating..." : "Recalculate"}
          </button>
        </div>

        {/* Key Statistics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="space-y-1 p-3.5 rounded-lg bg-muted/40 border border-border/60">
            <p className="text-xs font-medium text-muted-foreground">Sample Size</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-primary">{baseline.sample_size.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">cases analyzed</p>
          </div>

          <div className="space-y-1 p-3.5 rounded-lg bg-muted/40 border border-border/60">
            <p className="text-xs font-medium text-muted-foreground">Adj. Density</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-foreground">
              {baseline.density_mean.toFixed(3)}
              <span className="text-xs font-normal text-muted-foreground"> ± {baseline.density_std.toFixed(3)}</span>
            </p>
            <p className="text-xs text-muted-foreground">mean ± std</p>
          </div>

          <div className="space-y-1 p-3.5 rounded-lg bg-muted/40 border border-border/60">
            <p className="text-xs font-medium text-muted-foreground">Party Score</p>
            <p className="font-mono tabular-nums text-xl font-semibold text-foreground">
              {baseline.party_score_mean.toFixed(3)}
              <span className="text-xs font-normal text-muted-foreground"> ± {baseline.party_score_std.toFixed(3)}</span>
            </p>
            <p className="text-xs text-muted-foreground">mean ± std</p>
          </div>

          <div className="space-y-1 p-3.5 rounded-lg bg-muted/40 border border-border/60">
            <p className="text-xs font-medium text-muted-foreground">Last Updated</p>
            <p className="text-xs font-mono tabular-nums text-foreground">
              {new Date(baseline.calculation_date).toLocaleDateString()}
            </p>
            <p className="text-xs font-mono tabular-nums text-muted-foreground">
              {new Date(baseline.calculation_date).toLocaleTimeString()}
            </p>
          </div>
        </div>

        {/* Chart */}
        <div className="space-y-3">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Feature Distribution</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 24, left: 150, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="metric"
                width={140}
                tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                interval={0}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  borderColor: "hsl(var(--border))",
                  borderRadius: "8px",
                  color: "hsl(var(--popover-foreground))",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ paddingTop: "12px", fontSize: "12px" }} />
              <Bar dataKey="mean" fill="hsl(var(--primary))" name="Mean Value" radius={[0, 4, 4, 0]} />
              <Bar dataKey="std" fill="hsl(var(--muted-foreground) / 0.45)" name="Standard Deviation" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Details Table */}
        <div className="space-y-3 overflow-x-auto">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Feature Details</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 px-3 font-medium text-muted-foreground">Metric</th>
                <th className="text-right py-2 px-3 font-medium text-muted-foreground">Mean</th>
                <th className="text-right py-2 px-3 font-medium text-muted-foreground">Std Dev</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              <tr>
                <td className="py-2.5 px-3 text-foreground">Adjournment Density</td>
                <td className="text-right py-2.5 px-3 font-mono tabular-nums text-foreground">{baseline.density_mean.toFixed(4)}</td>
                <td className="text-right py-2.5 px-3 font-mono tabular-nums text-muted-foreground">{baseline.density_std.toFixed(4)}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-foreground">Party Driven Score</td>
                <td className="text-right py-2.5 px-3 font-mono tabular-nums text-foreground">{baseline.party_score_mean.toFixed(4)}</td>
                <td className="text-right py-2.5 px-3 font-mono tabular-nums text-muted-foreground">{baseline.party_score_std.toFixed(4)}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-foreground">Dormancy CV</td>
                <td className="text-right py-2.5 px-3 font-mono tabular-nums text-foreground">{baseline.dormancy_cv_mean.toFixed(4)}</td>
                <td className="text-right py-2.5 px-3 font-mono tabular-nums text-muted-foreground">{baseline.dormancy_cv_std.toFixed(4)}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 text-foreground">Bench Hunting Index</td>
                <td className="text-right py-2.5 px-3 font-mono tabular-nums text-foreground">{baseline.bench_hunting_mean.toFixed(4)}</td>
                <td className="text-right py-2.5 px-3 font-mono tabular-nums text-muted-foreground">{baseline.bench_hunting_std.toFixed(4)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Information */}
        <div className="p-3.5 bg-primary/5 border border-primary/20 rounded-lg">
          <p className="text-xs font-semibold text-foreground mb-1">About Baseline</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Population baseline is calculated from <span className="font-mono tabular-nums text-foreground">{baseline.sample_size.toLocaleString()}</span> cases.
            It serves as the reference point for detecting anomalies. Individual cases with metrics
            significantly different from this baseline are flagged as potential deliberate delay.
          </p>
        </div>
      </div>
    </div>
  );
}
