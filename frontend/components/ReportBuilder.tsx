'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileDown, CheckSquare, Square, X, Download, Printer } from 'lucide-react';
import { ErrorBoundary } from './ErrorBoundary';
import { API_BASE } from '@/components/api';

interface ReportSection {
  id: string;
  label: string;
  selected: boolean;
}

const defaultSections: ReportSection[] = [
  { id: 'overview', label: 'Executive Overview', selected: true },
  { id: 'heatmap', label: 'Geographic Heatmap', selected: true },
  { id: 'delay_predict', label: 'Delay Predictions', selected: false },
  { id: 'network', label: 'Network Graph Analysis', selected: false },
  { id: 'compare', label: 'Judge/Advocate Comparison', selected: false },
];

function ReportBuilderInner() {
  const [isOpen, setIsOpen] = useState(false);
  const [sections, setSections] = useState<ReportSection[]>(defaultSections);
  const [isGenerating, setIsGenerating] = useState(false);

  const toggleSection = (id: string) => {
    setSections(sections.map(s => s.id === id ? { ...s, selected: !s.selected } : s));
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const apiRoot = API_BASE.replace(/\/api\/v1$/, '/api');
      const res = await fetch(`${apiRoot}/cases/export`);
      if (res.ok) {
        const data = await res.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'judiciary_report.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        alert('Failed to generate report.');
      }
    } catch (e) {
      console.error(e);
      alert('Error generating report.');
    } finally {
      setIsGenerating(false);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative z-40 tour-report">
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 rounded-lg bg-ocean px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-ocean/90 transition-colors"
      >
        <FileDown size={16} />
        <span>Export Report</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-ink/20 backdrop-blur-sm dark:bg-black/40 z-40"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md rounded-2xl border border-ink/10 bg-white p-6 shadow-2xl dark:bg-ink dark:border-white/10 z-50"
            >
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-xl dark:text-white">Build Report</h3>
                  <p className="text-sm text-ink/60 dark:text-white/60">Select sections to include in your PDF</p>
                </div>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="rounded-full bg-ink/5 p-2 text-ink/60 hover:bg-ink/10 hover:text-ink dark:bg-white/5 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mb-6 space-y-2 max-h-[400px] overflow-y-auto pr-2">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => toggleSection(section.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 transition-colors ${
                      section.selected 
                        ? 'border-ocean/40 bg-ocean/5 dark:border-ocean/60 dark:bg-ocean/20' 
                        : 'border-ink/10 bg-white hover:bg-ink/5 dark:border-white/10 dark:bg-ink dark:hover:bg-white/5'
                    }`}
                  >
                    <div className={section.selected ? 'text-ocean' : 'text-ink/40 dark:text-white/40'}>
                      {section.selected ? <CheckSquare size={20} /> : <Square size={20} />}
                    </div>
                    <span className="font-medium text-sm dark:text-white">{section.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || !sections.some(s => s.selected)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-ocean px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-ocean/90 disabled:opacity-50 transition-colors"
                >
                  {isGenerating ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="h-4 w-4 rounded-full border-2 border-white border-t-transparent"
                    />
                  ) : (
                    <Download size={16} />
                  )}
                  <span>{isGenerating ? 'Generating PDF...' : 'Download PDF'}</span>
                </button>
                <button
                  className="flex items-center justify-center gap-2 rounded-lg border border-ink/20 px-4 py-2.5 text-sm font-medium text-ink hover:bg-ink/5 dark:border-white/20 dark:text-white dark:hover:bg-white/5 transition-colors"
                >
                  <Printer size={16} />
                  <span className="sr-only sm:not-sr-only sm:inline">Print</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ReportBuilder() {
  return (
    <ErrorBoundary>
      <ReportBuilderInner />
    </ErrorBoundary>
  );
}
