"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Download, Filter, Search } from "lucide-react";
import { useInView } from "react-intersection-observer";
import { downloadAsCSV } from "@/utils/export";
import { MiniStatsChart } from "./MiniStatsChart";

interface AdvocateItem {
  id: number;
  advocate_uid: string;
  full_name: string;
  total_cases: number;
  avg_adjournment_rate: number | null;
  is_verified: boolean;
}

interface AdvocatesDirectoryProps {
  advocates: AdvocateItem[];
  isLoading: boolean;
}

const PAGE_SIZE = 24;

export function AdvocatesDirectory({ advocates, isLoading }: AdvocatesDirectoryProps) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "cases" | "adjournments">("cases");
  const [filterVerified, setFilterVerified] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const { ref, inView } = useInView({
    threshold: 0.1,
  });

  // Calculate global average for comparative charts
  const globalAvgAdjournment = useMemo(() => {
    const valid = advocates.filter(a => a.avg_adjournment_rate !== null);
    if (valid.length === 0) return 0;
    return valid.reduce((acc, curr) => acc + (curr.avg_adjournment_rate || 0), 0) / valid.length;
  }, [advocates]);

  const filteredAndSorted = useMemo(() => {
    let result = advocates;

    if (filterVerified) {
      result = result.filter(a => a.is_verified);
    }

    if (search) {
      const s = search.toLowerCase();
      result = result.filter(a => a.full_name.toLowerCase().includes(s) || a.advocate_uid.toLowerCase().includes(s));
    }

    result = [...result].sort((a, b) => {
      if (sortBy === "name") return a.full_name.localeCompare(b.full_name);
      if (sortBy === "cases") return b.total_cases - a.total_cases;
      if (sortBy === "adjournments") {
        const rateA = a.avg_adjournment_rate || 0;
        const rateB = b.avg_adjournment_rate || 0;
        return rateB - rateA;
      }
      return 0;
    });

    return result;
  }, [advocates, search, filterVerified, sortBy]);

  const visibleAdvocates = useMemo(() => filteredAndSorted.slice(0, visibleCount), [filteredAndSorted, visibleCount]);

  useEffect(() => {
    if (inView && visibleCount < filteredAndSorted.length) {
      setVisibleCount(prev => prev + PAGE_SIZE);
    }
  }, [inView, filteredAndSorted.length, visibleCount]);

  const fmtPercent = (val: number) => `${(val * 100).toFixed(1)}%`;

  const handleExport = () => {
    const data = filteredAndSorted.map(a => ({
      ID: a.id,
      UID: a.advocate_uid,
      Name: a.full_name,
      TotalCases: a.total_cases,
      AdjournmentRate: a.avg_adjournment_rate !== null ? a.avg_adjournment_rate : "N/A",
      Verified: a.is_verified ? "Yes" : "No"
    }));
    downloadAsCSV(data, "advocates_directory");
  };

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-display text-xl">Advocate directory</h3>
            <p className="text-sm text-ink/70">Overview of advocates across all cases.</p>
          </div>
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-white border border-ink/10 rounded-md hover:bg-ocean/5 hover:text-ocean hover:border-ocean/30 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6 p-3 bg-ink/5 rounded-lg border border-ink/10">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
            <input 
              type="text" 
              placeholder="Search by name or UID..." 
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-ink/10 rounded-md outline-none focus:border-ocean/50"
            />
          </div>
          <div className="flex gap-3">
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 border border-ink/10 rounded-md">
              <Filter className="w-4 h-4 text-ink/40" />
              <select 
                value={sortBy}
                onChange={e => {
                  setSortBy(e.target.value as any);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="text-sm outline-none bg-transparent"
              >
                <option value="cases">Most Cases</option>
                <option value="adjournments">Highest Adjournments</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>
            <label className="flex items-center gap-2 bg-white px-3 py-1.5 border border-ink/10 rounded-md cursor-pointer select-none">
              <input 
                type="checkbox" 
                checked={filterVerified} 
                onChange={e => {
                  setFilterVerified(e.target.checked);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="rounded border-ink/20 text-ocean focus:ring-ocean" 
              />
              <span className="text-sm">Verified Only</span>
            </label>
          </div>
        </div>

        {isLoading && advocates.length === 0 ? (
          <div className="animate-pulse space-y-4">
            <div className="h-24 bg-ink/5 rounded-lg"></div>
            <div className="h-24 bg-ink/5 rounded-lg"></div>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleAdvocates.map((advocate) => (
            <div key={advocate.id} className="rounded-lg border border-ink/10 bg-white p-4 flex flex-col gap-2 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <span className="font-semibold text-ink line-clamp-1" title={advocate.full_name}>{advocate.full_name}</span>
                {advocate.is_verified && (
                  <span className="shrink-0 rounded-full bg-ocean/10 px-2 py-0.5 text-xs text-ocean font-medium" title="Verified Advocate">
                    Verified
                  </span>
                )}
              </div>
              <div className="text-xs text-ink/60 font-mono">{advocate.advocate_uid}</div>
              
              <div className="mt-2 grid grid-cols-2 gap-2 text-sm border-t border-ink/5 pt-3">
                <div>
                  <p className="text-xs text-ink/60">Total Cases</p>
                  <p className="font-medium text-lg">{advocate.total_cases}</p>
                </div>
                <div>
                  <p className="text-xs text-ink/60">Adjournment Rate</p>
                  <p className="font-medium text-lg">
                    {advocate.avg_adjournment_rate !== null ? fmtPercent(advocate.avg_adjournment_rate) : "N/A"}
                  </p>
                </div>
              </div>
              
              {advocate.avg_adjournment_rate !== null && (
                <div className="mt-1">
                  <MiniStatsChart 
                    value={advocate.avg_adjournment_rate} 
                    average={globalAvgAdjournment} 
                    label="vs Avg" 
                    isPercentage 
                  />
                </div>
              )}
            </div>
          ))}
          {!isLoading && visibleAdvocates.length === 0 && (
            <p className="text-sm text-ink/70 col-span-full py-8 text-center bg-ink/5 rounded-lg border border-ink/10 border-dashed">
              No advocates match your filters.
            </p>
          )}
        </div>
        
        {visibleCount < filteredAndSorted.length && (
          <div ref={ref} className="py-6 flex justify-center">
            <div className="w-6 h-6 border-2 border-ocean border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </div>
    </div>
  );
}
