"use client";

import React, { useState, useRef } from "react";
import { API_BASE } from "@/components/api";

export function OCRUploadPortal() {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<{ filename: string; extracted_text_length: number; found_cnrs: string[]; message: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setResult(null);
      setError(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === "application/pdf" || droppedFile.name.toLowerCase().endsWith(".pdf")) {
        setFile(droppedFile);
        setResult(null);
        setError(null);
      } else {
        setError("Only PDF files are allowed.");
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/ingestion/upload-pdf`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || "Upload failed");
      }

      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || "An error occurred during upload.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="rounded-xl border border-ink/10 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h3 className="font-display text-xl font-bold text-ink">Crowdsourced OCR Portal</h3>
        <p className="mt-1 text-sm text-ink/60">Upload missing judgments (PDFs) to automatically parse and link to cases.</p>
      </div>

      <div
        className="border-2 border-dashed border-ink/20 rounded-xl p-8 text-center cursor-pointer hover:bg-ink/5 transition-colors"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
        />
        <div className="text-4xl mb-2">📄</div>
        {file ? (
          <p className="font-medium text-ink">{file.name}</p>
        ) : (
          <div>
            <p className="font-medium text-ink">Drag and drop a PDF file here</p>
            <p className="text-sm text-ink/60 mt-1">or click to browse files</p>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-100">
          <p className="font-semibold text-green-800">{result.message}</p>
          <div className="mt-2 text-sm text-green-700 space-y-1">
            <p><strong>Characters extracted:</strong> {result.extracted_text_length}</p>
            <p><strong>Found CNRs:</strong> {result.found_cnrs.length > 0 ? result.found_cnrs.join(", ") : "None found"}</p>
          </div>
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <button
          onClick={handleUpload}
          disabled={!file || isUploading}
          className="px-6 py-2 bg-ocean text-white rounded-lg font-semibold hover:bg-ocean/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isUploading ? "Uploading & Processing..." : "Upload PDF"}
        </button>
      </div>
    </div>
  );
}
