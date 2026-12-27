'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Scale, IndianRupee, ShieldCheck, Clock, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { API_BASE } from '@/components/api';

const BOUNTIES_API = `${API_BASE.replace(/\/api\/v1$/, '')}/api/bounties`;

export default function LawStudentGigBoard() {
  const [activeTab, setActiveTab] = useState<'open' | 'mine'>('open');
  const [openBounties, setOpenBounties] = useState<any[]>([]);
  const [myBounties, setMyBounties] = useState<any[]>([]);
  const [studentProfile, setStudentProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const STUDENT_ID = 1;

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [openRes, mineRes, profileRes] = await Promise.all([
        fetch(`${BOUNTIES_API}/open`),
        fetch(`${BOUNTIES_API}/student/${STUDENT_ID}`),
        fetch(`${BOUNTIES_API}/student/${STUDENT_ID}/profile`)
      ]);
      if (openRes.ok) setOpenBounties(await openRes.json());
      if (mineRes.ok) setMyBounties(await mineRes.json());
      if (profileRes.ok) setStudentProfile(await profileRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleClaim = async (taskId: number) => {
    try {
      const res = await fetch(`${BOUNTIES_API}/${taskId}/claim?student_id=${STUDENT_ID}`, {
        method: 'POST'
      });
      if (res.ok) {
        toast.success('Bounty claimed successfully');
        fetchData();
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to claim bounty');
    }
  };

  const handleSubmitWork = async (taskId: number) => {
    const text = prompt('Enter your legal research or draft text to submit:');
    if (!text) return;

    try {
      const payload = { submission_text: text };
      const res = await fetch(`${BOUNTIES_API}/${taskId}/submit?student_id=${STUDENT_ID}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success('Work submitted for review');
        fetchData();
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to submit work');
    }
  };

  const totalEarned = myBounties
    .filter((b) => b.status === 'COMPLETED')
    .reduce((acc, curr) => acc + curr.reward_amount_inr, 0);
  const totalCompleted = myBounties.filter((b) => b.status === 'COMPLETED').length;

  return (
    <div className="route-shell space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link href="/hub" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
          &larr; Back to Operations Hub
        </Link>
      </div>

      {/* Header / Student Profile */}
      <div className="bg-card border border-border rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-14 h-14 bg-primary/10 text-primary rounded-xl flex items-center justify-center border border-primary/20 shrink-0">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-foreground">{studentProfile?.name || 'Law Student Contributor'}</h1>
              {studentProfile && <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
            </div>
            <p className="text-muted-foreground text-sm">
              {studentProfile?.university || 'Legal Aid Clinic'} • Class of {studentProfile?.graduation_year || '2026'}
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-1.5">
              {studentProfile && (
                <span className="font-mono text-amber-600 dark:text-amber-400 text-xs">
                  ★ {studentProfile.rating.toFixed(1)} ({studentProfile.total_ratings_count} reviews)
                </span>
              )}
              <span className="text-muted-foreground text-[11px] bg-muted px-2 py-0.5 rounded border border-border font-mono">
                Wallet: {studentProfile?.wallet_address || 'Not Connected'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex gap-6 relative z-10">
          <div className="text-left md:text-right">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Earned</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
              <IndianRupee className="w-4 h-4" /> {totalEarned.toFixed(2)}
            </p>
          </div>
          <div className="text-left md:text-right">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Tasks Done</p>
            <p className="font-mono tabular-nums text-2xl font-semibold text-foreground">{totalCompleted}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-border">
          <button
            onClick={() => setActiveTab('open')}
            className={`pb-3 px-4 font-medium text-sm transition-colors border-b-2 -mb-px ${
              activeTab === 'open'
                ? 'text-primary border-primary'
                : 'text-muted-foreground border-transparent hover:text-foreground'
            }`}
          >
            Open Bounties
          </button>
          <button
            onClick={() => setActiveTab('mine')}
            className={`pb-3 px-4 font-medium text-sm transition-colors border-b-2 -mb-px ${
              activeTab === 'mine'
                ? 'text-primary border-primary'
                : 'text-muted-foreground border-transparent hover:text-foreground'
            }`}
          >
            My Tasks
          </button>
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-sm text-muted-foreground animate-pulse">Loading bounties...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeTab === 'open' ? (
              openBounties.length === 0 ? (
                <div className="col-span-full py-16 text-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">
                  No open bounties at the moment. Check back later.
                </div>
              ) : (
                openBounties.map((bounty) => (
                  <div key={bounty.id} className="bg-card border border-border rounded-xl p-5 flex flex-col hover:border-primary/40 transition-colors">
                    <div className="flex justify-between items-start mb-3">
                      <span className="bg-muted text-muted-foreground text-xs px-2 py-0.5 rounded font-mono">
                        Case #{bounty.case_id}
                      </span>
                      <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold flex items-center text-sm">
                        <IndianRupee className="w-3.5 h-3.5" /> {bounty.reward_amount_inr}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-foreground mb-1.5">{bounty.title}</h3>
                    <p className="text-sm text-muted-foreground mb-5 flex-1 line-clamp-3">{bounty.description}</p>

                    <button
                      onClick={() => handleClaim(bounty.id)}
                      className="btn-press w-full bg-primary text-primary-foreground font-medium py-2 rounded-lg hover:bg-primary/90 transition-colors text-xs uppercase tracking-wider"
                    >
                      Claim Bounty
                    </button>
                  </div>
                ))
              )
            ) : myBounties.length === 0 ? (
              <div className="col-span-full py-16 text-center text-sm text-muted-foreground border border-dashed border-border rounded-xl">
                You haven&apos;t claimed any tasks yet.
              </div>
            ) : (
              myBounties.map((bounty) => (
                <div key={bounty.id} className="bg-card border border-border rounded-xl p-5 flex flex-col">
                  <div className="flex justify-between items-start mb-3">
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-medium uppercase tracking-wider ${
                        bounty.status === 'COMPLETED'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : bounty.status === 'IN_REVIEW'
                          ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {bounty.status}
                    </span>
                    <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold flex items-center text-sm">
                      <IndianRupee className="w-3.5 h-3.5" /> {bounty.reward_amount_inr}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-foreground mb-1.5">{bounty.title}</h3>
                  <p className="text-sm text-muted-foreground mb-5 flex-1 line-clamp-2">{bounty.description}</p>

                  {bounty.status === 'CLAIMED' && (
                    <button
                      onClick={() => handleSubmitWork(bounty.id)}
                      className="btn-press w-full bg-primary text-primary-foreground font-medium py-2 rounded-lg hover:bg-primary/90 transition-colors text-xs uppercase tracking-wider"
                    >
                      Submit Work
                    </button>
                  )}

                  {bounty.status === 'IN_REVIEW' && (
                    <button
                      disabled
                      className="w-full bg-muted text-muted-foreground font-medium py-2 rounded-lg border border-border cursor-not-allowed text-xs uppercase tracking-wider flex justify-center items-center gap-2"
                    >
                      <Clock className="w-3.5 h-3.5" /> Under Review
                    </button>
                  )}

                  {bounty.status === 'COMPLETED' && (
                    <button
                      disabled
                      className="w-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-medium py-2 rounded-lg cursor-not-allowed text-xs uppercase tracking-wider flex justify-center items-center gap-2"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Paid Out
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
