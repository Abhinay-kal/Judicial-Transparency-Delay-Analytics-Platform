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
    <div className="flex flex-col items-center justify-center p-8 text-center rounded-xl border border-dashed border-ink/20 dark:border-white/20 bg-ink/5 dark:bg-white/5 min-h-[300px]">
      <div className="w-16 h-16 mb-4 rounded-full bg-ocean/10 flex items-center justify-center">
        <Icon className="w-8 h-8 text-ocean" />
      </div>
      <h3 className="text-lg font-semibold text-ink dark:text-white mb-2">{title}</h3>
      <p className="text-sm text-ink/60 dark:text-white/60 max-w-md mb-6">{description}</p>
      
      {action && (
        <button
          onClick={action.onClick}
          className="px-4 py-2 bg-ocean hover:bg-ocean/90 text-white rounded-md transition-colors font-medium text-sm"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
