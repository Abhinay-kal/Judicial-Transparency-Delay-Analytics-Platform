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

const columns: ColumnDef<CaseItem>[] = [
  {
    accessorKey: "case_number",
    header: "Case Number",
    cell: ({ row }) => (
      <Link href={`/cases/${row.original.id}`} className="font-mono text-primary hover:underline font-medium">
        {row.getValue("case_number")}
      </Link>
    )
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      return (
        <span className="px-2 py-0.5 bg-muted text-foreground border border-border rounded-md text-xs font-medium">
          {status}
        </span>
      );
    }
  },
  {
    accessorKey: "id",
    header: "Case ID",
    cell: ({ row }) => (
      <span className="font-mono tabular-nums text-muted-foreground">{row.getValue("id")}</span>
    )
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
    <div className="route-shell space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Search Cases</h1>
        <p className="mt-1 text-sm text-muted-foreground">Search by case number or court name via API filters.</p>
      </header>

      <form onSubmit={onSubmit} className="card flex flex-col sm:flex-row gap-2.5 p-4">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <input
            className="w-full rounded-lg border border-input bg-background pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:outline-none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter case number, court, or party keyword"
          />
        </div>
        <button
          className="btn-press rounded-lg bg-primary px-5 py-2 text-sm text-primary-foreground font-medium hover:bg-primary/90 transition-colors flex items-center justify-center min-w-[100px] disabled:opacity-50"
          type="submit"
          disabled={loading && page === 1}
        >
          {loading && page === 1 ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
        </button>
      </form>

      {hasSearched && results.length > 0 ? (
        <div className="card p-4">
          <DataTable columns={columns} data={results} filename="search_results.csv" />

          <div ref={ref} className="h-10 flex items-center justify-center mt-4">
            {loading && page > 1 && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading more...
              </div>
            )}
            {!hasMore && results.length > 0 && (
              <span className="text-xs text-muted-foreground">No more results</span>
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
