'use client';

import React, { useState } from 'react';
import { X, HeartHandshake, Scale, IndianRupee, ShieldCheck, Wallet } from 'lucide-react';
import { API_BASE } from '@/components/api';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  caseId: number;
  caseName?: string;
}

export default function SupportModal({ isOpen, onClose, caseId, caseName = "Target Case" }: SupportModalProps) {
  const [activeTab, setActiveTab] = useState<'fund' | 'bounty'>('bounty');
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Web3 State
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);

  if (!isOpen) return null;

  const connectWallet = () => {
    // Simulate MetaMask Connection
    const randomAddress = '0x' + Math.random().toString(16).substr(2, 40).padEnd(40, '0');
    setWalletAddress(`${randomAddress.substring(0, 5)}...${randomAddress.substring(38)}`);
    setWalletConnected(true);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    
    try {
      const formData = new FormData(e.currentTarget);
      
      if (activeTab === 'bounty') {
        if (!walletConnected) {
          throw new Error("Please connect your Web3 wallet to fund the Smart Contract Escrow.");
        }
        
        // Simulate Web3 Tx Delay
        await new Promise(r => setTimeout(r, 1500));
        
        // Create Bounty in DB (We also pass a simulated tx hash)
        const payload = {
          case_id: caseId,
          title: formData.get('title') as string,
          description: formData.get('description') as string,
          reward_amount_inr: parseFloat(formData.get('amount') as string),
          donor_email: formData.get('email') as string
        };
        
        const apiRoot = API_BASE.replace(/\/api\/v1$/, '/api');
        const res = await fetch(`${apiRoot}/bounties/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        
        if (!res.ok) throw new Error("Failed to create bounty.");
        const generatedTx = '0x' + Math.random().toString(16).substr(2, 64).padEnd(64, '0');
        setTxHash(`${generatedTx.substring(0, 6)}...${generatedTx.substring(62)}`);
      } else {
        // Direct Legal Fund Simulation
        const payload = {
          support_type: "FINANCIAL",
          amount_inr: parseFloat(formData.get('amount') as string),
          donor_name: (formData.get('name') as string) || "Anonymous",
          donor_email: formData.get('email') as string,
          message: formData.get('message') as string
        };
        
        const apiRoot = API_BASE.replace(/\/api\/v1$/, '/api');
        const res = await fetch(`${apiRoot}/support/campaign/${caseId}/pledge`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        
        if (!res.ok) throw new Error("Failed to register pledge.");
      }
      
      setStep('success');
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-[#0a0a0a] border-2 border-zinc-800 rounded-xl shadow-2xl overflow-hidden mt-10 mb-10">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-red-500" />
            <h2 className="text-white font-bold tracking-wide uppercase text-sm">Adopt-A-Victim</h2>
          </div>
          <button 
            onClick={onClose}
            className="text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'success' ? (
          <div className="p-8 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-green-900/30 rounded-full flex items-center justify-center mb-4 border border-green-500/30">
              <ShieldCheck className="w-8 h-8 text-green-500" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Funds Secured!</h3>
            {activeTab === 'bounty' ? (
              <div className="text-zinc-400 text-sm mb-6 space-y-2">
                <p>Your funds are now locked in the Polygon Smart Contract Escrow.</p>
                <div className="bg-black border border-zinc-800 p-2 rounded text-xs font-mono break-all text-green-400">
                  Tx: {txHash || '0x...'}
                </div>
              </div>
            ) : (
              <p className="text-zinc-400 text-sm mb-6">Your pledge intent has been recorded. Our NGO partner will contact you shortly.</p>
            )}
            <button 
              onClick={onClose}
              className="bg-white text-black font-bold px-6 py-2 rounded-full hover:bg-zinc-200 transition-colors w-full"
            >
              Close Window
            </button>
          </div>
        ) : (
          <div className="p-0">
            {/* Tabs */}
            <div className="flex border-b border-zinc-800">
              <button 
                onClick={() => setActiveTab('bounty')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${
                  activeTab === 'bounty' ? 'bg-zinc-900 text-white border-b-2 border-red-500' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Scale className="w-4 h-4" /> Sponsor Law Student
              </button>
              <button 
                onClick={() => setActiveTab('fund')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${
                  activeTab === 'fund' ? 'bg-zinc-900 text-white border-b-2 border-red-500' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <IndianRupee className="w-4 h-4" /> Fund Legal Aid
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="bg-zinc-900/50 p-3 rounded border border-zinc-800 mb-4">
                <p className="text-xs text-zinc-400">Target Case:</p>
                <p className="text-sm font-bold text-white font-mono">{caseName}</p>
              </div>

              {error && (
                <div className="p-3 bg-red-950/50 border border-red-900 text-red-500 text-xs rounded">
                  {error}
                </div>
              )}

              {activeTab === 'bounty' ? (
                <>
                  <div className="bg-purple-950/20 border border-purple-900/50 p-3 rounded mb-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-purple-400 uppercase tracking-widest">Web3 Escrow</p>
                      <p className="text-[10px] text-zinc-400">Funds are held by a Smart Contract. We never touch them.</p>
                    </div>
                    {walletConnected ? (
                      <span className="text-green-400 text-xs font-mono bg-green-950/30 px-2 py-1 rounded border border-green-900">{walletAddress}</span>
                    ) : (
                      <button type="button" onClick={connectWallet} className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold py-1.5 px-3 rounded flex items-center gap-1 transition-colors">
                        <Wallet className="w-3 h-3" /> Connect
                      </button>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase">Task Title</label>
                    <input name="title" required type="text" placeholder="e.g. Draft Bail Application" className="w-full bg-black border border-zinc-800 rounded p-2 text-white text-sm focus:border-red-500 outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase">Task Description</label>
                    <textarea name="description" required rows={3} placeholder="Describe exactly what needs to be researched or drafted..." className="w-full bg-black border border-zinc-800 rounded p-2 text-white text-sm focus:border-red-500 outline-none"></textarea>
                  </div>
                  <div className="flex gap-4">
                    <div className="space-y-1 flex-1">
                      <label className="text-xs font-bold text-zinc-400 uppercase">Bounty Amount (₹ / MATIC)</label>
                      <input name="amount" required type="number" min="500" defaultValue="1500" className="w-full bg-black border border-zinc-800 rounded p-2 text-white text-sm font-mono focus:border-red-500 outline-none" />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase">Pledge Amount (₹)</label>
                    <input name="amount" required type="number" min="100" defaultValue="5000" className="w-full bg-black border border-zinc-800 rounded p-2 text-white text-sm font-mono focus:border-red-500 outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-400 uppercase">Message to Victim (Optional)</label>
                    <textarea name="message" rows={2} placeholder="Stay strong..." className="w-full bg-black border border-zinc-800 rounded p-2 text-white text-sm focus:border-red-500 outline-none"></textarea>
                  </div>
                </>
              )}

              <hr className="border-zinc-800 my-4" />

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-400 uppercase">Your Name</label>
                  <input name="name" type="text" placeholder="Anonymous" className="w-full bg-black border border-zinc-800 rounded p-2 text-white text-sm focus:border-zinc-500 outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-400 uppercase">Email</label>
                  <input name="email" required type="email" placeholder="Required for receipt" className="w-full bg-black border border-zinc-800 rounded p-2 text-white text-sm focus:border-zinc-500 outline-none" />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={isSubmitting}
                className={`w-full text-white font-bold py-3 rounded mt-4 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 ${activeTab === 'bounty' ? 'bg-purple-600 hover:bg-purple-700' : 'bg-red-600 hover:bg-red-700'}`}
              >
                {isSubmitting ? (
                  <span className="animate-pulse">Processing...</span>
                ) : (
                  <>
                    {activeTab === 'bounty' ? 'Sign & Fund Smart Contract' : 'Pledge Legal Fund'}
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
