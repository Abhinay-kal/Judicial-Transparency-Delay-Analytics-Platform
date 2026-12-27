'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 p-8 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-card text-ocean">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mb-1.5 text-base font-semibold text-foreground">{title}</h3>
      <p className="mb-5 max-w-md text-xs leading-relaxed text-muted-foreground">{description}</p>

      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="btn-press rounded-lg bg-ocean px-4 py-2 text-xs font-medium text-white hover:bg-ocean/90"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
