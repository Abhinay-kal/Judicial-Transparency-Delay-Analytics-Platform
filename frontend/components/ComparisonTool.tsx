"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { API_BASE } from "@/components/api";
import { Users, Scale, ArrowRight, Loader2, Download, Search } from "lucide-react";
import { motion } from "framer-motion";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { toast } from "sonner";
import { InfoTooltip } from "./InfoTooltip";
import { Skeleton } from "./Skeleton";
import { EmptyState } from "./EmptyState";
import { ErrorBoundary } from "./ErrorBoundary";

type Stats = {
  total_cases?: number;
  adjournment_rate?: number;
  adjournment_requests_rate?: number;
  avg_disposal_time_days?: number;
  pending_cases?: number;
  win_rate?: number;
  active_cases?: number;
};

type EntityData = {
  id: string;
  type: string;
  stats: Stats;
};

type ComparisonData = {
  entity1: EntityData;
  entity2: EntityData;
};

function ComparisonToolContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [entity1, setEntity1] = useState(searchParams.get("j1") || "");
  const [entity1Type, setEntity1Type] = useState(searchParams.get("t1") || "judge");
  const [entity2, setEntity2] = useState(searchParams.get("j2") || "");
  const [entity2Type, setEntity2Type] = useState(searchParams.get("t2") || "advocate");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ComparisonData | null>(null);
  
  const reportRef = useRef<HTMLDivElement>(null);

  // Sync state to URL when changed (for shareable links)
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (entity1) params.set("j1", entity1);
    if (entity1Type) params.set("t1", entity1Type);
    if (entity2) params.set("j2", entity2);
    if (entity2Type) params.set("t2", entity2Type);
    // Use replace to avoid filling up history
    router.replace(`?${params.toString()}`, { scroll: false });
  }, [entity1, entity1Type, entity2, entity2Type, router, searchParams]);

  // Load initial data if params are present
  useEffect(() => {
    if (searchParams.get("j1") && searchParams.get("j2")) {
      handleCompare();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCompare = async () => {
    if (!entity1 || !entity2) {
      toast.error("Please enter both IDs to compare.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/analytics/compare?entity1_id=${entity1}&entity1_type=${entity1Type}&entity2_id=${entity2}&entity2_type=${entity2Type}`);
      const json = await response.json();
      setData(json);
      toast.success("Comparison loaded successfully");
    } catch (err) {
      console.error(err);
      toast.error("Failed to load comparison data");
    } finally {
      setLoading(false);
    }
  };

  const exportPDF = async () => {
    if (!reportRef.current) return;
    try {
      toast.info("Generating PDF...");
      const canvas = await html2canvas(reportRef.current, { scale: 2 });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save("comparison-report.pdf");
      toast.success("PDF exported successfully!");
    } catch (err) {
      console.error("Failed to export PDF", err);
      toast.error("Failed to export PDF");
    }
  };

  const renderStats = (type: string, stats: Stats) => {
    if (type === "judge") {
      return (
        <div className="space-y-4">
          <div className="flex justify-between items-center py-2 border-b border-ink/10 dark:border-white/10">
            <span className="text-sm text-ink/60 dark:text-white/60">Total Cases</span>
            <span className="font-semibold text-ink dark:text-white">{stats.total_cases}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-ink/10 dark:border-white/10">
            <span className="text-sm text-ink/60 dark:text-white/60">
              Adjournment Rate
              <InfoTooltip id="adj-rate" content="Percentage of hearings granted an adjournment by this judge." />
            </span>
            <span className="font-semibold text-ink dark:text-white">{(stats.adjournment_rate! * 100).toFixed(1)}%</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-ink/10 dark:border-white/10">
            <span className="text-sm text-ink/60 dark:text-white/60">Avg. Disposal (Days)</span>
            <span className="font-semibold text-ink dark:text-white">{stats.avg_disposal_time_days}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-ink/10 dark:border-white/10">
            <span className="text-sm text-ink/60 dark:text-white/60">Pending Cases</span>
            <span className="font-semibold text-ink dark:text-white">{stats.pending_cases}</span>
          </div>
        </div>
      );
    }
    
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center py-2 border-b border-ink/10 dark:border-white/10">
          <span className="text-sm text-ink/60 dark:text-white/60">Total Cases</span>
          <span className="font-semibold text-ink dark:text-white">{stats.total_cases}</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b border-ink/10 dark:border-white/10">
          <span className="text-sm text-ink/60 dark:text-white/60">
            Adj. Request Rate
            <InfoTooltip id="adj-req" content="Percentage of hearings where this advocate requested an adjournment." />
          </span>
          <span className="font-semibold text-ink dark:text-white">{(stats.adjournment_requests_rate! * 100).toFixed(1)}%</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b border-ink/10 dark:border-white/10">
          <span className="text-sm text-ink/60 dark:text-white/60">Win Rate</span>
          <span className="font-semibold text-ink dark:text-white">{(stats.win_rate! * 100).toFixed(1)}%</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b border-ink/10 dark:border-white/10">
          <span className="text-sm text-ink/60 dark:text-white/60">Active Cases</span>
          <span className="font-semibold text-ink dark:text-white">{stats.active_cases}</span>
        </div>
      </div>
    );
  };

  const renderSkeletons = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-ink/10 dark:border-white/10 pt-8 mt-8">
      <div className="bg-slate-50 dark:bg-gray-800 p-6 rounded-lg border border-ink/5 dark:border-white/5">
        <div className="flex items-center gap-3 mb-6">
          <Skeleton className="w-10 h-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="w-16 h-4" />
            <Skeleton className="w-12 h-3" />
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="w-full h-8" />
          <Skeleton className="w-full h-8" />
          <Skeleton className="w-full h-8" />
        </div>
      </div>
      <div className="bg-slate-50 dark:bg-gray-800 p-6 rounded-lg border border-ink/5 dark:border-white/5">
        <div className="flex items-center gap-3 mb-6">
          <Skeleton className="w-10 h-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="w-16 h-4" />
            <Skeleton className="w-12 h-3" />
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="w-full h-8" />
          <Skeleton className="w-full h-8" />
          <Skeleton className="w-full h-8" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="tour-compare rounded-xl border border-ink/10 dark:border-white/10 bg-white dark:bg-gray-900 p-6 shadow-sm">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-display text-xl font-bold text-ink dark:text-white flex items-center gap-2">
            <Scale className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            Side-by-Side Comparison
          </h3>
          <p className="mt-1 text-sm text-ink/60 dark:text-white/60 mb-6">
            Compare performance metrics between judges and advocates.
          </p>
        </div>
        {data && (
          <button onClick={exportPDF} className="tour-export text-xs flex items-center gap-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 dark:text-white px-3 py-1.5 rounded-md transition-colors">
            <Download size={14} /> Export PDF
          </button>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-6 items-end mb-8">
        <div className="flex-1 space-y-2">
          <label className="text-xs font-semibold text-ink/60 dark:text-white/60 uppercase tracking-wider">Entity 1</label>
          <div className="flex gap-2">
            <select
              value={entity1Type}
              onChange={(e) => setEntity1Type(e.target.value)}
              className="px-3 py-2 border border-ink/20 dark:border-white/20 bg-transparent dark:bg-gray-800 dark:text-white rounded-md text-sm focus:ring-1 focus:ring-blue-500 w-1/3"
            >
              <option value="judge">Judge</option>
              <option value="advocate">Advocate</option>
            </select>
            <input
              type="text"
              value={entity1}
              onChange={(e) => setEntity1(e.target.value)}
              placeholder="ID (e.g., 1)"
              className="px-3 py-2 border border-ink/20 dark:border-white/20 bg-transparent dark:bg-gray-800 dark:text-white rounded-md text-sm flex-1 focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="hidden md:flex pb-2 px-2 text-ink/30 dark:text-white/30">
          <ArrowRight className="w-5 h-5" />
        </div>

        <div className="flex-1 space-y-2">
          <label className="text-xs font-semibold text-ink/60 dark:text-white/60 uppercase tracking-wider">Entity 2</label>
          <div className="flex gap-2">
            <select
              value={entity2Type}
              onChange={(e) => setEntity2Type(e.target.value)}
              className="px-3 py-2 border border-ink/20 dark:border-white/20 bg-transparent dark:bg-gray-800 dark:text-white rounded-md text-sm focus:ring-1 focus:ring-blue-500 w-1/3"
            >
              <option value="judge">Judge</option>
              <option value="advocate">Advocate</option>
            </select>
            <input
              type="text"
              value={entity2}
              onChange={(e) => setEntity2(e.target.value)}
              placeholder="ID (e.g., 2)"
              className="px-3 py-2 border border-ink/20 dark:border-white/20 bg-transparent dark:bg-gray-800 dark:text-white rounded-md text-sm flex-1 focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        <button
          onClick={handleCompare}
          disabled={loading || !entity1 || !entity2}
          className="px-6 py-2 bg-ink dark:bg-white text-white dark:text-black rounded-md font-medium text-sm hover:bg-ink/90 dark:hover:bg-gray-200 transition-colors flex items-center justify-center min-w-[120px] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Compare"}
        </button>
      </div>

      {loading && renderSkeletons()}

      {!loading && !data && (
        <div className="mt-8 pt-8 border-t border-ink/10 dark:border-white/10">
          <EmptyState
            title="Ready to Compare"
            description="Enter the IDs of a judge or advocate to compare their performance metrics."
            icon={Scale}
            action={{
              label: "Try Example",
              onClick: () => {
                setEntity1("1");
                setEntity1Type("judge");
                setEntity2("2");
                setEntity2Type("advocate");
                // Intentionally don't auto-fetch to let them see the values filled
              }
            }}
          />
        </div>
      )}

      {!loading && data && (
        <motion.div 
          ref={reportRef}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-ink/10 dark:border-white/10 pt-8 mt-8 bg-white dark:bg-gray-900"
        >
          <div className="bg-slate-50 dark:bg-gray-800 p-6 rounded-lg border border-ink/5 dark:border-white/5 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-300">
                {data.entity1.type === "judge" ? <Scale className="w-5 h-5" /> : <Users className="w-5 h-5" />}
              </div>
              <div>
                <h4 className="font-bold text-ink dark:text-white uppercase text-sm">{data.entity1.type}</h4>
                <p className="text-ink/60 dark:text-white/60 text-sm">ID: {data.entity1.id}</p>
              </div>
            </div>
            {renderStats(data.entity1.type, data.entity1.stats)}
          </div>

          <div className="bg-slate-50 dark:bg-gray-800 p-6 rounded-lg border border-ink/5 dark:border-white/5 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center text-orange-600 dark:text-orange-300">
                {data.entity2.type === "judge" ? <Scale className="w-5 h-5" /> : <Users className="w-5 h-5" />}
              </div>
              <div>
                <h4 className="font-bold text-ink dark:text-white uppercase text-sm">{data.entity2.type}</h4>
                <p className="text-ink/60 dark:text-white/60 text-sm">ID: {data.entity2.id}</p>
              </div>
            </div>
            {renderStats(data.entity2.type, data.entity2.stats)}
          </div>
        </motion.div>
      )}
    </div>
  );
}

export function ComparisonTool() {
  return (
    <ErrorBoundary>
      <ComparisonToolContent />
    </ErrorBoundary>
  );
}
