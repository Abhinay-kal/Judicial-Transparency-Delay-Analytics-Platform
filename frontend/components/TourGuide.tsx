'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Step, STATUS } from 'react-joyride';

// Dynamically import Joyride to avoid SSR issues and the default export warning
const Joyride = dynamic<any>(() => import('react-joyride').then((mod) => mod.Joyride), { ssr: false });

const steps: Step[] = [
  {
    target: 'body',
    content: 'Welcome to the advanced Judiciary Accountability Dashboard! Let us give you a quick tour of the new features.',
    placement: 'center',
  },
  {
    target: '.tour-workspace',
    content: 'Save and load your favorite filter combinations and layouts using the new Workspace Manager.',
  },
  {
    target: '.tour-report',
    content: 'Click here to bundle your current view into a comprehensive, exportable PDF report.',
  },
  {
    target: '.tour-predictive',
    content: 'Use this tool to predict the probability of case delays based on historical data.',
  },
  {
    target: '.tour-network',
    content: 'Visualize the relationships and frequency of appearances between advocates and judges.',
  },
  {
    target: '.tour-compare',
    content: 'Compare two judges or advocates side-by-side to benchmark their performance.',
  },
  {
    target: '.tour-copilot-trigger',
    content: 'Meet your new AI Legal Copilot! Ask questions to get instant, data-backed answers and visualizations.',
    placement: 'top-end',
  }
];

export function TourGuide() {
  const [run, setRun] = useState(false);

  useEffect(() => {
    const hasSeenTour = localStorage.getItem('hasSeenTour');
    if (!hasSeenTour) {
      setRun(true);
    }
  }, []);

  const handleJoyrideCallback = (data: any) => {
    const { status } = data;
    if ([STATUS.FINISHED, STATUS.SKIPPED].includes(status as typeof STATUS.FINISHED | typeof STATUS.SKIPPED)) {
      localStorage.setItem('hasSeenTour', 'true');
      setRun(false);
    }
  };

  return (
    // @ts-ignore
    <Joyride
      steps={steps}
      run={run}
      continuous
      showProgress
      showSkipButton
      callback={handleJoyrideCallback}
      styles={{
        options: {
          primaryColor: '#0f62fe',
          zIndex: 1000,
        },
      }}
    />
  );
}
