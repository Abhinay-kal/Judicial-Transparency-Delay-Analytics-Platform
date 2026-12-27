"use client";

import { useState, useEffect } from "react";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";

type PinButtonProps = {
  id: string;
  type: "case" | "court";
  title: string;
};

export default function PinButton({ id, type, title }: PinButtonProps) {
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("justice_tracker_watchlist");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setIsPinned(parsed.some((item: any) => item.id === id && item.type === type));
      } catch {
        // ignore
      }
    }
  }, [id, type]);

  const togglePin = () => {
    const stored = localStorage.getItem("justice_tracker_watchlist");
    let items = [];
    if (stored) {
      try {
        items = JSON.parse(stored);
      } catch {
        // ignore
      }
    }

    if (isPinned) {
      items = items.filter((item: any) => !(item.id === id && item.type === type));
      toast("Removed from Watchlist");
    } else {
      items.push({
        id,
        type,
        title,
        pinnedAt: new Date().toISOString(),
      });
      toast.success(`${title} added to Watchlist`);
    }

    localStorage.setItem("justice_tracker_watchlist", JSON.stringify(items));
    setIsPinned(!isPinned);
  };

  return (
    <button
      type="button"
      onClick={togglePin}
      className={`btn-press inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
        isPinned
          ? "border-ocean bg-ocean text-white"
          : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      <Bookmark className={`h-3.5 w-3.5 ${isPinned ? "fill-current" : ""}`} />
      <span>{isPinned ? "Pinned" : "Pin"}</span>
    </button>
  );
}
