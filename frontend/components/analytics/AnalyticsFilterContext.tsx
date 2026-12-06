'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface AnalyticsFilterState {
  selectedCourt: string | null;
  selectedCaseType: string | null;
}

interface AnalyticsFilterContextType {
  filters: AnalyticsFilterState;
  setFilter: (key: keyof AnalyticsFilterState, value: string | null) => void;
  clearFilters: () => void;
}

const AnalyticsFilterContext = createContext<AnalyticsFilterContextType | undefined>(undefined);

export function AnalyticsFilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<AnalyticsFilterState>({
    selectedCourt: null,
    selectedCaseType: null,
  });

  const setFilter = (key: keyof AnalyticsFilterState, value: string | null) => {
    setFilters((prev) => {
      // Toggle off if clicking the same value
      if (prev[key] === value) {
        return { ...prev, [key]: null };
      }
      return { ...prev, [key]: value };
    });
  };

  const clearFilters = () => {
    setFilters({
      selectedCourt: null,
      selectedCaseType: null,
    });
  };

  return (
    <AnalyticsFilterContext.Provider value={{ filters, setFilter, clearFilters }}>
      {children}
    </AnalyticsFilterContext.Provider>
  );
}

export function useAnalyticsFilter() {
  const context = useContext(AnalyticsFilterContext);
  if (context === undefined) {
    throw new Error('useAnalyticsFilter must be used within an AnalyticsFilterProvider');
  }
  return context;
}
