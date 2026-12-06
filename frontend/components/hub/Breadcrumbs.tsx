import React from "react";
import { ChevronRight, Home } from "lucide-react";
import type { HubSectionKey } from "@/app/hub/page";

interface BreadcrumbsProps {
  section: HubSectionKey;
  setSection: (section: HubSectionKey) => void;
  subItemName?: string;
  onClearSubItem?: () => void;
}

const SECTION_LABELS: Record<HubSectionKey, string> = {
  overview: "Overview",
  search: "Case Search",
  judges: "Judges",
  advocates: "Advocates",
  heatmap: "India Backlog Heatmap",
  analytics: "Analytics Dashboard",
  open_data: "Open Data Portal",
  population: "Population Map",
  delay_detection: "AI Delay Detection",
  feedback: "Feedback",
  corrections: "Corrections",
  advanced_visualizations: "Advanced Visualizations",
  watchlist: "Personalized Watchlist",
};

export function Breadcrumbs({ section, setSection, subItemName, onClearSubItem }: BreadcrumbsProps) {
  if (section === "overview") return null;

  return (
    <nav className="flex items-center space-x-2 text-sm text-ink/60 mb-6">
      <button
        onClick={() => setSection("overview")}
        className="flex items-center hover:text-ocean transition-colors"
      >
        <Home className="w-4 h-4" />
        <span className="sr-only">Home</span>
      </button>

      <ChevronRight className="w-4 h-4" />

      {subItemName ? (
        <>
          <button
            onClick={() => {
              if (onClearSubItem) onClearSubItem();
            }}
            className="hover:text-ocean transition-colors"
          >
            {SECTION_LABELS[section] || section}
          </button>
          <ChevronRight className="w-4 h-4" />
          <span className="font-medium text-ink">{subItemName}</span>
        </>
      ) : (
        <span className="font-medium text-ink">{SECTION_LABELS[section] || section}</span>
      )}
    </nav>
  );
}
