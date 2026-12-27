'use client';

import React, { useEffect, useState } from 'react';
import { Tooltip } from 'react-tooltip';
import { Info } from 'lucide-react';

interface InfoTooltipProps {
  id: string;
  content: string;
}

export function InfoTooltip({ id, content }: InfoTooltipProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <span className="inline-flex items-center ml-1">
      <Info
        size={14}
        className="text-muted-foreground hover:text-foreground cursor-help transition-colors"
        data-tooltip-id={id}
        data-tooltip-content={content}
      />
      {mounted && (
        <Tooltip
          id={id}
          className="max-w-xs z-50 text-xs !rounded-lg !border !border-border !bg-popover !text-popover-foreground !shadow-lg"
          place="top"
        />
      )}
    </span>
  );
}
