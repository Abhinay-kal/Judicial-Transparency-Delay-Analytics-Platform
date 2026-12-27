'use client';

import React from 'react';
import { ErrorBoundary as ReactErrorBoundary, FallbackProps } from 'react-error-boundary';
import { AlertTriangle, RefreshCw } from 'lucide-react';

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div className="flex flex-col items-center justify-center p-6 text-center rounded-xl border border-destructive/30 bg-destructive/5 min-h-[200px]">
      <div className="w-11 h-11 mb-3 rounded-lg bg-destructive/15 flex items-center justify-center">
        <AlertTriangle className="w-5 h-5 text-destructive" />
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">Something went wrong</h3>
      <p className="text-sm text-muted-foreground max-w-md mb-4 text-balance">
        {(error as Error)?.message || "An unexpected error occurred while rendering this component."}
      </p>

      <button
        onClick={resetErrorBoundary}
        className="btn-press flex items-center gap-2 px-4 py-2 bg-destructive/10 hover:bg-destructive/20 text-destructive rounded-lg transition-colors font-medium text-sm"
      >
        <RefreshCw className="w-4 h-4" />
        Try again
      </button>
    </div>
  );
}

export function ErrorBoundary({ children }: { children: React.ReactNode }) {
  return (
    <ReactErrorBoundary FallbackComponent={ErrorFallback}>
      {children}
    </ReactErrorBoundary>
  );
}
