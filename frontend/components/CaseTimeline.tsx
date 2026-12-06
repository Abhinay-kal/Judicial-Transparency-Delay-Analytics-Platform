'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, CheckCircle2, AlertCircle, Calendar, FileText, Scale } from 'lucide-react';
import { ErrorBoundary } from './ErrorBoundary';

interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  type: 'filing' | 'hearing' | 'adjournment' | 'judgment' | 'other';
  durationFromPrevious?: number; // days
}

const events: TimelineEvent[] = [
  { id: '1', date: '2023-01-15', title: 'Case Filed', description: 'Initial petition filed by advocate.', type: 'filing' },
  { id: '2', date: '2023-02-10', title: 'First Hearing', description: 'Notices issued to respondents.', type: 'hearing', durationFromPrevious: 26 },
  { id: '3', date: '2023-04-05', title: 'Adjournment', description: 'Judge on leave. Rescheduled.', type: 'adjournment', durationFromPrevious: 54 },
  { id: '4', date: '2023-06-20', title: 'Evidence Recording', description: 'Witness statements recorded.', type: 'hearing', durationFromPrevious: 76 },
  { id: '5', date: '2023-09-15', title: 'Final Arguments', description: 'Both sides presented final arguments.', type: 'hearing', durationFromPrevious: 87 },
  { id: '6', date: '2023-10-30', title: 'Judgment Reserved', description: 'Order reserved by the bench.', type: 'judgment', durationFromPrevious: 45 },
];

const getEventIcon = (type: TimelineEvent['type']) => {
  switch (type) {
    case 'filing': return <FileText size={18} />;
    case 'hearing': return <Scale size={18} />;
    case 'adjournment': return <AlertCircle size={18} className="text-red-500" />;
    case 'judgment': return <CheckCircle2 size={18} className="text-green-500" />;
    default: return <Calendar size={18} />;
  }
};

const getEventColor = (type: TimelineEvent['type']) => {
  switch (type) {
    case 'filing': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800';
    case 'hearing': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-800';
    case 'adjournment': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800';
    case 'judgment': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800';
    default: return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400 border-gray-200 dark:border-gray-700';
  }
};

function CaseTimelineInner() {
  const [caseIdInput, setCaseIdInput] = useState('1');
  const [activeId, setActiveId] = useState('1');
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchTimeline = async (cid: string) => {
    if (!cid) return;
    setIsLoading(true);
    try {
      const res = await fetch(`http://localhost:8000/api/cases/${cid}/timeline`);
      if (res.ok) {
        const data = await res.json();
        // map hearing items to TimelineEvent format
        const mapped = data.map((h: any, i: number) => {
          const type = h.outcome_type?.toLowerCase() === 'adjourned' ? 'adjournment' : 'hearing';
          return {
            id: h.id.toString(),
            date: h.date,
            title: h.outcome_type || 'Hearing',
            description: h.outcome_text || 'Details not available.',
            type: type,
            durationFromPrevious: i > 0 ? Math.floor((new Date(h.date).getTime() - new Date(data[i-1].date).getTime()) / (1000 * 3600 * 24)) : undefined
          };
        });
        setEvents(mapped);
      } else {
        setEvents([]);
      }
    } catch (e) {
      console.error(e);
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchTimeline(activeId);
  }, [activeId]);

  return (
    <div className="bg-white dark:bg-ink p-6 rounded-xl border border-ink/10 dark:border-white/10 shadow-sm flex flex-col h-[500px]">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="font-semibold text-lg">Case Journey Timeline</h3>
          <p className="text-sm text-ink/60 dark:text-white/60">Chronological history of case progression.</p>
        </div>
        
        <div className="flex items-center space-x-2">
          <input 
            type="number" 
            value={caseIdInput}
            onChange={e => setCaseIdInput(e.target.value)}
            className="w-20 px-2 py-1 text-sm border border-ink/20 rounded dark:bg-ink dark:text-white"
            placeholder="Case ID"
          />
          <button 
            onClick={() => setActiveId(caseIdInput)}
            className="px-3 py-1 bg-ocean text-white text-sm rounded hover:bg-ocean/90"
          >
            Load
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-ink/20 dark:scrollbar-thumb-white/20">
        {isLoading ? (
          <div className="text-center py-10 text-ink/50">Loading timeline...</div>
        ) : events.length === 0 ? (
          <div className="text-center py-10 text-ink/50">No timeline events found for Case ID {activeId}.</div>
        ) : (
          <div className="space-y-6">
            <div className="absolute left-[15px] top-4 bottom-4 w-0.5 bg-ink/10 dark:bg-white/10 z-0"></div>
            
            {events.map((event, index) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.15, duration: 0.4 }}
              className="flex gap-4"
            >
              <div className="flex flex-col items-center mt-1">
                <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 bg-white dark:bg-ink shadow-sm ${getEventColor(event.type)}`}>
                  {getEventIcon(event.type)}
                </div>
                {index < events.length - 1 && events[index + 1].durationFromPrevious && (
                  <div className="my-1 flex items-center justify-center h-full w-full">
                    <span className="text-[10px] font-medium text-ink/40 dark:text-white/40 bg-white dark:bg-ink px-1 rounded">
                      {events[index + 1].durationFromPrevious}d
                    </span>
                  </div>
                )}
              </div>
              
              <div className={`flex-1 rounded-xl border p-4 ${getEventColor(event.type).replace('text-', 'border-').replace('bg-', 'bg-').split(' ')[0]} bg-opacity-50 dark:bg-opacity-20 backdrop-blur-sm`}>
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-medium dark:text-white">{event.title}</h3>
                  <span className="text-xs text-ink/50 dark:text-white/50">{new Date(event.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <p className="text-sm text-ink/70 dark:text-white/70">{event.description}</p>
                {event.type === 'adjournment' && (
                  <div className="mt-2 inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-900/40 dark:text-red-400">
                    <AlertCircle size={12} />
                    <span>Delay Detected</span>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>)}
      </div>
    </div>
  );
}

export function CaseTimeline() {
  return (
    <ErrorBoundary>
      <CaseTimelineInner />
    </ErrorBoundary>
  );
}
