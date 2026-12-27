"use client";

import { FormEvent, useState } from "react";
import { API_BASE } from "@/components/api";

interface BatchAnalysisResult {
  total_cases_analyzed: number;
  success_count: number;
  error_count: number;
  results: Array<{
    case_id: number;
    case_number: string;
    probability: number;
    risk_level: string;
    confidence: number;
  }>;
  summary_stats: {
    mean: number;
    std: number;
    min: number;
    max: number;
    median: number;
  };
  analysis_timestamp: string;
}


export function BatchDelayAnalysis() {
  const [caseIdsInput, setCaseIdsInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BatchAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    try {
      setLoading(true);
      setError(null);

      // Parse case IDs
      const caseIds = caseIdsInput
        .split(/[\s,\n]+/)
        .map((id) => parseInt(id.trim()))
        .filter((id) => !isNaN(id));

      if (caseIds.length === 0) {
        setError("Please enter at least one case ID");
        setLoading(false);
        return;
      }

      if (caseIds.length > 1000) {
        setError("Maximum 1000 cases per batch analysis");
        setLoading(false);
        return;
      }

      // Call batch API
      const response = await fetch(`${API_BASE}/delay-detection/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ case_ids: caseIds }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = (await response.json()) as BatchAnalysisResult;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <h3 className="font-semibold text-base text-foreground mb-4">Batch Delay Analysis</h3>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-2">
              Case IDs (comma or newline separated, max 1000)
            </label>
            <textarea
              value={caseIdsInput}
              onChange={(e) => setCaseIdsInput(e.target.value)}
              placeholder="Enter case IDs: 123, 456, 789&#10;or paste one per line"
              className="w-full h-32 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground p-3 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              disabled={loading}
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading || !caseIdsInput.trim()}
              className="btn-press flex-1 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors"
            >
              {loading ? "Analyzing..." : "Analyze Cases"}
            </button>
            <button
              type="button"
              onClick={() => {
                setCaseIdsInput("");
                setResult(null);
                setError(null);
              }}
              className="btn-press rounded-lg border border-border bg-background text-foreground px-4 py-2 text-sm font-medium hover:bg-muted/60 transition-colors"
            >
              Clear
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
            <p className="text-sm text-destructive font-medium">Error</p>
            <p className="text-sm text-destructive/90">{error}</p>
          </div>
        )}
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="card space-y-3">
            <p className="font-semibold text-base text-foreground">Analysis Summary</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Total Cases</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-primary">{result.total_cases_analyzed}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Successful</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-emerald-600 dark:text-emerald-400">{result.success_count}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Failed</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-destructive">{result.error_count}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Avg Probability</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-foreground">
                  {result.summary_stats.mean.toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <div className="card space-y-3">
            <p className="font-semibold text-base text-foreground">Statistics</p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Minimum</p>
                <p className="font-mono tabular-nums font-semibold text-foreground">{result.summary_stats.min.toFixed(1)}%</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Median</p>
                <p className="font-mono tabular-nums font-semibold text-foreground">{result.summary_stats.median.toFixed(1)}%</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Mean</p>
                <p className="font-mono tabular-nums font-semibold text-foreground">{result.summary_stats.mean.toFixed(1)}%</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Std Dev</p>
                <p className="font-mono tabular-nums font-semibold text-foreground">{result.summary_stats.std.toFixed(1)}%</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Maximum</p>
                <p className="font-mono tabular-nums font-semibold text-foreground">{result.summary_stats.max.toFixed(1)}%</p>
              </div>
            </div>
          </div>

          {/* Results Table */}
          {result.results.length > 0 && (
            <div className="card space-y-3 overflow-x-auto">
              <p className="font-semibold text-base text-foreground">Individual Results</p>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">Case #</th>
                    <th className="text-right py-2 px-3 font-medium text-muted-foreground">Probability</th>
                    <th className="text-right py-2 px-3 font-medium text-muted-foreground">Confidence</th>
                    <th className="text-center py-2 px-3 font-medium text-muted-foreground">Risk Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {result.results.slice(0, 20).map((res) => (
                    <tr key={res.case_id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-2.5 px-3 font-mono text-primary">
                        {res.case_number}
                      </td>
                      <td className="text-right py-2.5 px-3 font-mono tabular-nums font-semibold text-foreground">{res.probability.toFixed(1)}%</td>
                      <td className="text-right py-2.5 px-3 font-mono tabular-nums text-muted-foreground">
                        {(res.confidence * 100).toFixed(0)}%
                      </td>
                      <td className="text-center py-2.5 px-3">
                        <RiskLevelBadge risk={res.risk_level} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {result.results.length > 20 && (
                <p className="text-xs text-muted-foreground italic">
                  Showing 20 of {result.results.length} results
                </p>
              )}
            </div>
          )}

          {/* Timestamp */}
          <p className="text-xs font-mono tabular-nums text-muted-foreground text-center">
            Analysis performed: {new Date(result.analysis_timestamp).toLocaleString()}
          </p>
        </div>
      )}
    </div>
  );
}

function RiskLevelBadge({ risk }: { risk: string }) {
  const colors = {
    low: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20",
    moderate: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20",
    high: "bg-orange-500/10 text-orange-700 dark:text-orange-300 border border-orange-500/20",
    extreme: "bg-destructive/10 text-destructive border border-destructive/20",
  };
  const color = colors[risk as keyof typeof colors] || colors.low;
  return (
    <span className={`text-xs font-medium px-2.5 py-0.5 rounded-md ${color}`}>
      {risk.charAt(0).toUpperCase() + risk.slice(1)}
    </span>
  );
}
