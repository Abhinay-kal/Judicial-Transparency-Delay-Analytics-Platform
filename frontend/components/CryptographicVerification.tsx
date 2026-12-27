'use client';

import React, { useState, useRef } from 'react';
import { ShieldCheck, ShieldAlert, UploadCloud, Fingerprint, Lock, Search } from 'lucide-react';
import { API_BASE } from '@/components/api';

interface VerificationResult {
  evidence_id: number;
  is_valid: boolean;
  expected_hash: string;
  computed_hash: string;
  status: string;
  alert: string;
}

export function CryptographicVerification() {
  const [file, setFile] = useState<File | null>(null);
  const [evidenceId, setEvidenceId] = useState<string>('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
      setResult(null);
      setError(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setResult(null);
      setError(null);
    }
  };

  const handleVerify = async () => {
    if (!file || !evidenceId) {
      setError("Please provide both an evidence file and an Evidence ID.");
      return;
    }
    
    setIsVerifying(true);
    setError(null);
    setResult(null);
    
    try {
      const formData = new FormData();
      formData.append('evidence_id', evidenceId);
      formData.append('file', file);
      
      const apiRoot = API_BASE.replace(/\/api\/v1$/, '/api');
      const res = await fetch(`${apiRoot}/evidence/verify`, {
        method: 'POST',
        body: formData,
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || "Verification failed. Check the ID.");
      }
      
      const data: VerificationResult = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="bg-[#0a0a0a] border-2 border-zinc-800 rounded-xl overflow-hidden shadow-2xl font-mono relative">
      {/* Matrix-style background effect */}
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 pointer-events-none"></div>
      
      <div className="p-4 border-b border-zinc-800 bg-zinc-900/80 flex items-center gap-3">
        <Fingerprint className="text-zinc-400 w-5 h-5" />
        <h3 className="text-white font-bold tracking-widest uppercase text-sm">Zero-Trust Evidence Verification</h3>
        <span className="ml-auto bg-zinc-800 text-zinc-300 text-[10px] px-2 py-1 rounded uppercase tracking-wider font-bold">SHA-256 Audit</span>
      </div>

      <div className="p-6 md:p-8 space-y-6 relative z-10">
        <div className="text-sm text-zinc-400">
          Journalists and auditors can upload court records, witness affidavits, or media here. We will cryptographically check the file against the immutable IPFS ledger. If even one byte was tampered with, the hash will break.
        </div>

        <div className="flex flex-col md:flex-row gap-6">
          {/* Left side: Upload */}
          <div className="flex-1 space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Evidence ID</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input 
                  type="text" 
                  value={evidenceId}
                  onChange={(e) => setEvidenceId(e.target.value)}
                  placeholder="e.g. 1" 
                  className="w-full bg-black border border-zinc-800 rounded pl-10 pr-4 py-2 text-white focus:border-zinc-500 outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Target File</label>
              <div 
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${file ? 'border-green-900/50 bg-green-950/10' : 'border-zinc-800 hover:border-zinc-600 bg-zinc-900/30'}`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileSelect} 
                  className="hidden" 
                />
                
                {file ? (
                  <>
                    <Lock className="w-8 h-8 text-green-500 mb-3" />
                    <p className="text-sm text-white font-bold truncate max-w-full">{file.name}</p>
                    <p className="text-xs text-zinc-500 mt-1">{(file.size / 1024).toFixed(2)} KB</p>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-8 h-8 text-zinc-600 mb-3" />
                    <p className="text-sm text-zinc-400 font-bold">Drag & Drop file</p>
                    <p className="text-xs text-zinc-600 mt-1">or click to browse</p>
                  </>
                )}
              </div>
            </div>

            <button
              onClick={handleVerify}
              disabled={isVerifying || !file || !evidenceId}
              className="w-full bg-white hover:bg-zinc-200 text-black font-bold uppercase tracking-wider text-xs py-3 rounded disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {isVerifying ? (
                <span className="animate-pulse">Computing SHA-256 Hash...</span>
              ) : (
                <>Run Cryptographic Audit</>
              )}
            </button>
            
            {error && (
              <div className="p-3 bg-red-950/50 border border-red-900 text-red-500 text-xs rounded text-center">
                {error}
              </div>
            )}
          </div>

          {/* Right side: Results */}
          <div className="flex-1 bg-black rounded-lg border border-zinc-800 p-6 flex flex-col items-center justify-center min-h-[300px]">
            {!result ? (
              <div className="text-center opacity-30 flex flex-col items-center">
                <Fingerprint className="w-16 h-16 text-zinc-500 mb-4 animate-pulse" />
                <p className="text-xs uppercase tracking-widest text-zinc-400 font-bold">Awaiting Input</p>
              </div>
            ) : (
              <div className="w-full space-y-6">
                <div className="text-center flex flex-col items-center">
                  {result.is_valid ? (
                    <>
                      <div className="w-16 h-16 bg-green-950 border-2 border-green-500 rounded-full flex items-center justify-center mb-3 shadow-[0_0_30px_rgba(34,197,94,0.3)]">
                        <ShieldCheck className="w-8 h-8 text-green-500" />
                      </div>
                      <h4 className="text-green-500 font-bold text-xl uppercase tracking-widest">Tamper-Free</h4>
                      <p className="text-green-500/70 text-xs mt-1">Hashes Match Exactly</p>
                    </>
                  ) : (
                    <>
                      <div className="w-16 h-16 bg-red-950 border-2 border-red-500 rounded-full flex items-center justify-center mb-3 shadow-[0_0_30px_rgba(239,68,68,0.4)]">
                        <ShieldAlert className="w-8 h-8 text-red-500" />
                      </div>
                      <h4 className="text-red-500 font-bold text-xl uppercase tracking-widest">Tamper Detected</h4>
                      <p className="text-red-500/70 text-xs mt-1 font-bold">EVIDENCE HAS BEEN ALTERED</p>
                    </>
                  )}
                </div>
                
                <div className="space-y-3 w-full bg-zinc-900 p-4 rounded border border-zinc-800">
                  <div>
                    <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Expected Hash (Immutable Ledger)</p>
                    <p className="text-xs text-zinc-300 break-all bg-black p-2 rounded border border-zinc-800 font-mono">
                      {result.expected_hash}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">Computed Hash (Your File)</p>
                    <p className={`text-xs break-all bg-black p-2 rounded border font-mono ${result.is_valid ? 'text-green-400 border-green-900/50' : 'text-red-400 border-red-900/50'}`}>
                      {result.computed_hash}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
