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
        <h3 className="font-display text-xl mb-4">Pinned Cases</h3>
        {cases.length === 0 ? (
          <p className="text-sm text-ink/50">No cases pinned.</p>
        ) : (
          <ul className="space-y-2">
            {cases.map((c) => (
              <li key={c.id} className="flex items-center justify-between p-3 border border-ink/10 rounded-lg hover:border-ink/30 transition-colors">
                <Link href={`/cases/${c.id}` as any} className="font-mono text-sm hover:underline flex-grow">
                  {c.title}
                </Link>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-ink/40">Pinned: {new Date(c.pinnedAt).toLocaleDateString()}</span>
                  <button onClick={() => unpinItem(c.id)} className="text-xs text-red-500 hover:text-red-700 font-medium">Unpin</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h3 className="font-display text-xl mb-4">Pinned Courts</h3>
        {courts.length === 0 ? (
          <p className="text-sm text-ink/50">No courts pinned.</p>
        ) : (
          <ul className="space-y-2">
            {courts.map((c) => (
              <li key={c.id} className="flex items-center justify-between p-3 border border-ink/10 rounded-lg hover:border-ink/30 transition-colors">
                <span className="font-mono text-sm flex-grow">{c.title}</span>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-ink/40">Pinned: {new Date(c.pinnedAt).toLocaleDateString()}</span>
                  <button onClick={() => unpinItem(c.id)} className="text-xs text-red-500 hover:text-red-700 font-medium">Unpin</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
