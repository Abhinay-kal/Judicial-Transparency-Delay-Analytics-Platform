"use client";

import { ReactNode } from "react";
import { AnalyticsFilterProvider } from "@/components/analytics/AnalyticsFilterContext";

// Initialize safe storage on client mount
if (typeof window !== 'undefined') {
  import('@/lib/storage').catch(() => {});
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AnalyticsFilterProvider>
      {children}
    </AnalyticsFilterProvider>
  );
}
