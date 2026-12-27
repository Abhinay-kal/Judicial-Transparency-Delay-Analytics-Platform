import { AdminCorrectionQueue } from "@/components/AdminCorrectionQueue";
import { ModerationAuditTrailViewer } from "@/components/ModerationAuditTrailViewer";
import { ModerationLabelManager } from "@/components/ModerationLabelManager";
import { ModerationRedactionTool } from "@/components/ModerationRedactionTool";

export default function AdminCorrectionsPage() {
  return (
    <div className="route-shell space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Admin Correction Moderation</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review incoming correction requests, record neutral decisions, and escalate legal-sensitive requests.
        </p>
      </div>
      <AdminCorrectionQueue />
      <ModerationLabelManager />
      <ModerationRedactionTool />
      <ModerationAuditTrailViewer />
    </div>
  );
}
