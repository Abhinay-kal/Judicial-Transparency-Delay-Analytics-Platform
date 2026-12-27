'use client';

import React, { useState, useEffect } from 'react';
import { AlertTriangle, TrendingUp, Search, Network, Briefcase, IndianRupee } from 'lucide-react';
import { API_BASE } from '@/components/api';

interface AnomalyData {
  entity_node_id: number;
  anomaly_detected: boolean;
  max_yoy_growth_pct: number;
  growth_timeline: Array<{
    from_year: number;
    to_year: number;
    growth_percentage: number;
    absolute_growth_inr: number;
    is_anomaly: boolean;
  }>;
}

interface ConflictData {
  case_id: number;
  conflicts_found: number;
  conflicts: Array<{
    target_role: string;
    degrees_of_separation: number;
    path_chain: string[];
    node_ids: number[];
  }>;
}

export function FinancialForensicsDashboard() {
  const [targetId, setTargetId] = useState('');
  const [anomalyData, setAnomalyData] = useState<AnomalyData | null>(null);
  const [conflictData, setConflictData] = useState<ConflictData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const formatINR = (amount: number) => {
    if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
    if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const runScan = async () => {
    if (!targetId) return;
    setIsLoading(true);
    try {
      const apiRoot = API_BASE.replace(/\/api\/v1$/, '/api');
      // 1. Fetch Wealth Anomalies
      const anomalyRes = await fetch(`${apiRoot}/forensics/wealth-anomalies/${targetId}`);
      if (anomalyRes.ok) {
        const ad = await anomalyRes.json();
        setAnomalyData(ad);
      }

      // 2. Fetch Conflicts of Interest
      const conflictRes = await fetch(`${apiRoot}/forensics/conflicts/${targetId}`);
      if (conflictRes.ok) {
        const cd = await conflictRes.json();
        setConflictData(cd);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  // Run on mount only if there's a default ID
  useEffect(() => {
    if (targetId) {
      runScan();
    }
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="bg-[#0a0a0a] border border-zinc-800 rounded-xl overflow-hidden font-mono shadow-2xl">
      <div className="p-4 border-b border-zinc-800 bg-amber-950/20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Briefcase className="text-amber-500 w-5 h-5" />
          <h3 className="text-amber-500 font-bold tracking-widest uppercase text-sm">Financial Forensics Engine</h3>
        </div>
        <div className="flex items-center gap-2">
          <input 
            type="text" 
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="bg-black border border-zinc-800 rounded px-2 py-1 text-white text-xs w-24 focus:border-amber-500 outline-none"
            placeholder="Target ID"
          />
          <button 
            onClick={runScan}
            disabled={isLoading}
            className="bg-amber-600 hover:bg-amber-700 text-white p-1.5 rounded transition-colors"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-6 md:p-8">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-zinc-500 space-y-4">
            <Search className="w-8 h-8 animate-spin text-amber-500/50" />
            <p className="text-xs uppercase tracking-widest animate-pulse">Running Recursive Graph Scan...</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-8">
            
            {/* Wealth Anomaly Panel */}
            <div className="space-y-4">
              <h4 className="text-white font-bold uppercase tracking-widest text-xs flex items-center gap-2 border-b border-zinc-800 pb-2">
                <TrendingUp className="w-4 h-4 text-zinc-400" /> Asset Declaration Timeline
              </h4>
              
              {anomalyData ? (
                <div className="space-y-4">
                  {anomalyData.anomaly_detected && (
                    <div className="bg-red-950/30 border border-red-900 rounded p-4 flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-red-500 font-bold text-sm uppercase tracking-wide">Severe Wealth Anomaly</p>
                        <p className="text-red-400/80 text-xs mt-1">
                          A YoY growth of <span className="font-bold text-white">{anomalyData.max_yoy_growth_pct}%</span> was detected, bypassing the 300% safe threshold.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {anomalyData.growth_timeline.map((point, idx) => (
                      <div key={idx} className={`p-3 rounded border flex justify-between items-center ${point.is_anomaly ? 'bg-red-950/20 border-red-900/50' : 'bg-black border-zinc-800'}`}>
                        <div>
                          <p className="text-[10px] text-zinc-500 uppercase">{point.from_year} &rarr; {point.to_year}</p>
                          <p className={`text-sm font-bold ${point.is_anomaly ? 'text-red-500' : 'text-zinc-300'}`}>
                            +{point.growth_percentage}%
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-zinc-500 uppercase">Net Growth</p>
                          <p className="text-sm font-mono text-zinc-300">
                            +{formatINR(point.absolute_growth_inr)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-zinc-600">No disclosure data found for this entity.</p>
              )}
            </div>

            {/* Conflicts of Interest Panel */}
            <div className="space-y-4">
              <h4 className="text-white font-bold uppercase tracking-widest text-xs flex items-center gap-2 border-b border-zinc-800 pb-2">
                <Network className="w-4 h-4 text-zinc-400" /> Undisclosed Conflicts of Interest
              </h4>
              
              {conflictData && conflictData.conflicts_found > 0 ? (
                <div className="space-y-4">
                  <div className="bg-amber-950/30 border border-amber-900/50 rounded p-4">
                    <p className="text-amber-500 font-bold text-sm mb-1 uppercase tracking-wide">
                      {conflictData.conflicts_found} Conflict(s) Detected
                    </p>
                    <p className="text-amber-400/70 text-xs">
                      The assigned judge is financially linked to the defense counsel through corporate structures.
                    </p>
                  </div>

                  {conflictData.conflicts.map((conflict, idx) => (
                    <div key={idx} className="bg-black border border-zinc-800 rounded p-4 relative">
                      <span className="absolute -top-2.5 right-2 bg-zinc-800 text-zinc-300 text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-full font-bold">
                        {conflict.degrees_of_separation} Degrees
                      </span>
                      
                      <div className="space-y-3 mt-2">
                        {conflict.path_chain.map((path, pIdx) => {
                          // Rough parsing for visual styling: (A) -[REL]-> (B)
                          const parts = path.split('->');
                          return (
                            <div key={pIdx} className="text-xs">
                              <p className="text-zinc-300 mb-1">{parts[0]} &rarr;</p>
                              {parts[1] && <p className="text-zinc-500 ml-4 border-l-2 border-zinc-800 pl-2">{parts[1].trim()}</p>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-green-950/20 border border-green-900/50 rounded p-4 flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <p className="text-green-500 text-xs uppercase tracking-widest font-bold">No direct financial conflicts found</p>
                </div>
              )}
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
