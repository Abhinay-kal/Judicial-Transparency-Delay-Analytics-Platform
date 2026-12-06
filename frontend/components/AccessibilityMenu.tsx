'use client';

import React, { useState, useEffect } from 'react';
import { Settings2, Type, Contrast, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AccessibilityMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (largeText) {
      document.documentElement.classList.add('a11y-large-text');
    } else {
      document.documentElement.classList.remove('a11y-large-text');
    }
  }, [largeText]);

  useEffect(() => {
    if (highContrast) {
      document.documentElement.classList.add('a11y-high-contrast');
    } else {
      document.documentElement.classList.remove('a11y-high-contrast');
    }
  }, [highContrast]);

  useEffect(() => {
    if (reducedMotion) {
      document.documentElement.classList.add('a11y-reduced-motion');
    } else {
      document.documentElement.classList.remove('a11y-reduced-motion');
    }
  }, [reducedMotion]);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-36 right-6 p-3 bg-white dark:bg-gray-800 text-ink dark:text-white rounded-full shadow-lg border border-ink/10 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors z-40"
        title="Accessibility Settings"
      >
        <Settings2 className="h-6 w-6" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-36 right-20 w-72 bg-white dark:bg-gray-900 border border-ink/10 dark:border-white/10 rounded-lg shadow-xl z-50 overflow-hidden"
          >
            <div className="p-4 border-b border-ink/10 dark:border-white/10 flex items-center justify-between bg-gray-50 dark:bg-gray-950">
              <div className="font-medium flex items-center gap-2">
                <Settings2 className="h-4 w-4" />
                Accessibility
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-ink/50 dark:text-white/50 hover:text-ink dark:hover:text-white transition-colors"
              >
                &times;
              </button>
            </div>
            <div className="p-4 space-y-4">
              <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-3">
                  <Type className="h-5 w-5 text-ink/70 dark:text-white/70 group-hover:text-ocean transition-colors" />
                  <span className="text-sm font-medium">Large Text</span>
                </div>
                <input
                  type="checkbox"
                  checked={largeText}
                  onChange={(e) => setLargeText(e.target.checked)}
                  className="sr-only"
                />
                <div className={`w-10 h-5 rounded-full transition-colors ${largeText ? 'bg-ocean' : 'bg-gray-200 dark:bg-gray-700'}`}>
                  <div className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${largeText ? 'translate-x-5' : 'translate-x-0'}`} />
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-3">
                  <Contrast className="h-5 w-5 text-ink/70 dark:text-white/70 group-hover:text-ocean transition-colors" />
                  <span className="text-sm font-medium">High Contrast</span>
                </div>
                <input
                  type="checkbox"
                  checked={highContrast}
                  onChange={(e) => setHighContrast(e.target.checked)}
                  className="sr-only"
                />
                <div className={`w-10 h-5 rounded-full transition-colors ${highContrast ? 'bg-ocean' : 'bg-gray-200 dark:bg-gray-700'}`}>
                  <div className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${highContrast ? 'translate-x-5' : 'translate-x-0'}`} />
                </div>
              </label>

              <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-3">
                  {reducedMotion ? <EyeOff className="h-5 w-5 text-ink/70 dark:text-white/70 group-hover:text-ocean transition-colors" /> : <Eye className="h-5 w-5 text-ink/70 dark:text-white/70 group-hover:text-ocean transition-colors" />}
                  <span className="text-sm font-medium">Reduced Motion</span>
                </div>
                <input
                  type="checkbox"
                  checked={reducedMotion}
                  onChange={(e) => setReducedMotion(e.target.checked)}
                  className="sr-only"
                />
                <div className={`w-10 h-5 rounded-full transition-colors ${reducedMotion ? 'bg-ocean' : 'bg-gray-200 dark:bg-gray-700'}`}>
                  <div className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${reducedMotion ? 'translate-x-5' : 'translate-x-0'}`} />
                </div>
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
