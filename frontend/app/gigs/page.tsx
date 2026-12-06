'use client';

import React, { useState, useEffect } from 'react';
import { Scale, IndianRupee, ShieldCheck, Clock, FileText, CheckCircle } from 'lucide-react';
import Link from 'next/link';

interface Bounty {
  id: number;
  case_id: number;
  title: string;
  description: string;
  reward_amount_inr: number;
  status?: string;
}

export default function LawStudentGigBoard() {
  const [activeTab, setActiveTab] = useState<'open' | 'mine'>('open');
  const [openBounties, setOpenBounties] = useState<any[]>([]);
  const [myBounties, setMyBounties] = useState<any[]>([]);
  const [studentProfile, setStudentProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Hardcoded for demo since we don't have auth
  const STUDENT_ID = 1;

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [openRes, mineRes, profileRes] = await Promise.all([
        fetch('http://localhost:8000/api/bounties/open'),
        fetch(`http://localhost:8000/api/bounties/student/${STUDENT_ID}`),
        fetch(`http://localhost:8000/api/bounties/student/${STUDENT_ID}/profile`)
      ]);
      if (openRes.ok) setOpenBounties(await openRes.json());
      if (mineRes.ok) setMyBounties(await mineRes.json());
      if (profileRes.ok) setStudentProfile(await profileRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleClaim = async (taskId: number) => {
    try {
      const res = await fetch(`http://localhost:8000/api/bounties/${taskId}/claim?student_id=${STUDENT_ID}`, {
        method: 'POST'
      });
      if (res.ok) {
        alert("Bounty claimed successfully!");
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSubmitWork = async (taskId: number) => {
    const text = prompt("Enter your legal research or draft text to submit:");
    if (!text) return;
    
    try {
      const payload = { submission_text: text };
      const res = await fetch(`http://localhost:8000/api/bounties/${taskId}/submit?student_id=${STUDENT_ID}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert("Work submitted for review!");
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Calculate totals from myBounties
  const totalEarned = myBounties.filter(b => b.status === 'COMPLETED').reduce((acc, curr) => acc + curr.reward_amount_inr, 0);
  const totalCompleted = myBounties.filter(b => b.status === 'COMPLETED').length;

  return (
    <div className="min-h-screen bg-black text-white p-6 md:p-12 font-mono">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Navigation */}
        <div className="flex items-center gap-4 text-zinc-400 text-sm mb-12">
          <Link href="/hub" className="hover:text-white transition-colors">&larr; Back to Hub</Link>
        </div>

        {/* Header / Student Profile Mockup */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Scale className="w-48 h-48" />
          </div>
          
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-16 h-16 bg-gradient-to-br from-zinc-800 to-zinc-900 rounded-full flex items-center justify-center border border-zinc-700 shadow-xl">
              <span className="text-xl font-bold">{studentProfile?.name?.split(' ').map((n: string) => n[0]).join('') || 'ST'}</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold">{studentProfile?.name }</h1>
                {studentProfile && <ShieldCheck className="w-5 h-5 text-green-500"  />}
              </div>
              <p className="text-zinc-400 text-sm">{studentProfile?.university } • Class of {studentProfile?.graduation_year }</p>
              <div className="flex items-center gap-3 mt-1">
                {studentProfile && (
                  <span className="text-yellow-500 text-xs">★ {studentProfile.rating.toFixed(1)} ({studentProfile.total_ratings_count} reviews)</span>
                )}
                <span className="text-zinc-500 text-[10px] bg-black px-2 py-0.5 rounded border border-zinc-800 font-mono tracking-widest">
                  Wallet: {studentProfile?.wallet_address || 'Not Connected'}
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex gap-6 relative z-10">
            <div className="text-right">
              <p className="text-xs text-zinc-500 uppercase tracking-widest mb-1">Total Earned</p>
              <p className="text-2xl font-bold text-green-400 flex items-center gap-1">
                <IndianRupee className="w-5 h-5" /> {totalEarned.toFixed(2)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-zinc-500 uppercase tracking-widest mb-1">Tasks Done</p>
              <p className="text-2xl font-bold text-white">{totalCompleted}</p>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="space-y-6">
          <div className="flex items-center gap-4 border-b border-zinc-800">
            <button 
              onClick={() => setActiveTab('open')}
              className={`pb-4 px-4 font-bold uppercase tracking-widest text-sm transition-colors ${activeTab === 'open' ? 'text-red-500 border-b-2 border-red-500' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              Open Bounties
            </button>
            <button 
              onClick={() => setActiveTab('mine')}
              className={`pb-4 px-4 font-bold uppercase tracking-widest text-sm transition-colors ${activeTab === 'mine' ? 'text-red-500 border-b-2 border-red-500' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
              My Tasks
            </button>
          </div>

          {isLoading ? (
            <div className="py-20 text-center text-zinc-500 animate-pulse">Loading bounties...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeTab === 'open' ? (
                openBounties.length === 0 ? (
                  <div className="col-span-full py-20 text-center text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
                    No open bounties at the moment. Check back later!
                  </div>
                ) : (
                  openBounties.map(bounty => (
                    <div key={bounty.id} className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-6 flex flex-col hover:border-zinc-700 transition-colors group">
                      <div className="flex justify-between items-start mb-4">
                        <span className="bg-zinc-900 text-zinc-400 text-[10px] px-2 py-1 rounded uppercase tracking-wider font-bold">Case #{bounty.case_id}</span>
                        <span className="text-green-500 font-bold flex items-center">
                          <IndianRupee className="w-4 h-4" /> {bounty.reward_amount_inr}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold mb-2">{bounty.title}</h3>
                      <p className="text-sm text-zinc-500 mb-6 flex-1 line-clamp-3">{bounty.description}</p>
                      
                      <button 
                        onClick={() => handleClaim(bounty.id)}
                        className="w-full bg-zinc-900 text-white font-bold py-2 rounded border border-zinc-800 hover:bg-white hover:text-black hover:border-white transition-all uppercase text-xs tracking-wider"
                      >
                        Claim Bounty
                      </button>
                    </div>
                  ))
                )
              ) : (
                myBounties.length === 0 ? (
                  <div className="col-span-full py-20 text-center text-zinc-500 border border-dashed border-zinc-800 rounded-xl">
                    You haven&apos;t claimed any tasks yet.
                  </div>
                ) : (
                  myBounties.map(bounty => (
                    <div key={bounty.id} className="bg-[#0a0a0a] border border-zinc-800 rounded-xl p-6 flex flex-col">
                      <div className="flex justify-between items-start mb-4">
                        <span className={`text-[10px] px-2 py-1 rounded uppercase tracking-wider font-bold ${
                          bounty.status === 'COMPLETED' ? 'bg-green-950 text-green-500' :
                          bounty.status === 'IN_REVIEW' ? 'bg-yellow-950 text-yellow-500' :
                          'bg-zinc-900 text-zinc-400'
                        }`}>
                          {bounty.status}
                        </span>
                        <span className="text-green-500 font-bold flex items-center">
                          <IndianRupee className="w-4 h-4" /> {bounty.reward_amount_inr}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold mb-2">{bounty.title}</h3>
                      <p className="text-sm text-zinc-500 mb-6 flex-1 line-clamp-2">{bounty.description}</p>
                      
                      {bounty.status === 'CLAIMED' && (
                        <button 
                          onClick={() => handleSubmitWork(bounty.id)}
                          className="w-full bg-red-600 text-white font-bold py-2 rounded hover:bg-red-700 transition-colors uppercase text-xs tracking-wider"
                        >
                          Submit Work
                        </button>
                      )}
                      
                      {bounty.status === 'IN_REVIEW' && (
                        <button disabled className="w-full bg-zinc-900 text-zinc-500 font-bold py-2 rounded border border-zinc-800 cursor-not-allowed uppercase text-xs tracking-wider flex justify-center items-center gap-2">
                          <Clock className="w-4 h-4" /> Under Review
                        </button>
                      )}
                      
                      {bounty.status === 'COMPLETED' && (
                        <button disabled className="w-full bg-green-950 border border-green-900 text-green-500 font-bold py-2 rounded cursor-not-allowed uppercase text-xs tracking-wider flex justify-center items-center gap-2">
                          <CheckCircle className="w-4 h-4" /> Paid Out
                        </button>
                      )}
                    </div>
                  ))
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
