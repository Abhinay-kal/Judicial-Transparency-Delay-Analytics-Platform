"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Download, Filter, Search } from "lucide-react";
import { useInView } from "react-intersection-observer";
import { downloadAsCSV } from "@/utils/export";

interface JudgeItem {
  id: number;
  name: string;
}

interface JudgesDirectoryProps {
  judges: JudgeItem[];
  isLoading: boolean;
  selectedJudgeId: number | null;
  onSelectJudge: (id: number) => void;
  judgeStats: any; // Using any for brevity here, should ideally type it based on parent
  isLoadingStats: boolean;
}

const PAGE_SIZE = 24;

export function JudgesDirectory({ 
  judges, 
  isLoading, 
  selectedJudgeId, 
  onSelectJudge,
  judgeStats,
  isLoadingStats 
}: JudgesDirectoryProps) {
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const { ref, inView } = useInView({
    threshold: 0.1,
  });

  const filtered = useMemo(() => {
    if (!search) return judges;
    const s = search.toLowerCase();
    return judges.filter(j => j.name.toLowerCase().includes(s));
  }, [judges, search]);

  const visibleJudges = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  useEffect(() => {
    if (inView && visibleCount < filtered.length) {
      setVisibleCount(prev => prev + PAGE_SIZE);
    }
  }, [inView, filtered.length, visibleCount]);

  const fmtPercent = (val: number) => `${(val * 100).toFixed(1)}%`;

  const handleExport = () => {
    // Only exporting basic list since stats are fetched individually for judges in the current API architecture
    const data = filtered.map(j => ({
      ID: j.id,
      Name: j.name,
    }));
    downloadAsCSV(data, "judges_directory");
  };

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-display text-xl">Judge directory</h3>
            <p className="text-sm text-ink/70">Select a judge to load performance stats.</p>
          </div>
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-white border border-ink/10 rounded-md hover:bg-ocean/5 hover:text-ocean hover:border-ocean/30 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export List
          </button>
        </div>

        <div className="relative mb-6">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
          <input 
            type="text" 
            placeholder="Search judges by name..." 
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-ink/10 rounded-md outline-none focus:border-ocean/50"
          />
        </div>

        {isLoading && judges.length === 0 ? <div className="h-32 bg-ink/5 rounded-lg animate-pulse" /> : null}
        
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-[400px] overflow-y-auto p-1 scrollbar-thin">
          {visibleJudges.map((judge) => (
            <button
              key={judge.id}
              className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                selectedJudgeId === judge.id 
                  ? "border-ocean/60 bg-ocean/10 shadow-sm" 
                  : "border-ink/10 bg-white hover:border-ink/30"
              }`}
              onClick={() => onSelectJudge(judge.id)}
            >
              <div className="font-medium text-ink truncate" title={judge.name}>{judge.name}</div>
            </button>
          ))}
          {visibleCount < filtered.length && (
            <div ref={ref} className="py-2 flex justify-center col-span-full">
              <div className="w-4 h-4 border-2 border-ocean border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
          {!isLoading && visibleJudges.length === 0 && (
            <p className="text-sm text-ink/70 col-span-full py-4 text-center">No judges found.</p>
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="font-display text-xl">Judge stats</h3>
        {isLoadingStats ? (
          <div className="mt-3 flex gap-3">
             <div className="h-20 flex-1 bg-ink/5 rounded-lg animate-pulse" />
             <div className="h-20 flex-1 bg-ink/5 rounded-lg animate-pulse" />
             <div className="h-20 flex-1 bg-ink/5 rounded-lg animate-pulse" />
          </div>
        ) : null}
        
        {judgeStats && !isLoadingStats ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-ink/10 bg-white p-4 flex flex-col justify-center shadow-sm">
              <p className="text-xs text-ink/60 uppercase tracking-wider mb-1">Total hearings</p>
              <p className="text-2xl font-semibold text-ink">{judgeStats.total_hearings}</p>
            </div>
            <div className="rounded-lg border border-ink/10 bg-white p-4 flex flex-col justify-center shadow-sm">
              <p className="text-xs text-ink/60 uppercase tracking-wider mb-1">Adjournment rate</p>
              <p className="text-2xl font-semibold text-ink">{fmtPercent(judgeStats.adjournment_rate)}</p>
            </div>
            <div className="rounded-lg border border-ink/10 bg-white p-4 flex flex-col justify-center shadow-sm">
              <p className="text-xs text-ink/60 uppercase tracking-wider mb-1">Median disposal</p>
              <p className="text-2xl font-semibold text-ink">
                {judgeStats.median_disposal_days.toFixed(0)} <span className="text-sm font-normal text-ink/60 lowercase">days</span>
              </p>
            </div>
          </div>
        ) : (!isLoadingStats && (
          <div className="mt-4 p-8 border border-dashed border-ink/10 rounded-lg text-center bg-ink/5">
            <p className="text-sm text-ink/70">Select a judge from the directory above to view their performance statistics.</p>
          </div>
        ))}
      </div>
    </div>
  );
}
