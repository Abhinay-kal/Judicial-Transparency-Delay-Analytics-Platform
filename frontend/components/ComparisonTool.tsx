"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { API_BASE } from "@/components/api";
import { Users, Scale, ArrowRight, Loader2, Download } from "lucide-react";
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
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b border-border/60">
            <span className="text-sm text-muted-foreground">Total Cases</span>
            <span className="font-mono tabular-nums font-semibold text-foreground">{stats.total_cases}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-border/60">
            <span className="text-sm text-muted-foreground">
              Adjournment Rate
              <InfoTooltip id="adj-rate" content="Percentage of hearings granted an adjournment by this judge." />
            </span>
            <span className="font-mono tabular-nums font-semibold text-foreground">{(stats.adjournment_rate! * 100).toFixed(1)}%</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-border/60">
            <span className="text-sm text-muted-foreground">Avg. Disposal (Days)</span>
            <span className="font-mono tabular-nums font-semibold text-foreground">{stats.avg_disposal_time_days}</span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-sm text-muted-foreground">Pending Cases</span>
            <span className="font-mono tabular-nums font-semibold text-foreground">{stats.pending_cases}</span>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <div className="flex justify-between items-center py-2 border-b border-border/60">
          <span className="text-sm text-muted-foreground">Total Cases</span>
          <span className="font-mono tabular-nums font-semibold text-foreground">{stats.total_cases}</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b border-border/60">
          <span className="text-sm text-muted-foreground">
            Adj. Request Rate
            <InfoTooltip id="adj-req" content="Percentage of hearings where this advocate requested an adjournment." />
          </span>
          <span className="font-mono tabular-nums font-semibold text-foreground">{(stats.adjournment_requests_rate! * 100).toFixed(1)}%</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b border-border/60">
          <span className="text-sm text-muted-foreground">Win Rate</span>
          <span className="font-mono tabular-nums font-semibold text-foreground">{(stats.win_rate! * 100).toFixed(1)}%</span>
        </div>
        <div className="flex justify-between items-center py-2">
          <span className="text-sm text-muted-foreground">Active Cases</span>
          <span className="font-mono tabular-nums font-semibold text-foreground">{stats.active_cases}</span>
        </div>
      </div>
    );
  };

  const renderSkeletons = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-border pt-6 mt-6">
      <div className="bg-muted/30 p-6 rounded-xl border border-border">
        <div className="flex items-center gap-3 mb-6">
          <Skeleton className="w-10 h-10 rounded-lg" />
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
      <div className="bg-muted/30 p-6 rounded-xl border border-border">
        <div className="flex items-center gap-3 mb-6">
          <Skeleton className="w-10 h-10 rounded-lg" />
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
    <div className="tour-compare rounded-xl border border-border bg-card text-card-foreground p-6">
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div>
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Scale className="w-5 h-5 text-primary" />
            Side-by-Side Comparison
          </h3>
          <p className="mt-1 text-sm text-muted-foreground mb-5">
            Compare performance metrics between judges and advocates.
          </p>
        </div>
        {data && (
          <button onClick={exportPDF} className="btn-press tour-export text-xs font-medium flex items-center gap-1.5 bg-muted hover:bg-muted/80 text-foreground px-3 py-1.5 rounded-lg border border-border transition-colors">
            <Download size={14} /> Export PDF
          </button>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-end mb-6">
        <div className="flex-1 w-full space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Entity 1</label>
          <div className="flex gap-2">
            <select
              value={entity1Type}
              onChange={(e) => setEntity1Type(e.target.value)}
              className="px-3 py-2 border border-input bg-background text-foreground rounded-lg text-sm focus:ring-2 focus:ring-ring focus:outline-none w-1/3"
            >
              <option value="judge">Judge</option>
              <option value="advocate">Advocate</option>
            </select>
            <input
              type="text"
              value={entity1}
              onChange={(e) => setEntity1(e.target.value)}
              placeholder="ID (e.g., 1)"
              className="px-3 py-2 border border-input bg-background text-foreground rounded-lg text-sm flex-1 focus:ring-2 focus:ring-ring focus:outline-none"
            />
          </div>
        </div>

        <div className="hidden md:flex pb-2.5 px-1 text-muted-foreground">
          <ArrowRight className="w-4 h-4" />
        </div>

        <div className="flex-1 w-full space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Entity 2</label>
          <div className="flex gap-2">
            <select
              value={entity2Type}
              onChange={(e) => setEntity2Type(e.target.value)}
              className="px-3 py-2 border border-input bg-background text-foreground rounded-lg text-sm focus:ring-2 focus:ring-ring focus:outline-none w-1/3"
            >
              <option value="judge">Judge</option>
              <option value="advocate">Advocate</option>
            </select>
            <input
              type="text"
              value={entity2}
              onChange={(e) => setEntity2(e.target.value)}
              placeholder="ID (e.g., 2)"
              className="px-3 py-2 border border-input bg-background text-foreground rounded-lg text-sm flex-1 focus:ring-2 focus:ring-ring focus:outline-none"
            />
          </div>
        </div>

        <button
          onClick={handleCompare}
          disabled={loading || !entity1 || !entity2}
          className="btn-press w-full md:w-auto px-6 py-2 bg-primary text-primary-foreground rounded-lg font-medium text-sm hover:bg-primary/90 transition-colors flex items-center justify-center min-w-[120px] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Compare"}
        </button>
      </div>

      {loading && renderSkeletons()}

      {!loading && !data && (
        <div className="mt-6 pt-6 border-t border-border">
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
              }
            }}
          />
        </div>
      )}

      {!loading && data && (
        <div
          ref={reportRef}
          className="section-enter grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-border pt-6 mt-6 bg-card"
        >
          <div className="bg-muted/30 p-6 rounded-xl border border-border">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                {data.entity1.type === "judge" ? <Scale className="w-5 h-5" /> : <Users className="w-5 h-5" />}
              </div>
              <div>
                <h4 className="font-semibold text-foreground uppercase text-xs tracking-wider">{data.entity1.type}</h4>
                <p className="font-mono text-muted-foreground text-sm">ID: {data.entity1.id}</p>
              </div>
            </div>
            {renderStats(data.entity1.type, data.entity1.stats)}
          </div>

          <div className="bg-muted/30 p-6 rounded-xl border border-border">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
                {data.entity2.type === "judge" ? <Scale className="w-5 h-5" /> : <Users className="w-5 h-5" />}
              </div>
              <div>
                <h4 className="font-semibold text-foreground uppercase text-xs tracking-wider">{data.entity2.type}</h4>
                <p className="font-mono text-muted-foreground text-sm">ID: {data.entity2.id}</p>
              </div>
            </div>
            {renderStats(data.entity2.type, data.entity2.stats)}
          </div>
        </div>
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
