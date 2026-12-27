"use client";

import { FormEvent, useState } from "react";
import { API_BASE } from "@/components/api";

type Props = {
  targetType: "case" | "flag" | "evidence" | "hearing";
  targetId: number;
};


export function CorrectionRequestForm({ targetType, targetId }: Props) {
  const [message, setMessage] = useState<string>("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const formData = new FormData(event.currentTarget);
    formData.set("target_type", targetType);
    formData.set("target_id", String(targetId));

    const response = await fetch(`${API_BASE}/corrections/requests`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      setMessage(payload.detail || "Failed to submit correction request");
      setLoading(false);
      return;
    }

    const payload = await response.json();
    setMessage(`Submitted request #${payload.id}. Status: ${payload.status}.`);
    setLoading(false);
    (event.currentTarget as HTMLFormElement).reset();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-xl border border-border bg-card text-card-foreground p-5">
      <h3 className="text-base font-semibold text-foreground">Request a correction / right-to-respond</h3>
      <input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" name="requester_name" placeholder="Your name" required />
      <input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" name="requester_contact" placeholder="Email or phone" required />
      <input className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" name="requester_affiliation" placeholder="Affiliation (optional)" />
      <textarea className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" name="request_reason" rows={4} placeholder="Describe the correction needed" required />
      <input className="w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-muted file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground" type="file" name="evidence_file" accept=".pdf,.png,.jpg,.jpeg" />
      <button disabled={loading} className="btn-press rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50" type="submit">
        {loading ? "Submitting..." : "Submit correction request"}
      </button>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
    </form>
  );
}
