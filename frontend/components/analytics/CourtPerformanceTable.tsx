"use client";

import { useEffect, useState, useMemo } from "react";
import { API_BASE } from "@/components/api";
import { DataTable } from "../DataTable";
import { ColumnDef } from "@tanstack/react-table";

interface CourtPerformance {
  court_id: number;
  court_name: string;
  total_cases: number;
  disposed_cases: number;
  pending_cases: number;
  disposal_rate: number;
}

interface PerformanceResponse {
  courts: CourtPerformance[];
}

export function CourtPerformanceTable() {
  const [data, setData] = useState<CourtPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const response = await fetch(`${API_BASE}/analytics/courts/performance`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Failed to fetch court performance: ${response.status}`);
        }
        const result = (await response.json()) as PerformanceResponse;
        setData(result.courts || []);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
        setData([]);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const columns = useMemo<any[]>(
    () => [
      {
        accessorKey: "court_name",
        header: "Court",
        cell: (info: any) => <span className="font-medium">{info.getValue() as string}</span>,
      },
      {
        accessorKey: "total_cases",
        header: "Total Cases",
        cell: (info: any) => (info.getValue() as number)?.toLocaleString() ?? 0,
      },
      {
        accessorKey: "disposal_rate",
        header: "Disposal Rate",
        cell: (info: any) => `${(info.getValue() as number)?.toFixed(2) ?? 0}%`,
      },
    ],
    []
  );

  if (error) {
    return (
      <article className="card">
        <div className="rounded-lg bg-destructive/10 border border-destructive/30 p-3 text-sm text-destructive">
          Failed to load court performance: {error}
        </div>
      </article>
    );
  }

  if (loading) {
    return (
      <article className="card">
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded bg-muted" />
          ))}
        </div>
      </article>
    );
  }

  return (
    <article className="card overflow-hidden">
      <h3 className="mb-4 text-base font-semibold text-foreground">Court Performance Metrics</h3>
      <DataTable columns={columns} data={data} filename="court_performance.csv" />
    </article>
  );
}
