"use client";

import { FormEvent, useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { useInView } from "react-intersection-observer";

const DelayDetectionAnalysis = dynamic(
  () => import("./DelayDetectionAnalysis").then((module) => module.DelayDetectionAnalysis),
  {
    ssr: false,
    loading: () => <div className="h-64 bg-ink/10 dark:bg-white/10 rounded-lg animate-pulse" />,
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
        <h3 className="font-semibold text-lg mb-4">Search Case for Delay Analysis</h3>
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setError(null);
            }}
            placeholder="Enter numeric case ID to analyze, or search..."
            className="flex-1 rounded-lg border border-ink/20 dark:border-white/20 bg-white dark:bg-gray-900 p-3 text-ink dark:text-white"
            disabled={loading && !!selectedCaseId}
          />
          <button
            type="submit"
            disabled={(loading && !!selectedCaseId) || !searchQuery.trim()}
            className="rounded-lg bg-ocean px-6 py-3 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-ocean/90 transition"
          >
            {loading && !!selectedCaseId ? "Analyzing..." : "Analyze"}
          </button>
        </form>

        {error && (
          <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-lg">
            <p className="text-sm text-red-900 dark:text-red-200">{error}</p>
          </div>
        )}
      </div>

      {/* Analysis Results for Specific Case */}
      {selectedCaseId && (
        <div>
          <button 
            onClick={() => setSelectedCaseId(null)}
            className="mb-4 text-sm text-ocean hover:underline"
          >
            &larr; Back to case list
          </button>
          <DelayDetectionAnalysis caseId={selectedCaseId} />
        </div>
      )}

      {/* Infinite Scrolling List of Cases (only show if not viewing a specific case) */}
      {!selectedCaseId && (
        <div className="space-y-3">
          <h4 className="font-medium text-ink/70 dark:text-white/70">Recent Cases</h4>
          {cases.map((c) => (
            <div 
              key={c.id} 
              className="card cursor-pointer hover:border-ocean transition-colors"
              onClick={() => {
                setSelectedCaseId(c.id);
                setSearchQuery(c.id.toString());
              }}
            >
              <h5 className="font-semibold">{c.title}</h5>
              <p className="text-sm text-ink/60 dark:text-white/60">{c.description}</p>
            </div>
          ))}
          
          {/* Loading trigger for infinite scroll */}
          {hasMore && (
            <div ref={ref} className="py-6 flex justify-center">
              <div className="h-6 w-6 rounded-full border-2 border-ocean border-t-transparent animate-spin" />
            </div>
          )}
          
          {!hasMore && cases.length > 0 && (
            <div className="py-6 text-center text-sm text-ink/50 dark:text-white/50">
              No more cases to load.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
