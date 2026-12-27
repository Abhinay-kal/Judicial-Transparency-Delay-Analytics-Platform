"use client";

import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from "recharts";
import { API_BASE } from "@/components/api";

interface DistributionItem {
  court_name?: string;
  state?: string;
  case_count?: number;
}


import { useAnalyticsFilter } from "@/components/analytics/AnalyticsFilterContext";

const COLORS = ["#245e6f", "#d1764f", "#0ea5e9", "#f59e0b", "#6366f1"];

interface Props {
  groupBy?: "court" | "state";
}

export function CaseDistributionChart({ groupBy = "court" }: Props) {
  const [data, setData] = useState<Array<{ name: string; value: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { setFilter } = useAnalyticsFilter();

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const endpoint = groupBy === "court" ? "by-court" : "by-state";
        const response = await fetch(`${API_BASE}/analytics/cases/${endpoint}`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Failed to fetch distribution: ${response.status}`);
        }
        const result = (await response.json()) as DistributionItem[];
        const items = result.map((item) => ({
          name: groupBy === "court" ? (item.court_name || "Unknown") : (item.state || "Unknown"),
          value: item.case_count || 0,
        }));
        setData(items);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [groupBy]);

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
      <h3 className="mb-1 text-base font-semibold text-foreground">
        Cases by {groupBy === "court" ? "Court" : "State"}
      </h3>
      <p className="mb-3 text-xs text-muted-foreground">Click a slice to filter the dashboard</p>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            outerRadius={88}
            fill="#8884d8"
            dataKey="value"
            onClick={(entry) => {
              if (groupBy === "court") {
                setFilter("selectedCourt", entry.name);
              }
            }}
            className="cursor-pointer"
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--popover))",
              borderColor: "hsl(var(--border))",
              borderRadius: "8px",
              color: "hsl(var(--popover-foreground))",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
        </PieChart>
      </ResponsiveContainer>
    </article>
  );
}
