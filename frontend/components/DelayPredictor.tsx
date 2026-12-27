"use client";

import React, { useState, useEffect } from "react";
import { API_BASE } from "@/components/api";
import { InfoTooltip } from "./InfoTooltip";
import { useAnalyticsFilter } from "./analytics/AnalyticsFilterContext";
import { ErrorBoundary } from "./ErrorBoundary";

type PredictionResponse = {
  probability_of_adjournment: number;
  risk_level: string;
  contributing_factors: string[];
};

function DelayPredictorContent() {
  const { filters } = useAnalyticsFilter();
  const [judgeId, setJudgeId] = useState("");
  const [advocateId, setAdvocateId] = useState("");
  const [caseType, setCaseType] = useState(filters.selectedCaseType || "Criminal");
  const [courtId, setCourtId] = useState(filters.selectedCourt || "");
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Sync with context changes
  useEffect(() => {
    if (filters.selectedCaseType) setCaseType(filters.selectedCaseType);
    if (filters.selectedCourt) setCourtId(filters.selectedCourt);
  }, [filters]);

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setPrediction(null);

    try {
      const response = await fetch(`${API_BASE}/ml/predict-delay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judge_id: judgeId ? parseInt(judgeId) : null,
          advocate_id: advocateId ? parseInt(advocateId) : null,
          case_type: caseType || null,
          court_id: courtId ? parseInt(courtId) : null,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch prediction");
      }

      const data = await response.json();
      setPrediction(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card text-card-foreground p-6">
      <h3 className="text-lg font-semibold text-foreground">Predictive Delay Modeling</h3>
      <p className="mt-1 text-sm text-muted-foreground mb-5">
        Estimate the probability of adjournment based on judge, advocate, and case type.
      </p>

      <form onSubmit={handlePredict} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Judge ID (Optional)</label>
            <input
              type="number"
              value={judgeId}
              onChange={(e) => setJudgeId(e.target.value)}
              className="w-full rounded-lg border border-input bg-background text-foreground px-3 py-2 text-sm focus:ring-2 focus:ring-ring focus:outline-none"
              placeholder="e.g. 1"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Advocate ID (Optional)</label>
            <input
              type="number"
              value={advocateId}
              onChange={(e) => setAdvocateId(e.target.value)}
              className="w-full rounded-lg border border-input bg-background text-foreground px-3 py-2 text-sm focus:ring-2 focus:ring-ring focus:outline-none"
              placeholder="e.g. 2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Case Type</label>
            <select
              value={caseType}
              onChange={(e) => setCaseType(e.target.value)}
              className="w-full rounded-lg border border-input bg-background text-foreground px-3 py-2 text-sm focus:ring-2 focus:ring-ring focus:outline-none"
            >
              <option value="Criminal">Criminal</option>
              <option value="Civil">Civil</option>
              <option value="Bail">Bail</option>
              <option value="Writ">Writ</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">Court ID (Optional)</label>
            <input
              type="text"
              value={courtId}
              onChange={(e) => setCourtId(e.target.value)}
              className="w-full rounded-lg border border-input bg-background text-foreground px-3 py-2 text-sm focus:ring-2 focus:ring-ring focus:outline-none"
              placeholder="e.g. 10"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-press w-full rounded-lg bg-primary py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {loading ? "Analyzing..." : "Calculate Risk"}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

      {prediction && (
        <div className="section-enter mt-6 border-t border-border pt-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-foreground">
              Adjournment Probability
              <InfoTooltip id="adj-prob-tooltip" content="Estimated chance this case will be delayed based on historical judge/advocate data." />
            </span>
            <span className={`font-mono tabular-nums text-xl font-semibold ${
              prediction.risk_level === "HIGH" ? "text-destructive" :
              prediction.risk_level === "MEDIUM" ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
            }`}>
              {(prediction.probability_of_adjournment * 100).toFixed(1)}%
            </span>
          </div>

          <div className="mb-2 flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground uppercase">Risk Level:</span>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
              prediction.risk_level === "HIGH" ? "bg-destructive/10 text-destructive" :
              prediction.risk_level === "MEDIUM" ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            }`}>
              {prediction.risk_level}
            </span>
          </div>

          {prediction.contributing_factors.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-medium text-muted-foreground mb-1">Contributing Factors:</p>
              <ul className="list-disc pl-4 text-sm text-foreground/90 space-y-1">
                {prediction.contributing_factors.map((factor, i) => (
                  <li key={i}>{factor}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function DelayPredictor() {
  return (
    <ErrorBoundary>
      <DelayPredictorContent />
    </ErrorBoundary>
  );
}
