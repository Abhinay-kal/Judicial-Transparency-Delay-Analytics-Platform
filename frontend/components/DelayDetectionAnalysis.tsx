"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AlertTriangle } from "lucide-react";
import { API_BASE } from "@/components/api";

const RiskBadge = dynamic(
  () => import("./RiskBadge").then((module) => module.RiskBadge),
  { ssr: false, loading: () => <div className="h-6 w-20 bg-muted rounded-md animate-pulse" /> }
);

const AnalysisChart = dynamic(
  () => import("./AnalysisChart").then((module) => module.AnalysisChart),
  { ssr: false, loading: () => <div className="h-64 bg-muted rounded-xl animate-pulse" /> }
);

interface DelayAnalysisResponse {
  status: string;
  case_id: number;
  case_number: string;
  probability: number; // 0-100
  percentile: number; // 0-100
  risk_level: "low" | "moderate" | "high" | "extreme";
  confidence: number; // 0.3-1.0
  primary_drivers: string[];
  anomalies: string[];
  explanation: string;
  analysis_timestamp: string;
}

interface CaseFeatureValues {
  case_id: number;
  case_number: string;
  adjournment_density: number;
  party_driven_score: number;
  dormancy_cv: number;
  bench_hunting_index: number;
}


export function DelayDetectionAnalysis({ caseId }: { caseId: number }) {
  const [analysis, setAnalysis] = useState<DelayAnalysisResponse | null>(null);
  const [features, setFeatures] = useState<CaseFeatureValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    async function fetchAnalysis() {
      try {
        setLoading(true);
        const res = await fetch(
          `${API_BASE}/delay-detection/case/${caseId}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          throw new Error(`Failed to fetch analysis: ${res.status}`);
        }
        const data = (await res.json()) as DelayAnalysisResponse;
        setAnalysis(data);

        // Fetch features for debugging
        const featureRes = await fetch(
          `${API_BASE}/delay-detection/case/${caseId}/features`,
          { cache: "no-store" }
        );
        if (featureRes.ok) {
          const featureData = (await featureRes.json()) as CaseFeatureValues;
          setFeatures(featureData);
        }

        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
        setAnalysis(null);
      } finally {
        setLoading(false);
      }
    }

    fetchAnalysis();
  }, [caseId]);

  if (loading) {
    return (
      <div className="card space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-muted rounded-lg" />
        <div className="h-32 bg-muted rounded-lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card bg-destructive/10 border border-destructive/30 p-4 rounded-xl">
        <p className="font-semibold text-destructive">Analysis Error</p>
        <p className="text-sm text-destructive/90 mt-1">{error}</p>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="card p-6 text-center">
        <p className="text-sm text-muted-foreground">No analysis available for this case</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Analysis Card */}
      <div className="card space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-base text-foreground">Deliberate Delay Detection</h3>
            <p className="text-sm font-mono text-muted-foreground">Case {analysis.case_number}</p>
          </div>
          <RiskBadge riskLevel={analysis.risk_level} probability={analysis.probability} />
        </div>

        {/* Probability Display */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1 p-3.5 rounded-lg bg-muted/40 border border-border/60">
            <p className="text-xs font-medium text-muted-foreground">Delay Probability</p>
            <div className="flex items-baseline gap-2">
              <span className="font-mono tabular-nums text-3xl font-semibold text-primary">{analysis.probability.toFixed(1)}%</span>
              <span className="font-mono tabular-nums text-xs text-muted-foreground">
                Percentile: {analysis.percentile.toFixed(0)}th
              </span>
            </div>
          </div>

          <div className="space-y-1 p-3.5 rounded-lg bg-muted/40 border border-border/60">
            <p className="text-xs font-medium text-muted-foreground">Model Confidence</p>
            <div className="flex items-baseline gap-2">
              <span className="font-mono tabular-nums text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
                {(analysis.confidence * 100).toFixed(0)}%
              </span>
              <span className="font-mono tabular-nums text-xs text-muted-foreground">
                ({analysis.confidence.toFixed(2)})
              </span>
            </div>
          </div>
        </div>

        {/* Analysis Chart */}
        {features && (
          <div>
            <AnalysisChart features={features} probability={analysis.probability} />
          </div>
        )}

        {/* Primary Drivers */}
        {analysis.primary_drivers.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Primary Drivers</p>
            <ul className="space-y-1.5">
              {analysis.primary_drivers.map((driver, idx) => (
                <li key={idx} className="text-sm text-foreground flex items-center gap-2">
                  <span className="h-1.5 w-1.5 bg-primary rounded-full shrink-0" />
                  {driver}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Anomalies */}
        {analysis.anomalies.length > 0 && (
          <div className="space-y-2 p-3.5 bg-amber-500/10 rounded-lg border border-amber-500/20">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">Detected Anomalies</p>
            <ul className="space-y-1.5">
              {analysis.anomalies.map((anomaly, idx) => (
                <li key={idx} className="text-sm text-amber-800 dark:text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  {anomaly}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Explanation */}
        <div className="space-y-1.5 p-3.5 bg-primary/5 rounded-lg border border-primary/20">
          <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Analysis Summary</p>
          <p className="text-sm text-muted-foreground leading-relaxed">{analysis.explanation}</p>
        </div>

        {/* Additional Details Toggle */}
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="text-sm text-primary hover:underline font-medium"
        >
          {showDetails ? "Hide" : "Show"} Feature Details
        </button>

        {/* Feature Details */}
        {showDetails && features && (
          <div className="space-y-3 p-4 bg-muted/40 rounded-lg border border-border">
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Feature Values</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Adjournment Density</p>
                <p className="font-mono tabular-nums text-foreground">{features.adjournment_density.toFixed(3)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Party Driven Score</p>
                <p className="font-mono tabular-nums text-foreground">{features.party_driven_score.toFixed(3)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Dormancy CV</p>
                <p className="font-mono tabular-nums text-foreground">{features.dormancy_cv.toFixed(3)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Bench Hunting Index</p>
                <p className="font-mono tabular-nums text-foreground">{features.bench_hunting_index.toFixed(3)}</p>
              </div>
            </div>
          </div>
        )}

        {/* Timestamp */}
        <p className="text-xs font-mono tabular-nums text-muted-foreground border-t border-border pt-3">
          Analysis performed: {new Date(analysis.analysis_timestamp).toLocaleString()}
        </p>
      </div>
    </div>
  );
}
