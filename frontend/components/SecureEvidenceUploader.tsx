'use client';

import React, { useState, useRef } from 'react';
import { Upload, Lock, ShieldCheck, FileText, CheckCircle2, Box } from 'lucide-react';
import { API_BASE } from '@/components/api';

interface UploadReceipt {
  id: number;
  case_id: number;
  file_name: string;
  file_size_bytes: number;
  sha256_hash: string;
  ipfs_cid: string;
  uploaded_at: string;
  message: string;
}

export function SecureEvidenceUploader() {
  const [file, setFile] = useState<File | null>(null);
  const [caseId, setCaseId] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [receipt, setReceipt] = useState<UploadReceipt | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
      setReceipt(null);
      setError(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setReceipt(null);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file || !caseId) {
      setError("Please provide both a file and a Case ID.");
      return;
    }
    
    setIsUploading(true);
    setError(null);
    setReceipt(null);
    
    try {
      const formData = new FormData();
      formData.append('case_id', caseId);
      formData.append('file', file);
      if (notes) formData.append('notes', notes);
      
      const apiRoot = API_BASE.replace(/\/api\/v1$/, '/api');
      const res = await fetch(`${apiRoot}/evidence/upload`, {
        method: 'POST',
        body: formData,
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || "Upload failed.");
      }
      
      const data: UploadReceipt = await res.json();
      setReceipt(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="bg-[#0a0a0a] border-2 border-zinc-800 rounded-xl overflow-hidden shadow-2xl font-mono">
      <div className="p-4 border-b border-zinc-800 bg-blue-950/20 flex items-center gap-3">
        <Lock className="text-blue-500 w-5 h-5" />
        <h3 className="text-blue-500 font-bold tracking-widest uppercase text-sm">Secure Evidence Locker</h3>
      </div>

      <div className="p-6 md:p-8">
        {!receipt ? (
          <div className="flex flex-col md:flex-row gap-8">
            {/* Form */}
            <div className="flex-1 space-y-4">
              <p className="text-xs text-zinc-400 mb-6">
                Whistleblowers can safely upload documents here. Files are cryptographically hashed and pinned to IPFS, ensuring they can never be quietly deleted by corrupt officials.
              </p>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Target Case ID</label>
                  <input 
                    type="number" 
                    value={caseId}
                    onChange={(e) => setCaseId(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded px-4 py-2 text-white focus:border-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Secure Notes (Optional)</label>
                <textarea 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional context for auditors..."
                  rows={2}
                  className="w-full bg-black border border-zinc-800 rounded px-4 py-2 text-white focus:border-blue-500 outline-none resize-none"
                />
              </div>
            </div>

            {/* Dropzone */}
            <div className="flex-1 flex flex-col">
              <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Evidence File</label>
              <div 
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${file ? 'border-blue-900/50 bg-blue-950/10' : 'border-zinc-800 hover:border-zinc-600 bg-zinc-900/30'}`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileSelect} 
                  className="hidden" 
                />
                
                {file ? (
                  <>
                    <FileText className="w-8 h-8 text-blue-500 mb-3" />
                    <p className="text-sm text-white font-bold truncate max-w-[200px]">{file.name}</p>
                    <p className="text-xs text-zinc-500 mt-1">{(file.size / 1024).toFixed(2)} KB</p>
                  </>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-zinc-600 mb-3" />
                    <p className="text-sm text-zinc-400 font-bold">Drag & Drop Evidence</p>
                    <p className="text-xs text-zinc-600 mt-1">or click to browse</p>
                  </>
                )}
              </div>
              
              <button
                onClick={handleUpload}
                disabled={isUploading || !file || !caseId}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase tracking-wider text-xs py-3 rounded mt-4 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                {isUploading ? (
                  <span className="animate-pulse">Encrypting & Uploading...</span>
                ) : (
                  <>Lock Evidence into Ledger</>
                )}
              </button>
              
              {error && (
                <div className="mt-3 p-3 bg-red-950/50 border border-red-900 text-red-500 text-xs rounded text-center">
                  {error}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Receipt UI */
          <div className="space-y-6 animate-in fade-in zoom-in duration-500">
            <div className="flex flex-col items-center text-center border-b border-zinc-800 pb-6">
              <div className="w-16 h-16 bg-blue-950 border-2 border-blue-500 rounded-full flex items-center justify-center mb-4 shadow-[0_0_30px_rgba(59,130,246,0.3)]">
                <ShieldCheck className="w-8 h-8 text-blue-500" />
              </div>
              <h2 className="text-2xl font-bold text-white tracking-wide">Evidence Secured</h2>
              <p className="text-blue-400 text-sm mt-1">{receipt.message}</p>
            </div>
            
            <div className="bg-black border border-zinc-800 rounded-lg p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Evidence ID</p>
                  <p className="text-xl font-bold text-white">#{receipt.id}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Timestamp (UTC)</p>
                  <p className="text-sm font-bold text-zinc-300">{new Date(receipt.uploaded_at).toLocaleString()}</p>
                </div>
              </div>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> SHA-256 Hash
                  </p>
                  <p className="text-[11px] text-green-400 break-all bg-green-950/20 p-3 rounded border border-green-900/50 font-mono select-all">
                    {receipt.sha256_hash}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1 flex items-center gap-1">
                    <Box className="w-3 h-3" /> IPFS CID
                  </p>
                  <p className="text-[11px] text-purple-400 break-all bg-purple-950/20 p-3 rounded border border-purple-900/50 font-mono select-all">
                    {receipt.ipfs_cid}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex justify-center">
              <button 
                onClick={() => {
                  setFile(null);
                  setReceipt(null);
                }}
                className="bg-zinc-800 hover:bg-zinc-700 text-white px-6 py-2 rounded text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Upload Another File
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
