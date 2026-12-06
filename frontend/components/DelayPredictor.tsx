"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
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
    <div className="rounded-xl border border-ink/10 dark:border-white/10 bg-white dark:bg-gray-900 p-6 shadow-sm">
      <h3 className="font-display text-xl font-bold text-ink dark:text-white">Predictive Delay Modeling</h3>
      <p className="mt-1 text-sm text-ink/60 dark:text-white/60 mb-6">
        Estimate the probability of adjournment based on judge, advocate, and case type.
      </p>

      <form onSubmit={handlePredict} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink/70 dark:text-white/70 mb-1">Judge ID (Optional)</label>
            <input
              type="number"
              value={judgeId}
              onChange={(e) => setJudgeId(e.target.value)}
              className="w-full rounded-lg border border-ink/20 dark:border-white/20 bg-transparent dark:text-white p-2 text-sm focus:ring-1 focus:ring-ocean focus:outline-none"
              placeholder="e.g. 1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink/70 dark:text-white/70 mb-1">Advocate ID (Optional)</label>
            <input
              type="number"
              value={advocateId}
              onChange={(e) => setAdvocateId(e.target.value)}
              className="w-full rounded-lg border border-ink/20 dark:border-white/20 bg-transparent dark:text-white p-2 text-sm focus:ring-1 focus:ring-ocean focus:outline-none"
              placeholder="e.g. 2"
            />
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink/70 dark:text-white/70 mb-1">Case Type</label>
            <select
              value={caseType}
              onChange={(e) => setCaseType(e.target.value)}
              className="w-full rounded-lg border border-ink/20 dark:border-white/20 bg-transparent dark:bg-gray-800 dark:text-white p-2 text-sm focus:ring-1 focus:ring-ocean focus:outline-none"
            >
              <option value="Criminal">Criminal</option>
              <option value="Civil">Civil</option>
              <option value="Bail">Bail</option>
              <option value="Writ">Writ</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink/70 dark:text-white/70 mb-1">Court ID (Optional)</label>
            <input
              type="text"
              value={courtId}
              onChange={(e) => setCourtId(e.target.value)}
              className="w-full rounded-lg border border-ink/20 dark:border-white/20 bg-transparent dark:text-white p-2 text-sm focus:ring-1 focus:ring-ocean focus:outline-none"
              placeholder="e.g. 10"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-ocean py-2 font-semibold text-white transition-colors hover:bg-ocean/90 disabled:opacity-50"
        >
          {loading ? "Analyzing..." : "Calculate Risk"}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-500 dark:text-red-400">{error}</p>}

      {prediction && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 border-t border-ink/10 dark:border-white/10 pt-4"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-ink dark:text-white">
              Adjournment Probability
              <InfoTooltip id="adj-prob-tooltip" content="Estimated chance this case will be delayed based on historical judge/advocate data." />
            </span>
            <span className={`text-xl font-bold ${
              prediction.risk_level === "HIGH" ? "text-red-600 dark:text-red-400" :
              prediction.risk_level === "MEDIUM" ? "text-orange-500 dark:text-orange-400" : "text-green-600 dark:text-green-400"
            }`}>
              {(prediction.probability_of_adjournment * 100).toFixed(1)}%
            </span>
          </div>
          
          <div className="mb-2">
            <span className="text-xs font-semibold text-ink/70 dark:text-white/70 uppercase">Risk Level: </span>
            <span className={`text-xs font-bold px-2 py-1 rounded ${
              prediction.risk_level === "HIGH" ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400" :
              prediction.risk_level === "MEDIUM" ? "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400" : "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
            }`}>
              {prediction.risk_level}
            </span>
          </div>

          {prediction.contributing_factors.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-ink/70 dark:text-white/70 mb-1">Contributing Factors:</p>
              <ul className="list-disc pl-4 text-sm text-ink/80 dark:text-white/80 space-y-1">
                {prediction.contributing_factors.map((factor, i) => (
                  <li key={i}>{factor}</li>
                ))}
              </ul>
            </div>
          )}
        </motion.div>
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
