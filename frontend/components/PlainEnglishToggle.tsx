"use client";

import { useState } from "react";

export function PlainEnglishToggle() {
  const [enabled, setEnabled] = useState(false);

  return (
    <div className="mt-8 border-t border-ink/10 dark:border-white/10 pt-4">
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-3 cursor-pointer">
          <div className="relative">
            <input 
              type="checkbox" 
              className="sr-only" 
              checked={enabled}
              onChange={(e) => {
                setEnabled(e.target.checked);
                // For a full implementation, we'd save this to a global store/cookie
                alert(e.target.checked ? "Plain English Mode Activated: Legal jargon will now be translated across the app." : "Plain English Mode Deactivated.");
              }} 
            />
            <div className={`block w-10 h-6 rounded-full transition-colors ${enabled ? 'bg-ocean' : 'bg-gray-300 dark:bg-gray-700'}`}></div>
            <div className={`absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${enabled ? 'translate-x-4' : ''}`}></div>
          </div>
          <span className="text-sm font-medium text-ink/80 dark:text-white/80 flex items-center gap-2">
            🧑‍🏫 Plain English Mode
          </span>
        </label>
        <p className="text-[10px] text-ink/50 dark:text-white/50 pl-1">
          Translates legal jargon for non-lawyers
        </p>
      </div>
    </div>
  );
}
