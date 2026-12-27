"use client";

import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { API_BASE } from "@/components/api";

interface TrendData {
  month: string;
  cases_filed: number;
}


export function TrendChart() {
  const [data, setData] = useState<TrendData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE}/analytics/cases/trend/12-months`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Failed to fetch trend: ${response.status}`);
        }
        interface TrendResponse {
          months: string[];
          data: number[];
        }
        const result = (await response.json()) as TrendResponse;
        if (result.months && result.data && Array.isArray(result.months) && Array.isArray(result.data)) {
          const chartData = result.data.map((count: number, idx: number) => ({
            month: result.months[idx] || `Month ${idx + 1}`,
            cases_filed: count,
          }));
          setData(chartData);
        } else {
          setData([]);
        }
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
    return <article className="card h-96 animate-pulse" />;
  }

  if (data.length === 0) {
    return (
      <article className="card">
        <h3 className="mb-4 text-base font-semibold text-foreground">12-Month Case Filing Trend</h3>
        <div className="text-center text-sm text-muted-foreground py-12">No data available</div>
      </article>
    );
  }

  return (
    <article className="card">
      <h3 className="mb-4 text-base font-semibold text-foreground">12-Month Case Filing Trend</h3>
      <ResponsiveContainer width="100%" height={350}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={false} tickLine={false} />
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
          <Line
            type="monotone"
            dataKey="cases_filed"
            stroke="hsl(var(--primary))"
            dot={{ fill: "#d1764f", r: 4 }}
            strokeWidth={2}
          />
        </LineChart>
      </ResponsiveContainer>
    </article>
  );
}
