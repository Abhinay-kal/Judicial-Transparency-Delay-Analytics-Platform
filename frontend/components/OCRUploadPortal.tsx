"use client";

import React, { useState, useRef } from "react";
import { FileText } from "lucide-react";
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
    <div className="rounded-xl border border-border bg-card text-card-foreground p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-foreground">Crowdsourced OCR Portal</h3>
        <p className="mt-1 text-sm text-muted-foreground">Upload missing judgments (PDFs) to automatically parse and link to cases.</p>
      </div>

      <div
        className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:bg-muted/40 transition-colors"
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
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <FileText className="h-5 w-5" />
        </div>
        {file ? (
          <p className="font-medium text-sm text-foreground">{file.name}</p>
        ) : (
          <div>
            <p className="font-medium text-sm text-foreground">Drag and drop a PDF file here</p>
            <p className="text-xs text-muted-foreground mt-1">or click to browse files</p>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-destructive/10 border border-destructive/30 text-destructive rounded-lg text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-4 p-4 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
          <p className="font-semibold text-sm text-emerald-700 dark:text-emerald-300">{result.message}</p>
          <div className="mt-2 text-sm text-emerald-700/90 dark:text-emerald-300/90 space-y-1">
            <p><strong>Characters extracted:</strong> <span className="font-mono tabular-nums">{result.extracted_text_length}</span></p>
            <p><strong>Found CNRs:</strong> <span className="font-mono">{result.found_cnrs.length > 0 ? result.found_cnrs.join(", ") : "None found"}</span></p>
          </div>
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <button
          onClick={handleUpload}
          disabled={!file || isUploading}
          className="btn-press px-5 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isUploading ? "Uploading & Processing..." : "Upload PDF"}
        </button>
      </div>
    </div>
  );
}
