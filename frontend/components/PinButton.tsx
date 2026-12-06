'use client';

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";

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
      } catch (e) {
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
      } catch (e) {}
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
    <motion.button 
      onClick={togglePin}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.9 }}
      transition={{ type: "spring", stiffness: 400, damping: 17 }}
      className={`text-xs px-2 py-1 rounded transition-colors border ${isPinned ? "bg-ocean text-white border-ocean" : "bg-transparent text-ink/70 border-ink/20 hover:bg-ink/5"}`}
    >
      <motion.span
        initial={false}
        animate={{ scale: isPinned ? [1, 1.2, 1] : 1 }}
        transition={{ duration: 0.3 }}
        className="inline-block"
      >
        {isPinned ? "Pinned 📌" : "Pin 📌"}
      </motion.span>
    </motion.button>
  );
}
