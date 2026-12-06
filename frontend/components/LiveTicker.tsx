'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';

const TICKER_MESSAGES = [
  "Just parsed: 15 new judgments from Bombay High Court",
  "Updated: Delay statistics for Justice Sharma",
  "New cases added: 42 to Supreme Court registry",
  "Analyzed: 120 pages of OCR data from Delhi District Court",
];

export function LiveTicker() {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    // Simulate backend activity updates every 15 seconds
    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % TICKER_MESSAGES.length);
      // Optionally show a toast for high-priority updates
      // if (Math.random() > 0.7) {
      //   toast(TICKER_MESSAGES[(messageIndex + 1) % TICKER_MESSAGES.length], {
      //     description: "System Update",
      //   });
      // }
    }, 15000);

    return () => clearInterval(interval);
  }, [messageIndex]);

  return (
    <div className="fixed bottom-0 left-0 right-0 h-8 bg-ink text-white dark:bg-slate-900 text-xs flex items-center justify-center border-t border-white/10 z-50 overflow-hidden">
      <div className="flex items-center gap-2 animate-pulse">
        <span className="w-2 h-2 rounded-full bg-green-500"></span>
        <span>{TICKER_MESSAGES[messageIndex]}</span>
      </div>
    </div>
  );
}
