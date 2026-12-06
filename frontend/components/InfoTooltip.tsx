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
        className="text-gray-400 hover:text-blue-500 cursor-help"
        data-tooltip-id={id}
        data-tooltip-content={content}
      />
      {mounted && (
        <Tooltip
          id={id}
          className="max-w-xs z-50 text-sm !bg-gray-800 !text-white dark:!bg-gray-100 dark:!text-black"
          place="top"
        />
      )}
    </span>
  );
}
