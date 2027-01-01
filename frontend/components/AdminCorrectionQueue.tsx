"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { API_BASE, adminFetch } from "@/components/api";

type CorrectionItem = {
  id: number;
  target_type: string;
  target_id: number;
  requester_name: string;
  requester_contact: string;
  request_reason: string;
  status: string;
  assigned_admin?: number;
};


export function AdminCorrectionQueue() {
  const [rows, setRows] = useState<CorrectionItem[]>([]);
  const [adminId, setAdminId] = useState("1");

  async function load() {
    const response = await adminFetch(`${API_BASE}/admin/corrections/pending`);
    const payload = await response.json();
    setRows(payload.items || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function review(id: number, status: "ACCEPTED" | "REJECTED" | "ESCALATED") {
    await adminFetch(`${API_BASE}/admin/corrections/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        admin_id: Number(adminId),
        status,
        reason: "Admin moderation decision",
        notes: { source: "admin_queue" },
      }),
    });
    load();
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Pending corrections</h2>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-muted-foreground">Admin ID</label>
          <input
            className="w-20 rounded-lg border border-input bg-background px-2.5 py-1.5 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            value={adminId}
            onChange={(event: ChangeEvent<HTMLInputElement>) => setAdminId(event.target.value)}
            placeholder="admin"
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          No pending correction requests.
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((item) => (
            <li key={item.id} className="rounded-xl border border-border bg-card text-card-foreground p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-sm font-semibold text-foreground">#{item.id} · {item.target_type}:{item.target_id}</p>
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{item.status}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{item.requester_name} ({item.requester_contact})</p>
              <p className="mt-2 text-sm text-foreground">{item.request_reason}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn-press rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white transition-colors" onClick={() => review(item.id, "ACCEPTED")}>Accept</button>
                <button className="btn-press rounded-lg bg-destructive hover:bg-destructive/90 px-3 py-1.5 text-xs font-medium text-destructive-foreground transition-colors" onClick={() => review(item.id, "REJECTED")}>Reject</button>
                <button className="btn-press rounded-lg bg-amber-600 hover:bg-amber-700 px-3 py-1.5 text-xs font-medium text-white transition-colors" onClick={() => review(item.id, "ESCALATED")}>Escalate</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
