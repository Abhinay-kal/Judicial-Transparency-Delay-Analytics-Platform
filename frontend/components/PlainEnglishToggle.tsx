"use client";

import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { toast } from "sonner";

export function PlainEnglishToggle() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("plain_english_mode") === "true";
    setEnabled(saved);
  }, []);

  const onToggle = (checked: boolean) => {
    setEnabled(checked);
    localStorage.setItem("plain_english_mode", String(checked));
    toast.success(
      checked
        ? "Plain English Mode enabled: legal terms will be simplified."
        : "Plain English Mode disabled."
    );
  };

  return (
    <div className="space-y-1">
      <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-muted">
        <span className="flex items-center gap-2 text-xs font-medium text-foreground">
          <BookOpen className="h-3.5 w-3.5 text-ocean" />
          Plain English
        </span>
        <div className="relative">
          <input
            type="checkbox"
            className="sr-only"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
          />
          <div
            className={`h-5 w-9 rounded-full transition-colors duration-150 ${
              enabled ? "bg-ocean" : "bg-muted-foreground/30"
            }`}
          />
          <div
            className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
              enabled ? "translate-x-4" : ""
            }`}
          />
        </div>
      </label>
      <p className="px-2 text-[11px] text-muted-foreground">
        Simplifies legal terminology
      </p>
    </div>
  );
}
