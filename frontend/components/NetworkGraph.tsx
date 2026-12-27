"use client";

import React, { useEffect, useState, useRef } from "react";
import ForceGraph2D from "react-force-graph-2d";
import { API_BASE } from "@/components/api";
import { Download } from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { Skeleton } from "./Skeleton";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import { ErrorBoundary } from "./ErrorBoundary";

type Node = {
  id: string;
  group: string;
  label: string;
};

type Link = {
  source: string;
  target: string;
  value: number;
};

type GraphData = {
  nodes: Node[];
  links: Link[];
};

function NetworkGraphContent() {
  const [data, setData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const fgRef = useRef<any>(null);
  const graphContainerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch(`${API_BASE}/analytics/network`);
        const json = await response.json();
        setData(json);
      } catch (error) {
        console.error("Failed to load network graph data", error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const exportPDF = async () => {
    if (!graphContainerRef.current) return;
    try {
      toast("Generating PDF...", { id: "pdf-export" });
      const canvas = await html2canvas(graphContainerRef.current, { scale: 2 });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("l", "mm", "a4"); // Landscape for network graph
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save("network-graph.pdf");
      toast.success("Network graph exported successfully", { id: "pdf-export" });
    } catch (err) {
      console.error("Failed to export PDF", err);
      toast.error("Failed to export network graph", { id: "pdf-export" });
    }
  };

  const handleNodeClick = (node: any) => {
    const params = new URLSearchParams(searchParams.toString());
    if (node.group === "judge") {
      params.set("j1", node.id);
      params.set("t1", "judge");
    } else {
      params.set("j2", node.id);
      params.set("t2", "advocate");
    }
    router.replace(`?${params.toString()}`, { scroll: false });
    toast.success(`Selected ${node.label} for comparison`);
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <Skeleton className="w-48 h-6 mb-2" />
        <Skeleton className="w-64 h-4 mb-6" />
        <Skeleton className="w-full h-[500px]" />
      </div>
    );
  }

  if (!data || !data.nodes.length) {
    return (
      <div className="h-[400px] flex items-center justify-center bg-muted/30 rounded-xl border border-border">
        <span className="text-muted-foreground font-medium text-sm">No network data available</span>
      </div>
    );
  }

  // Determine if dark mode is active for link color
  const isDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  return (
    <div className="tour-network rounded-xl border border-border bg-card text-card-foreground p-6">
      <div className="flex flex-wrap justify-between items-start gap-3 mb-5">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Judge-Advocate Network</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Visualizing connections based on case appearances. Click a node to compare.
          </p>
        </div>
        <button onClick={exportPDF} className="btn-press text-xs font-medium flex items-center gap-1.5 bg-muted hover:bg-muted/80 px-3 py-1.5 rounded-lg border border-border transition-colors text-foreground">
          <Download size={14} /> Export PDF
        </button>
      </div>

      <div ref={graphContainerRef} className="border border-border rounded-xl overflow-hidden h-[500px] bg-muted/20 relative">
        <ForceGraph2D
          ref={fgRef}
          graphData={data}
          nodeLabel="label"
          nodeColor={(node: any) => (node.group === "judge" ? "#1d4ed8" : "#f97316")}
          nodeRelSize={6}
          linkColor={() => isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)"}
          linkWidth={(link: any) => Math.sqrt(link.value)}
          cooldownTicks={100}
          onEngineStop={() => fgRef.current?.zoomToFit(400)}
          onNodeClick={handleNodeClick}
        />
        <div className="absolute top-4 left-4 bg-popover/90 backdrop-blur p-3 rounded-lg border border-border text-xs text-popover-foreground">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-700"></span> Judges
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span> Advocates
          </div>
        </div>
      </div>
    </div>
  );
}

export function NetworkGraph() {
  return (
    <ErrorBoundary>
      <NetworkGraphContent />
    </ErrorBoundary>
  );
}
