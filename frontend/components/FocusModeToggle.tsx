'use client';

import React, { useState, useEffect } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

export default function FocusModeToggle() {
  const [isFocusMode, setIsFocusMode] = useState(false);

  useEffect(() => {
    if (isFocusMode) {
      document.documentElement.classList.add('a11y-focus-mode');
      toast.success('Focus Mode Enabled');
    } else {
      document.documentElement.classList.remove('a11y-focus-mode');
      // Only show disabled toast if we're turning it off, not on initial render
      if (document.documentElement.classList.contains('a11y-focus-mode-was-active')) {
          toast('Focus Mode Disabled');
      }
    }
  }, [isFocusMode]);

  return (
    <button
      onClick={() => {
        setIsFocusMode(!isFocusMode);
        document.documentElement.classList.add('a11y-focus-mode-was-active');
      }}
      className="fixed bottom-48 right-6 p-3 bg-white dark:bg-gray-800 text-ink dark:text-white rounded-full shadow-lg border border-ink/10 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors z-40"
      title={isFocusMode ? "Exit Focus Mode" : "Enter Focus Mode"}
    >
      <AnimatePresence mode="wait">
        {isFocusMode ? (
          <motion.div
            key="minimize"
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Minimize className="h-6 w-6 text-ocean" />
          </motion.div>
        ) : (
          <motion.div
            key="maximize"
            initial={{ rotate: -90, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 90, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Maximize className="h-6 w-6" />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}
