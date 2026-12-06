"use client";

import { FormEvent, useState, useEffect, useCallback } from "react";
import { API_BASE } from "@/components/api";
import { DataTable } from "@/components/DataTable";
import { ColumnDef } from "@tanstack/react-table";
import { useInView } from "react-intersection-observer";
import { EmptyState } from "@/components/EmptyState";
import { Search as SearchIcon, Loader2 } from "lucide-react";
import Link from "next/link";

type CaseItem = {
  id: number;
  case_number: string;
  status: string;
};

type ResponsePayload = {
  items: CaseItem[];
  total?: number;
};

const columns: any[] = [
  {
    accessorKey: "case_number",
    header: "Case Number",
    cell: ({ row }: any) => (
      <Link href={`/cases/${row.original.id}`} className="text-ocean hover:underline font-semibold">
        {row.getValue("case_number")}
      </Link>
    )
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }: any) => {
      const status = row.getValue("status") as string;
      return (
        <span className="px-2 py-1 bg-ink/5 dark:bg-white/10 rounded text-xs font-medium">
          {status}
        </span>
      );
    }
  },
  {
    accessorKey: "id",
    header: "Case ID",
  }
];

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);

  const { ref, inView } = useInView();

  const fetchResults = useCallback(async (searchQuery: string, pageNum: number, append = false) => {
    setLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/cases?court=${encodeURIComponent(searchQuery)}&page_size=20&page=${pageNum}`);
      const data: ResponsePayload = await resp.json();
      
      const newItems = data.items ?? [];
      
      if (append) {
        setResults(prev => [...prev, ...newItems]);
      } else {
        setResults(newItems);
      }
      
      setHasMore(newItems.length === 20);
      setHasSearched(true);
    } catch (e) {
      console.error("Failed to fetch search results", e);
    } finally {
      setLoading(false);
    }
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    await fetchResults(query, 1, false);
  }

  // Load more when scrolling to bottom
  useEffect(() => {
    if (inView && hasMore && !loading && hasSearched) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchResults(query, nextPage, true);
    }
  }, [inView, hasMore, loading, page, query, fetchResults, hasSearched]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl text-ink dark:text-white">Search Cases</h1>
        <p className="text-sm text-ink/70 dark:text-white/70">Search by case number or party name via API filters.</p>
      </header>
      
      <form onSubmit={onSubmit} className="card flex gap-2 p-4 bg-white dark:bg-gray-900 border border-ink/10 dark:border-white/10 rounded-xl shadow-sm">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-3.5 h-4 w-4 text-ink/50 dark:text-white/50" />
          <input
            className="w-full rounded-lg border border-ink/20 dark:border-white/20 bg-transparent pl-10 pr-3 py-2.5 text-sm focus:ring-2 focus:ring-ocean focus:outline-none dark:text-white"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter case number, court, or party keyword"
          />
        </div>
        <button 
          className="rounded-lg bg-ocean px-6 py-2 text-white font-medium hover:bg-ocean/90 transition-colors flex items-center justify-center min-w-[100px]" 
          type="submit"
          disabled={loading && page === 1}
        >
          {loading && page === 1 ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
        </button>
      </form>

      {hasSearched && results.length > 0 ? (
        <div className="bg-white dark:bg-gray-900 p-4 rounded-xl border border-ink/10 dark:border-white/10 shadow-sm">
          <DataTable columns={columns} data={results} filename="search_results.csv" />
          
          <div ref={ref} className="h-10 flex items-center justify-center mt-4">
            {loading && page > 1 && (
              <div className="flex items-center gap-2 text-sm text-ink/50 dark:text-white/50">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading more...
              </div>
            )}
            {!hasMore && results.length > 0 && (
              <span className="text-sm text-ink/50 dark:text-white/50">No more results</span>
            )}
          </div>
        </div>
      ) : hasSearched && results.length === 0 && !loading ? (
        <EmptyState 
          icon={SearchIcon}
          title="No cases found"
          description={`We couldn't find any cases matching "${query}". Try adjusting your search keywords.`}
        />
      ) : null}
    </div>
  );
}
