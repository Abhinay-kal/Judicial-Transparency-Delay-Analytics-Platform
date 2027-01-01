"use client";

import { useEffect, useState } from "react";
import { API_BASE, adminFetch } from "@/components/api";

type PendingItem = {
  id: string;
  case_id: number;
  responder_name: string;
  responder_affiliation?: string;
  responder_contact: string;
  responder_verified: boolean;
  submitted_at: string;
  moderation_notes?: Record<string, unknown>;
};


export default function AdminFeedbackPage() {
  const [rows, setRows] = useState<PendingItem[]>([]);
  const [adminId, setAdminId] = useState("1");
  const [message, setMessage] = useState("");

  async function load() {
    const response = await adminFetch(`${API_BASE}/admin/feedback/pending`);
    const payload = await response.json();
    setRows(payload.items || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function act(id: string, action: "verify" | "publish" | "reject" | "limit" | "escalate") {
    const body: Record<string, unknown> = { admin_id: Number(adminId) };
    if (action === "verify") {
      body.method = "admin_verified";
      body.reason = "Manual directory validation";
    }
    if (action === "publish") {
      body.public_note = "An official response was submitted and verified.";
    }
    if (action === "reject") {
      body.reason = "Insufficient verification evidence";
    }
    if (action === "limit") {
      body.reason = "PII redacted";
      body.public_note = "Response published in limited form after redaction.";
      body.redacted_content = "Redacted by moderation team.";
    }
    if (action === "escalate") {
      body.reason = "Escalated for legal review";
    }

    const response = await adminFetch(`${API_BASE}/admin/feedback/${id}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      setMessage(payload.detail || `Action ${action} failed`);
      return;
    }
    setMessage(`Action ${action} completed for ${id}`);
    load();
  }

  return (
    <div className="route-shell space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Admin Feedback Moderation</h1>
        <p className="mt-1 text-sm text-muted-foreground">Review, verify, publish, redact, reject, or escalate RtR responses.</p>
      </div>
      <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <span>Admin ID</span>
        <input
          className="w-24 rounded-lg border border-input bg-background px-2.5 py-1 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          value={adminId}
          onChange={(event) => setAdminId(event.target.value)}
        />
      </label>
      {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}

      <section className="space-y-3">
        {rows.map((item) => (
          <article key={item.id} className="rounded-xl border border-border bg-card text-card-foreground p-4 text-sm">
            <p className="font-semibold text-foreground">Case {item.case_id} · {item.responder_name}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{item.responder_affiliation || "No affiliation"} · {item.responder_contact}</p>
            <p className="font-mono text-xs text-muted-foreground mt-0.5">Submitted: {new Date(item.submitted_at).toLocaleString()}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <button className="btn-press rounded-lg bg-secondary px-3 py-1.5 font-medium text-secondary-foreground hover:bg-secondary/80 transition-colors" onClick={() => act(item.id, "verify")}>Verify</button>
              <button className="btn-press rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-700 transition-colors" onClick={() => act(item.id, "publish")}>Publish</button>
              <button className="btn-press rounded-lg bg-amber-600 px-3 py-1.5 font-medium text-white hover:bg-amber-700 transition-colors" onClick={() => act(item.id, "limit")}>Limit</button>
              <button className="btn-press rounded-lg bg-destructive px-3 py-1.5 font-medium text-destructive-foreground hover:bg-destructive/90 transition-colors" onClick={() => act(item.id, "reject")}>Reject</button>
              <button className="btn-press rounded-lg bg-primary px-3 py-1.5 font-medium text-primary-foreground hover:bg-primary/90 transition-colors" onClick={() => act(item.id, "escalate")}>Escalate</button>
            </div>
            <a className="mt-3 inline-block text-xs text-primary hover:underline" href={`${API_BASE}/admin/feedback/${item.id}/audit`} target="_blank" rel="noreferrer">View audit log</a>
          </article>
        ))}
        {rows.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            No pending feedback responses.
          </div>
        )}
      </section>
    </div>
  );
}
