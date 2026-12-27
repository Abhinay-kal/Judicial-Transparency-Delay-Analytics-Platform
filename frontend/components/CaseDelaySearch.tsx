"use client";

import { FormEvent, useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { useInView } from "react-intersection-observer";

const DelayDetectionAnalysis = dynamic(
  () => import("./DelayDetectionAnalysis").then((module) => module.DelayDetectionAnalysis),
  {
    ssr: false,
    loading: () => <div className="h-64 bg-muted rounded-xl animate-pulse" />,
  }
);

// Simulated data fetching function since we might not have a real endpoint
const fetchCases = async (page: number, query: string = "") => {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 800));
  
  const results = Array.from({ length: 10 }, (_, i) => ({
    id: page * 10 + i,
    title: `Case ${page * 10 + i}`,
    description: `Simulated case ${page * 10 + i} for delay analysis. ${query ? `Matched query: ${query}` : ''}`,
  }));
  
  return {
    data: results,
    hasMore: page < 5 // Limit to 5 pages for demo
  };
};

export function CaseDelaySearch() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
  
  const [cases, setCases] = useState<any[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { ref, inView } = useInView();

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    
    setLoading(true);
    try {
      const result = await fetchCases(page, searchQuery);
      setCases(prev => [...prev, ...result.data]);
      setHasMore(result.hasMore);
      setPage(prev => prev + 1);
    } catch (err) {
      setError("Failed to load more cases.");
    } finally {
      setLoading(false);
    }
  }, [page, loading, hasMore, searchQuery]);

  // Initial load
  useEffect(() => {
    // Only load initial cases when not searching for a specific case ID
    if (!selectedCaseId && cases.length === 0) {
      loadMore();
    }
  }, [loadMore, selectedCaseId, cases.length]);

  // Load more when scrolling down
  useEffect(() => {
    if (inView) {
      loadMore();
    }
  }, [inView, loadMore]);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();

    // Try parsing as case ID number
    const caseId = parseInt(searchQuery.trim());

    if (isNaN(caseId) || caseId <= 0) {
      // If it's not a direct case ID, just reset and let the infinite scroll fetch based on query
      setCases([]);
      setPage(0);
      setHasMore(true);
      setSelectedCaseId(null);
      return;
    }

    setLoading(true);
    setError(null);

    // In a real app, you might verify the case exists first
    // For now, we'll pass the ID directly to the analysis component
    setSelectedCaseId(caseId);
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      {/* Search Form */}
      <div className="card">
        <h3 className="font-semibold text-base text-foreground mb-4">Search Case for Delay Analysis</h3>
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setError(null);
            }}
            placeholder="Enter numeric case ID to analyze, or search..."
            className="flex-1 rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            disabled={loading && !!selectedCaseId}
          />
          <button
            type="submit"
            disabled={(loading && !!selectedCaseId) || !searchQuery.trim()}
            className="btn-press rounded-lg bg-primary px-5 py-2.5 text-sm text-primary-foreground font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary/90 transition-colors"
          >
            {loading && !!selectedCaseId ? "Analyzing..." : "Analyze"}
          </button>
        </form>

        {error && (
          <div className="mt-3 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}
      </div>

      {/* Analysis Results for Specific Case */}
      {selectedCaseId && (
        <div>
          <button
            onClick={() => setSelectedCaseId(null)}
            className="mb-4 text-sm text-primary hover:underline font-medium"
          >
            &larr; Back to case list
          </button>
          <DelayDetectionAnalysis caseId={selectedCaseId} />
        </div>
      )}

      {/* Infinite Scrolling List of Cases (only show if not viewing a specific case) */}
      {!selectedCaseId && (
        <div className="space-y-3">
          <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Recent Cases</h4>
          {cases.map((c) => (
            <div
              key={c.id}
              className="card cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => {
                setSelectedCaseId(c.id);
                setSearchQuery(c.id.toString());
              }}
            >
              <h5 className="font-semibold text-sm text-foreground">{c.title}</h5>
              <p className="text-sm text-muted-foreground mt-0.5">{c.description}</p>
            </div>
          ))}

          {/* Loading trigger for infinite scroll */}
          {hasMore && (
            <div ref={ref} className="py-6 flex justify-center">
              <div className="h-5 w-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            </div>
          )}

          {!hasMore && cases.length > 0 && (
            <div className="py-6 text-center text-xs text-muted-foreground">
              No more cases to load.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
