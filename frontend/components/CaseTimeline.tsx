'use client';

import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Calendar, FileText, Scale } from 'lucide-react';
import { ErrorBoundary } from './ErrorBoundary';
import { API_BASE } from '@/components/api';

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
    case 'filing': return 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20';
    case 'hearing': return 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20';
    case 'adjournment': return 'bg-destructive/10 text-destructive border-destructive/20';
    case 'judgment': return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20';
    default: return 'bg-muted text-muted-foreground border-border';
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
      const res = await fetch(`${API_BASE}/cases/${cid}/timeline`);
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
    <div className="bg-card text-card-foreground p-6 rounded-xl border border-border flex flex-col h-[500px]">
      <div className="flex justify-between items-center mb-6 gap-4">
        <div>
          <h3 className="font-semibold text-base text-foreground">Case Journey Timeline</h3>
          <p className="text-sm text-muted-foreground">Chronological history of case progression.</p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="number"
            value={caseIdInput}
            onChange={e => setCaseIdInput(e.target.value)}
            className="w-20 px-2.5 py-1.5 text-sm font-mono tabular-nums border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            placeholder="Case ID"
          />
          <button
            onClick={() => setActiveId(caseIdInput)}
            className="btn-press px-3 py-1.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
          >
            Load
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-y-auto pr-2">
        {isLoading ? (
          <div className="text-center py-10 text-sm text-muted-foreground">Loading timeline...</div>
        ) : events.length === 0 ? (
          <div className="text-center py-10 text-sm text-muted-foreground">No timeline events found for Case ID {activeId}.</div>
        ) : (
          <div className="space-y-4">
            {events.map((event, index) => (
              <div
                key={event.id}
                className="flex gap-4"
              >
                <div className="flex flex-col items-center mt-0.5">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-card ${getEventColor(event.type)}`}>
                    {getEventIcon(event.type)}
                  </div>
                  {index < events.length - 1 && events[index + 1].durationFromPrevious !== undefined && (
                    <div className="my-1.5 flex items-center justify-center">
                      <span className="font-mono tabular-nums text-[10px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        +{events[index + 1].durationFromPrevious}d
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex-1 rounded-xl border border-border bg-muted/20 p-4">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="font-medium text-sm text-foreground">{event.title}</h4>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {new Date(event.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{event.description}</p>
                  {event.type === 'adjournment' && (
                    <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                      <AlertCircle size={12} />
                      <span>Delay Detected</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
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
