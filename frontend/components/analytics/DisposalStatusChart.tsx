"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { API_BASE } from "@/components/api";

interface DisposalData {
  status: string;
  count: number;
}


export function DisposalStatusChart() {
  const [data, setData] = useState<DisposalData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE}/analytics/cases/disposal-status`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Failed to fetch disposal status: ${response.status}`);
        }
        interface DisposalResponse {
          disposal_distribution: {
            by_status: Array<{ status: string; count: number; percentage: number }>;
          };
        }
        const result = (await response.json()) as DisposalResponse;
        const chartData = (result.disposal_distribution?.by_status || []).map(
          (item: { status: string; count: number }) => ({
            status: item.status.charAt(0).toUpperCase() + item.status.slice(1),
            count: item.count,
          })
        );
        setData(chartData);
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

  if (data.length === 0) {
    return (
      <article className="card">
        <h3 className="mb-4 text-base font-semibold text-foreground">Disposal Status Distribution</h3>
        <div className="text-center text-sm text-muted-foreground py-12">No data available</div>
      </article>
    );
  }

  return (
    <article className="card">
      <h3 className="mb-4 text-base font-semibold text-foreground">Disposal Status Distribution</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis dataKey="status" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={false} tickLine={false} />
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
          <Bar dataKey="count" fill="#d1764f" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </article>
  );
}
