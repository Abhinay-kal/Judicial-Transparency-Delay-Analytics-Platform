"use client";

import { useState } from "react";

interface Filters {
  startDate: string;
  endDate: string;
}

interface Props {
  onChange: (filters: Filters) => void;
  defaultFilters: Filters;
}

import { useAnalyticsFilter } from "@/components/analytics/AnalyticsFilterContext";

export function AnalyticsFilter({ onChange, defaultFilters }: Props) {
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const { filters: activeFilters, clearFilters } = useAnalyticsFilter();

  const handleChange = (key: keyof Filters, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onChange(newFilters);
  };

  return (
    <article className="card">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:gap-4">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1.5">
            Start Date
          </label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => handleChange("startDate", e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1.5">
            End Date
          </label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => handleChange("endDate", e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
          />
        </div>
        <button
          onClick={() => {
            const now = new Date();
            const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
            const newFilters = {
              startDate: oneYearAgo.toISOString().split('T')[0],
              endDate: now.toISOString().split('T')[0],
            };
            setFilters(newFilters);
            onChange(newFilters);
          }}
          className="btn-press rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Last 12 Months
        </button>
      </div>

      {(activeFilters.selectedCourt || activeFilters.selectedCaseType) && (
        <div className="mt-4 pt-4 border-t border-border flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Active Filters:</span>
          {activeFilters.selectedCourt && (
            <span className="inline-flex items-center rounded-md bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              Court: {activeFilters.selectedCourt}
            </span>
          )}
          {activeFilters.selectedCaseType && (
            <span className="inline-flex items-center rounded-md bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
              Type: {activeFilters.selectedCaseType}
            </span>
          )}
          <button
            onClick={clearFilters}
            className="ml-auto text-xs font-medium text-destructive hover:underline"
          >
            Clear All
          </button>
        </div>
      )}
    </article>
  );
}
