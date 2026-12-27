'use client';

import { useState, useEffect } from "react";
import Link from "next/link";
import { EmptyState } from "./EmptyState";
import { Bookmark } from "lucide-react";

type PinnedItem = {
  id: string;
  type: "case" | "court";
  title: string;
  pinnedAt: string;
};

export default function Watchlist() {
  const [pinnedItems, setPinnedItems] = useState<PinnedItem[]>([]);

  useEffect(() => {
    // Load from LocalStorage
    const stored = localStorage.getItem("justice_tracker_watchlist");
    if (stored) {
      try {
        setPinnedItems(JSON.parse(stored));
      } catch (err) {
        console.error("Failed to parse watchlist", err);
      }
    }
  }, []);

  const unpinItem = (id: string) => {
    const updated = pinnedItems.filter((item) => item.id !== id);
    setPinnedItems(updated);
    localStorage.setItem("justice_tracker_watchlist", JSON.stringify(updated));
  };

  if (pinnedItems.length === 0) {
    return (
      <EmptyState 
        icon={Bookmark}
        title="Your Watchlist is Empty"
        description="Pin cases or courts to keep track of their progress and analytics directly on this page."
      />
    );
  }

  const cases = pinnedItems.filter((item) => item.type === "case");
  const courts = pinnedItems.filter((item) => item.type === "court");

  return (
    <div className="space-y-6">
      <div className="card">
        <h3 className="text-base font-semibold text-foreground mb-4">Pinned Cases</h3>
        {cases.length === 0 ? (
          <p className="text-sm text-muted-foreground">No cases pinned.</p>
        ) : (
          <ul className="space-y-2">
            {cases.map((c) => (
              <li key={c.id} className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted/30 transition-colors">
                <Link href={`/cases/${c.id}` as any} className="font-mono text-sm text-foreground hover:text-primary hover:underline flex-grow">
                  {c.title}
                </Link>
                <div className="flex items-center gap-4">
                  <span className="font-mono tabular-nums text-xs text-muted-foreground">Pinned: {new Date(c.pinnedAt).toLocaleDateString()}</span>
                  <button onClick={() => unpinItem(c.id)} className="btn-press text-xs text-destructive hover:underline font-medium">Unpin</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h3 className="text-base font-semibold text-foreground mb-4">Pinned Courts</h3>
        {courts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No courts pinned.</p>
        ) : (
          <ul className="space-y-2">
            {courts.map((c) => (
              <li key={c.id} className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted/30 transition-colors">
                <span className="font-mono text-sm text-foreground flex-grow">{c.title}</span>
                <div className="flex items-center gap-4">
                  <span className="font-mono tabular-nums text-xs text-muted-foreground">Pinned: {new Date(c.pinnedAt).toLocaleDateString()}</span>
                  <button onClick={() => unpinItem(c.id)} className="btn-press text-xs text-destructive hover:underline font-medium">Unpin</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
