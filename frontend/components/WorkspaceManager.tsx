'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, Folder, X, Plus, Trash2, Check } from 'lucide-react';
import { useAnalyticsFilter } from './analytics/AnalyticsFilterContext';

interface Workspace {
  id: string;
  name: string;
  filters: {
    selectedCourt: string | null;
    selectedCaseType: string | null;
  };
}

export function WorkspaceManager() {
  const [isOpen, setIsOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const { filters, setFilter, clearFilters } = useAnalyticsFilter();

  useEffect(() => {
    // Load workspaces from local storage
    const saved = localStorage.getItem('judiciary_workspaces');
    if (saved) {
      try {
        setWorkspaces(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse workspaces', e);
      }
    }
  }, []);

  const saveWorkspaces = (newWorkspaces: Workspace[]) => {
    setWorkspaces(newWorkspaces);
    localStorage.setItem('judiciary_workspaces', JSON.stringify(newWorkspaces));
  };

  const handleSaveCurrent = () => {
    if (!newWorkspaceName.trim()) return;
    const newWorkspace: Workspace = {
      id: Date.now().toString(),
      name: newWorkspaceName.trim(),
      filters: { ...filters },
    };
    saveWorkspaces([...workspaces, newWorkspace]);
    setNewWorkspaceName('');
  };

  const handleLoadWorkspace = (workspace: Workspace) => {
    clearFilters();
    if (workspace.filters.selectedCourt) {
      setFilter('selectedCourt', workspace.filters.selectedCourt);
    }
    if (workspace.filters.selectedCaseType) {
      setFilter('selectedCaseType', workspace.filters.selectedCaseType);
    }
    setIsOpen(false);
  };

  const handleDeleteWorkspace = (id: string) => {
    saveWorkspaces(workspaces.filter(w => w.id !== id));
  };

  return (
    <div className="relative z-50 tour-workspace">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg border border-ink/15 px-3 py-1.5 text-sm hover:bg-ink/5 dark:hover:bg-white/10 dark:text-white dark:border-white/20 transition-colors"
      >
        <Folder size={16} />
        <span className="hidden sm:inline">Workspaces</span>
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
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-ink/10 bg-white p-4 shadow-xl dark:bg-ink dark:border-white/10 z-50"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-lg dark:text-white">Saved Workspaces</h3>
                <button onClick={() => setIsOpen(false)} className="text-ink/60 hover:text-ink dark:text-white/60 dark:hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="mb-4">
                <label className="mb-2 block text-xs font-medium text-ink/70 dark:text-white/70">
                  Save Current Filter State
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newWorkspaceName}
                    onChange={(e) => setNewWorkspaceName(e.target.value)}
                    placeholder="Workspace name..."
                    className="flex-1 rounded-lg border border-ink/15 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-blue-500 dark:border-white/20 dark:text-white"
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveCurrent()}
                  />
                  <button
                    onClick={handleSaveCurrent}
                    disabled={!newWorkspaceName.trim()}
                    className="flex items-center justify-center rounded-lg bg-ink px-3 py-1.5 text-white disabled:opacity-50 dark:bg-white dark:text-ink hover:opacity-90 transition-opacity"
                  >
                    <Save size={16} />
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {workspaces.length === 0 ? (
                  <p className="text-center text-sm text-ink/50 dark:text-white/50 py-4">
                    No saved workspaces yet.
                  </p>
                ) : (
                  workspaces.map((workspace) => (
                    <div
                      key={workspace.id}
                      className="group flex items-center justify-between rounded-lg border border-ink/10 bg-ink/5 p-2 px-3 dark:border-white/10 dark:bg-white/5"
                    >
                      <button
                        onClick={() => handleLoadWorkspace(workspace)}
                        className="flex-1 text-left text-sm font-medium dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        {workspace.name}
                      </button>
                      <button
                        onClick={() => handleDeleteWorkspace(workspace.id)}
                        className="text-ink/40 opacity-0 group-hover:opacity-100 hover:text-red-500 dark:text-white/40 dark:hover:text-red-400 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
