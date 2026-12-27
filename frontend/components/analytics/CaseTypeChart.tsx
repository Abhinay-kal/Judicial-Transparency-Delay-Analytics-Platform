"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { API_BASE } from "@/components/api";

interface CaseTypeData {
  case_type: string;
  case_count: number;
}


import { useAnalyticsFilter } from "@/components/analytics/AnalyticsFilterContext";

export function CaseTypeChart() {
  const [data, setData] = useState<CaseTypeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { setFilter } = useAnalyticsFilter();

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE}/analytics/cases/by-type`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Failed to fetch case types: ${response.status}`);
        }
        const result = (await response.json()) as CaseTypeData[];
        setData(result);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (error) {
    return (
      <article className="card">
        <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3 text-sm text-destructive">
          Failed to load chart: {error}
        </div>
      </article>
    );
  }

  if (loading) {
    return <article className="card h-80 animate-pulse" />;
  }

  return (
    <article className="card">
      <h3 className="mb-1 text-base font-semibold text-foreground">Cases by Type</h3>
      <p className="mb-3 text-xs text-muted-foreground">Click a bar to filter the dashboard</p>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis dataKey="case_type" height={60} angle={-35} textAnchor="end" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={false} tickLine={false} />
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
          <Bar
            dataKey="case_count"
            fill="hsl(var(--primary))"
            radius={[4, 4, 0, 0]}
            onClick={(entry) => setFilter("selectedCaseType", entry.case_type)}
            className="cursor-pointer"
          />
        </BarChart>
      </ResponsiveContainer>
    </article>
  );
}
